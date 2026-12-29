'use client';

import { useCallback, useEffect, useState } from 'react';
import {
	AlertTriangle,
	ArrowLeft,
	ArrowRight,
	ExternalLink,
	RefreshCw,
	Search,
	ShoppingBag,
	Store,
} from 'lucide-react';
import { toast } from 'sonner';
import { Switch } from '@/components/ui/switch';
import ContentHeader from '@/components/cardholder/connect/content-header';

type Item = {
	productId: string;
	name: string | null;
	price: string | null;
	imageUrl: string | null;
	/** false = no longer on sale; null = LYDYA did not answer */
	onSale?: boolean | null;
};
type StoreRow = { id: string; name: string; slug: string; logoUrl: string | null };

const API = process.env.NEXT_PUBLIC_CONNECT_API_URL;
const naira = (v: string | null) =>
	v && Number.isFinite(Number(v)) ? `₦${Number(v).toLocaleString('en-NG')}` : '';

const PANEL = 'rounded-[20px] border border-white/10 bg-[#131313]';
const PRIMARY = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-cp-primary px-5 text-sm font-semibold text-cp-on-primary hover:bg-cp-primary-hover disabled:opacity-50';
const GHOST = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-white/28 px-5 text-sm font-medium hover:bg-white/5 disabled:opacity-50';

function Picture({ src }: { src: string | null }) {
	return (
		<span className='flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl bg-white/6 text-white/40'>
			{src ?
				// eslint-disable-next-line @next/next/no-img-element
				<img src={src} alt='' loading='lazy' className='h-full w-full object-cover' />
			:	<ShoppingBag className='h-7 w-7' />}
		</span>
	);
}

/** Owner: connect a LYDYA store and choose the products shown on the card. */
export default function ShopPage({
	accessToken,
	profileId,
	isAuthed,
}: {
	accessToken?: string;
	profileId?: string;
	isAuthed?: boolean;
}) {
	const base = `${API}/api/profile/${profileId}/shop`;
	const headers = { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' };

	const [phase, setPhase] = useState<'loading' | 'ready' | 'down'>('loading');
	const [max, setMax] = useState(12);
	const [storeId, setStoreId] = useState<string | null>(null);
	const [savedStoreId, setSavedStoreId] = useState<string | null>(null);
	const [enabled, setEnabled] = useState(true);
	const [selected, setSelected] = useState<Item[]>([]);
	const [stores, setStores] = useState<StoreRow[] | null>(null);
	const [openStoreUrl, setOpenStoreUrl] = useState('https://lydya.isce.app');
	const [saving, setSaving] = useState(false);
	const [problem, setProblem] = useState<string | null>(null);
	const [dirty, setDirty] = useState(false);

	// the store's products
	const [cands, setCands] = useState<Item[]>([]);
	const [more, setMore] = useState(false);
	const [page, setPage] = useState(1);
	const [q, setQ] = useState('');
	const [candLoading, setCandLoading] = useState(false);
	const [candDown, setCandDown] = useState(false);

	const loadStores = useCallback(async () => {
		const res = await fetch(`${base}/stores`, { headers, cache: 'no-store' });
		if (res.status === 503) throw new Error('down');
		const json = await res.json();
		setStores(json?.data?.stores ?? []);
		if (json?.data?.openStoreUrl) setOpenStoreUrl(json.data.openStoreUrl);
	}, [base, accessToken]); // eslint-disable-line react-hooks/exhaustive-deps

	const load = useCallback(async () => {
		if (!profileId || !accessToken) return;
		setPhase('loading');
		try {
			const res = await fetch(base, { headers, cache: 'no-store' });
			const json = await res.json();
			if (!res.ok) throw new Error(json?.message || 'Could not load');
			const d = json.data;
			setMax(d.maxProducts ?? 12);
			setStoreId(d.storeId);
			setSavedStoreId(d.storeId);
			setEnabled(d.enabled || !d.storeId);
			setSelected(d.items ?? []);
			setDirty(false);
			if (!d.storeId) await loadStores();
			else loadStores().catch(() => {});
			setPhase('ready');
		} catch (e: any) {
			setPhase(e?.message === 'down' ? 'down' : 'down');
		}
	}, [base, accessToken, profileId, loadStores]); // eslint-disable-line react-hooks/exhaustive-deps

	useEffect(() => {
		load();
	}, [load]);

	async function fetchCandidates(p: number, query: string, replace: boolean) {
		setCandLoading(true);
		setCandDown(false);
		try {
			const params = new URLSearchParams({ page: String(p), limit: '24' });
			if (query) params.set('q', query);
			const res = await fetch(`${base}/candidates?${params}`, { headers, cache: 'no-store' });
			if (!res.ok) throw new Error('down');
			const json = await res.json();
			const rows: Item[] = json?.data?.products ?? [];
			setCands((c) => (replace ? rows : [...c, ...rows]));
			setMore(Boolean(json?.data?.hasMore));
			setPage(p);
		} catch {
			setCandDown(true);
		} finally {
			setCandLoading(false);
		}
	}

	// LYDYA only lists a store's products once that store is saved.
	const listable = phase === 'ready' && Boolean(storeId) && storeId === savedStoreId;
	useEffect(() => {
		if (!listable) return;
		setQ('');
		fetchCandidates(1, '', true);
	}, [listable, storeId]); // eslint-disable-line react-hooks/exhaustive-deps

	const isChosen = (id: string) => selected.some((s) => s.productId === id);
	function toggle(item: Item) {
		setProblem(null);
		if (isChosen(item.productId)) {
			setSelected((s) => s.filter((x) => x.productId !== item.productId));
		} else {
			if (selected.length >= max) return;
			setSelected((s) => [...s, item]);
		}
		setDirty(true);
	}
	function move(i: number, dir: -1 | 1) {
		setSelected((s) => {
			const n = [...s];
			const j = i + dir;
			if (j < 0 || j >= n.length) return s;
			[n[i], n[j]] = [n[j], n[i]];
			return n;
		});
		setDirty(true);
	}

	/** The backend only lists a store's products once the store is saved, so connect saves it at once. */
	async function connectStore(id: string) {
		try {
			const res = await fetch(base, {
				method: 'PUT',
				headers,
				body: JSON.stringify({ storeId: id, enabled: true, productIds: [] }),
			});
			if (!res.ok) {
				const json = await res.json().catch(() => ({}));
				toast.error(
					res.status === 503
						? 'LYDYA is not answering right now. Try again in a moment.'
						: json?.message || 'Could not connect that store',
				);
				return;
			}
			setStoreId(id);
			setSavedStoreId(id);
			setEnabled(true);
			setSelected([]);
			setDirty(false);
		} catch {
			toast.error('Could not connect that store. Check your connection and try again.');
		}
	}

	async function save() {
		if (!storeId) return;
		setSaving(true);
		setProblem(null);
		try {
			const res = await fetch(base, {
				method: 'PUT',
				headers,
				body: JSON.stringify({ storeId, enabled, productIds: selected.map((s) => s.productId) }),
			});
			const json = await res.json();
			if (!res.ok) {
				setProblem(
					res.status === 503
						? 'LYDYA is not answering right now. Try again in a moment.'
						: Array.isArray(json?.message)
							? json.message.join(', ')
							: json?.message || 'Could not save',
				);
				return;
			}
			setSelected(json.data.items ?? selected);
			setSavedStoreId(storeId);
			setDirty(false);
			toast.success('Shop saved');
		} catch {
			setProblem('Could not save. Check your connection and try again.');
		} finally {
			setSaving(false);
		}
	}

	const store = stores?.find((s) => s.id === storeId);
	const full = selected.length >= max;
	const others = cands.filter((c) => !isChosen(c.productId));
	// Chosen first, in the order visitors see them, then the rest of the store.
	const grid = [...selected, ...others];

	const header = (
		<ContentHeader
			title='Shop'
			text='Show products from your LYDYA store. Buyers pay safely on LYDYA.'
			actions={
				<a href={openStoreUrl} target='_blank' rel='noopener noreferrer' className={GHOST}>
					<ExternalLink className='h-4 w-4' />
					Open LYDYA
				</a>
			}
		/>
	);

	const notice = (title: string, text: string, actions?: React.ReactNode) => (
		<>
			{header}
			<div className={`${PANEL} flex flex-col items-center gap-3 p-8 text-center`}>
				<Store className='h-8 w-8 text-[#9A9A9A]' />
				<h2 className='text-lg font-bold'>{title}</h2>
				<p className='max-w-md text-sm text-[#9A9A9A]'>{text}</p>
				{actions}
			</div>
		</>
	);

	if (!isAuthed || !profileId) return notice('Make a card first', 'Your shop shows on a card.');

	if (phase === 'loading') {
		return (
			<>
				{header}
				<div role='status' aria-label='Loading your shop' className='space-y-3'>
					{[0, 1].map((i) => (
						<div key={i} className={`${PANEL} h-28 animate-pulse`} />
					))}
				</div>
			</>
		);
	}

	if (phase === 'down') {
		return notice(
			'LYDYA is not answering',
			'Your card is fine. Try again in a moment.',
			<button type='button' onClick={load} className={PRIMARY}>
				<RefreshCw className='h-4 w-4' /> Try again
			</button>,
		);
	}

	// no store connected yet
	if (!storeId) {
		if (!stores || stores.length === 0) {
			return notice(
				'You do not have a LYDYA store yet',
				'Open a store on LYDYA, add your products, then come back to show them on your card.',
				<div className='flex flex-wrap justify-center gap-2.5'>
					<a href={openStoreUrl} target='_blank' rel='noopener noreferrer' className={PRIMARY}>
						Open a store on LYDYA <ExternalLink className='h-4 w-4' />
					</a>
					<button type='button' onClick={load} className={GHOST}>
						I have opened one, check again
					</button>
				</div>,
			);
		}
		return (
			<>
				{header}
				<section className={`${PANEL} flex flex-col gap-4 p-6`}>
					<div>
						<h2 className='text-lg font-bold'>Choose your store</h2>
						<p className='mt-1 text-sm text-[#9A9A9A]'>Products from this store will show on your card.</p>
					</div>
					<ul className='grid grid-cols-1 gap-3 md:grid-cols-2'>
						{stores.map((s) => (
							<li key={s.id}>
								<button
									type='button'
									onClick={() => connectStore(s.id)}
									className='flex w-full items-center gap-3.5 rounded-2xl border border-white/12 p-3.5 text-left hover:bg-white/5'
								>
									<StoreLogo store={s} />
									<span className='min-w-0 flex-1 truncate font-semibold'>{s.name}</span>
									<span className='text-sm font-semibold text-cp-primary'>Connect</span>
								</button>
							</li>
						))}
					</ul>
				</section>
			</>
		);
	}

	return (
		<>
			{header}

			{problem && (
				<div role='alert' className='flex items-start gap-3 rounded-2xl border border-red-400/40 bg-red-500/10 p-4 text-sm'>
					<AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-red-300' />
					<span className='flex-1'>{problem}</span>
				</div>
			)}

			<section className={`${PANEL} flex flex-wrap items-center justify-between gap-4 p-6`}>
				<span className='flex min-w-0 items-center gap-3.5'>
					<StoreLogo store={store} />
					<span className='flex min-w-0 flex-col'>
						<span className='truncate font-semibold'>{store?.name ?? 'Your LYDYA store'}</span>
						<span className='text-[13px] text-[#9A9A9A]'>Adds a Store tab to your card.</span>
					</span>
				</span>
				<span className='flex flex-wrap items-center gap-5'>
					<label className='flex items-center gap-2.5 text-sm'>
						Show shop on my card
						<Switch
							checked={enabled}
							onCheckedChange={(value) => {
								setEnabled(value);
								setDirty(true);
							}}
							className='data-[state=checked]:bg-cp-primary'
						/>
					</label>
					<button
						type='button'
						onClick={() => {
							if (!confirm('Change store? Your chosen products will be cleared.')) return;
							setStoreId(null);
							setSelected([]);
							setCands([]);
							setDirty(true);
							loadStores().catch(() => setPhase('down'));
						}}
						className='text-sm font-semibold text-cp-primary'
					>
						Change store
					</button>
				</span>
			</section>

			<section className={`${PANEL} flex flex-col gap-4 p-4 sm:p-6`}>
				<div className='flex flex-wrap items-center justify-between gap-2'>
					<h2 className='text-lg font-bold'>Products on your card</h2>
					<span className='text-sm text-[#9A9A9A]'>{selected.length} of up to {max} chosen</span>
				</div>

				<form
					className='relative'
					onSubmit={(e) => {
						e.preventDefault();
						fetchCandidates(1, q.trim(), true);
					}}
				>
					<Search className='absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B6B6B]' />
					<input
						value={q}
						onChange={(e) => setQ(e.target.value)}
						placeholder='Search your store'
						aria-label='Search your store'
						className='h-11 w-full rounded-xl border border-white/14 bg-[#0B0B0B] pl-10 pr-3 text-[15px] outline-none placeholder:text-[#6B6B6B] focus:border-cp-primary'
					/>
				</form>

				{full && <p className='text-sm text-amber-300'>That is the most you can show ({max}). Remove one to add another.</p>}

				{grid.length > 0 && (
					<ul className='grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5'>
						{grid.map((item) => {
							const at = selected.findIndex((s) => s.productId === item.productId);
							const on = at !== -1;
							const name = item.name ?? 'Product no longer available';
							return (
								<li key={item.productId} className={`flex flex-col rounded-2xl p-3 ${on ? 'border-2 border-cp-primary' : 'border border-white/12'}`}>
									<label className={`relative flex flex-1 flex-col gap-2 ${!on && full ? 'opacity-40' : 'cursor-pointer'}`}>
										<Picture src={item.imageUrl} />
										<input
											type='checkbox'
											checked={on}
											disabled={!on && full}
											onChange={() => toggle(item)}
											aria-label={`Show ${name} on your card`}
											className='absolute right-2 top-2 h-5 w-5 accent-[#38BDF8]'
										/>
										<span className='line-clamp-2 text-sm font-semibold'>{name}</span>
										<span className='text-sm font-semibold text-cp-primary'>{naira(item.price)}</span>
										{item.onSale === false && (
											<span className='text-xs font-semibold text-amber-300'>No longer on sale. It is hidden on your card.</span>
										)}
									</label>
									{on && (
										<span className='mt-2 flex items-center justify-between text-[13px] text-[#9A9A9A]'>
											<button type='button' aria-label={`Move ${name} earlier`} disabled={at === 0} onClick={() => move(at, -1)} className='flex h-8 w-8 items-center justify-center rounded-full border border-white/28 disabled:opacity-30'>
												<ArrowLeft className='h-3.5 w-3.5' />
											</button>
											Number {at + 1}
											<button type='button' aria-label={`Move ${name} later`} disabled={at === selected.length - 1} onClick={() => move(at, 1)} className='flex h-8 w-8 items-center justify-center rounded-full border border-white/28 disabled:opacity-30'>
												<ArrowRight className='h-3.5 w-3.5' />
											</button>
										</span>
									)}
								</li>
							);
						})}
					</ul>
				)}

				{candDown ? (
					<div className='flex flex-col items-center gap-3 py-6 text-center'>
						<p className='text-sm text-[#9A9A9A]'>LYDYA is not answering right now.</p>
						<button type='button' onClick={() => fetchCandidates(1, q.trim(), true)} className={GHOST}>Try again</button>
					</div>
				) : candLoading ? (
					<p role='status' className='py-4 text-center text-sm text-[#9A9A9A]'>Loading...</p>
				) : cands.length === 0 && listable ? (
					<p className='py-4 text-center text-sm text-[#9A9A9A]'>No products on sale in this store{q ? ' match your search' : ' yet'}.</p>
				) : null}

				{more && !candLoading && (
					<button type='button' onClick={() => fetchCandidates(page + 1, q.trim(), false)} className={`${GHOST} self-center`}>
						Show more
					</button>
				)}
			</section>

			<div className={`${PANEL} sticky bottom-20 z-20 flex items-center justify-between gap-4 px-5 py-3 lg:bottom-4`}>
				<span className='text-sm text-[#9A9A9A]'>{dirty ? 'You have changes to save.' : 'Everything is saved.'}</span>
				<button type='button' onClick={save} disabled={!dirty || saving || !storeId} className={PRIMARY}>
					{saving ? 'Saving...' : 'Save shop'}
				</button>
			</div>
		</>
	);
}

function StoreLogo({ store }: { store?: StoreRow }) {
	return store?.logoUrl ?
			// eslint-disable-next-line @next/next/no-img-element
			<img src={store.logoUrl} alt='' className='h-12 w-12 shrink-0 rounded-[14px] object-cover' />
		:	<span aria-hidden className='flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] bg-white/10 font-bold'>
				{store?.name?.[0]?.toUpperCase() ?? <Store className='h-5 w-5' />}
			</span>;
}
