'use client';

import { useCallback, useEffect, useState } from 'react';
import {
	AlertTriangle,
	ArrowDown,
	ArrowUp,
	ExternalLink,
	Plus,
	RefreshCw,
	Search,
	ShoppingBag,
	Store,
	X,
} from 'lucide-react';
import { toast } from 'sonner';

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

function Thumb({ src }: { src: string | null }) {
	return src ? (
		// eslint-disable-next-line @next/next/no-img-element
		<img src={src} alt='' className='h-14 w-14 shrink-0 rounded-xl object-cover' />
	) : (
		<span className='flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white/50'>
			<ShoppingBag className='h-6 w-6' />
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

	// picker
	const [picking, setPicking] = useState(false);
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

	function openPicker() {
		setPicking(true);
		setQ('');
		fetchCandidates(1, '', true);
	}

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

	if (!isAuthed || !profileId) {
		return <p className='text-sm text-white/60'>Sign in to set up your shop.</p>;
	}

	if (phase === 'loading') {
		return (
			<div role='status' aria-label='Loading your shop' className='space-y-3'>
				{[0, 1, 2].map((i) => (
					<div key={i} className='h-20 animate-pulse rounded-2xl bg-white/10' />
				))}
			</div>
		);
	}

	if (phase === 'down') {
		return (
			<div className='rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center'>
				<AlertTriangle className='mx-auto mb-3 h-8 w-8 text-white/70' />
				<h2 className='text-lg font-bold'>LYDYA is not answering</h2>
				<p className='mb-5 mt-2 text-sm text-white/60'>Your card is fine. Try again in a moment.</p>
				<button onClick={load} className='inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-6 font-bold text-black'>
					<RefreshCw className='h-4 w-4' /> Try again
				</button>
			</div>
		);
	}

	// no store connected yet
	if (!storeId) {
		if (!stores || stores.length === 0) {
			return (
				<div className='rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center'>
					<Store className='mx-auto mb-3 h-8 w-8 text-white/70' />
					<h2 className='text-lg font-bold'>You do not have a LYDYA store yet</h2>
					<p className='mb-5 mt-2 text-sm text-white/60'>
						Open a store on LYDYA, add your products, then come back to show them on your card.
					</p>
					<a href={openStoreUrl} target='_blank' rel='noopener noreferrer' className='inline-flex h-12 items-center gap-2 rounded-2xl bg-white px-6 font-bold text-black'>
						Open a store on LYDYA <ExternalLink className='h-4 w-4' />
					</a>
					<button onClick={load} className='mt-3 block w-full text-sm font-semibold text-white/70 underline'>
						I have opened one, check again
					</button>
				</div>
			);
		}
		return (
			<div>
				<h2 className='text-lg font-bold'>Choose your store</h2>
				<p className='mb-4 mt-1 text-sm text-white/60'>Products from this store will show on your card.</p>
				<ul className='space-y-3'>
					{stores.map((s) => (
						<li key={s.id}>
							<button
								onClick={() => connectStore(s.id)}
								className='flex w-full items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-3.5 text-left'
							>
								{s.logoUrl ? (
									// eslint-disable-next-line @next/next/no-img-element
									<img src={s.logoUrl} alt='' className='h-12 w-12 rounded-xl object-cover' />
								) : (
									<span className='flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 font-bold'>{s.name[0]}</span>
								)}
								<span className='flex-1 font-semibold'>{s.name}</span>
								<span className='text-sm font-semibold text-white/70'>Connect</span>
							</button>
						</li>
					))}
				</ul>
			</div>
		);
	}

	const full = selected.length >= max;

	return (
		<div className='pb-28'>
			{problem && (
				<div role='alert' className='mb-4 flex items-start gap-3 rounded-2xl border border-red-400/40 bg-red-500/10 p-4 text-sm'>
					<AlertTriangle className='mt-0.5 h-4 w-4 shrink-0 text-red-300' />
					<span className='flex-1'>{problem}</span>
				</div>
			)}

			<label className='flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] p-4'>
				<span>
					<span className='block font-semibold'>Show shop on my card</span>
					<span className='block text-sm text-white/60'>Adds a Store tab beside Connect.</span>
				</span>
				<input
					type='checkbox'
					role='switch'
					checked={enabled}
					onChange={(e) => {
						setEnabled(e.target.checked);
						setDirty(true);
					}}
					className='h-6 w-6 accent-white'
				/>
			</label>

			<div className='mb-3 mt-6 flex items-baseline justify-between'>
				<h2 className='text-lg font-bold'>Products on your card</h2>
				<span className='text-sm text-white/60'>{selected.length} of {max}</span>
			</div>

			{selected.length === 0 ? (
				<div className='rounded-2xl border border-dashed border-white/20 p-8 text-center'>
					<ShoppingBag className='mx-auto mb-2 h-7 w-7 text-white/60' />
					<p className='text-sm text-white/70'>No products chosen yet. Add the ones you want people to see first.</p>
				</div>
			) : (
				<ol className='space-y-2.5'>
					{selected.map((it, i) => (
						<li key={it.productId} className='flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-2.5'>
							<Thumb src={it.imageUrl} />
							<div className='min-w-0 flex-1'>
								<p className='truncate text-sm font-semibold'>{it.name ?? 'Product no longer available'}</p>
								<p className='text-sm text-white/60'>{naira(it.price)}</p>
								{it.onSale === false && (
									<p className='mt-0.5 text-xs font-semibold text-amber-300'>No longer on sale. It is hidden on your card.</p>
								)}
							</div>
							<div className='flex flex-col'>
								<button aria-label={`Move ${it.name ?? 'product'} up`} disabled={i === 0} onClick={() => move(i, -1)} className='flex h-8 w-9 items-center justify-center rounded-lg disabled:opacity-30'>
									<ArrowUp className='h-4 w-4' />
								</button>
								<button aria-label={`Move ${it.name ?? 'product'} down`} disabled={i === selected.length - 1} onClick={() => move(i, 1)} className='flex h-8 w-9 items-center justify-center rounded-lg disabled:opacity-30'>
									<ArrowDown className='h-4 w-4' />
								</button>
							</div>
							<button aria-label={`Remove ${it.name ?? 'product'}`} onClick={() => toggle(it)} className='flex h-11 w-11 items-center justify-center rounded-full border border-white/15'>
								<X className='h-4 w-4' />
							</button>
						</li>
					))}
				</ol>
			)}

			<button
				onClick={openPicker}
				disabled={full}
				className='mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl border border-white/20 font-semibold disabled:opacity-45'
			>
				<Plus className='h-4 w-4' /> {full ? `You can show up to ${max} products` : 'Add products'}
			</button>

			<button
				onClick={() => {
					if (!confirm('Change store? Your chosen products will be cleared.')) return;
					setStoreId(null);
					setSelected([]);
					setDirty(true);
					loadStores().catch(() => setPhase('down'));
				}}
				className='mt-6 block w-full text-center text-sm font-semibold text-white/60 underline'
			>
				Change store
			</button>

			{/* save bar */}
			<div className='fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-black px-5 pb-6 pt-3'>
				<button
					onClick={save}
					disabled={!dirty || saving || !storeId}
					className='h-14 w-full rounded-2xl bg-white text-base font-bold text-black disabled:opacity-45'
				>
					{saving ? 'Saving...' : dirty ? 'Save shop' : 'Saved'}
				</button>
			</div>

			{/* picker */}
			{picking && (
				<div role='dialog' aria-modal='true' aria-label='Add products' className='fixed inset-0 z-50 flex flex-col bg-black'>
					<div className='flex items-center gap-2 border-b border-white/10 p-4'>
						<h2 className='flex-1 text-lg font-bold'>Add products</h2>
						<span className='text-sm text-white/60'>{selected.length} of {max}</span>
						<button aria-label='Close' onClick={() => setPicking(false)} className='flex h-11 w-11 items-center justify-center rounded-full border border-white/15'>
							<X className='h-4 w-4' />
						</button>
					</div>
					<form
						className='flex items-center gap-2 p-4'
						onSubmit={(e) => {
							e.preventDefault();
							fetchCandidates(1, q.trim(), true);
						}}
					>
						<div className='relative flex-1'>
							<Search className='absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/50' />
							<input
								value={q}
								onChange={(e) => setQ(e.target.value)}
								placeholder='Search your store'
								aria-label='Search your store'
								className='h-12 w-full rounded-2xl border border-white/15 bg-white/[0.06] pl-10 pr-3 text-[15px] outline-none focus:border-white/50'
							/>
						</div>
					</form>
					<div className='flex-1 overflow-y-auto px-4 pb-24'>
						{candDown ? (
							<div className='py-16 text-center'>
								<p className='mb-4 text-sm text-white/70'>LYDYA is not answering right now.</p>
								<button onClick={() => fetchCandidates(1, q.trim(), true)} className='h-11 rounded-xl border border-white/20 px-5 font-semibold'>Try again</button>
							</div>
						) : cands.length === 0 && !candLoading ? (
							<div className='py-16 text-center'>
								<ShoppingBag className='mx-auto mb-2 h-7 w-7 text-white/60' />
								<p className='text-sm text-white/70'>No products on sale in this store{q ? ' match your search' : ' yet'}.</p>
								<a href={openStoreUrl} target='_blank' rel='noopener noreferrer' className='mt-3 inline-block text-sm font-semibold underline'>Add products on LYDYA</a>
							</div>
						) : (
							<ul className='space-y-2.5'>
								{cands.map((c) => {
									const on = isChosen(c.productId);
									const blocked = !on && full;
									return (
										<li key={c.productId}>
											<button
												onClick={() => toggle(c)}
												disabled={blocked}
												aria-pressed={on}
												className={`flex w-full items-center gap-3 rounded-2xl p-2.5 text-left disabled:opacity-40 ${on ? 'border-2 border-white bg-white/10' : 'border border-white/10 bg-white/[0.04]'}`}
											>
												<Thumb src={c.imageUrl} />
												<span className='min-w-0 flex-1'>
													<span className='block truncate text-sm font-semibold'>{c.name}</span>
													<span className='block text-sm text-white/60'>{naira(c.price)}</span>
												</span>
												<span aria-hidden className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${on ? 'bg-white text-black' : 'border-2 border-white/40'}`}>
													{on ? selected.findIndex((s) => s.productId === c.productId) + 1 : ''}
												</span>
											</button>
										</li>
									);
								})}
							</ul>
						)}
						{candLoading && <p className='py-4 text-center text-sm text-white/60'>Loading...</p>}
						{more && !candLoading && (
							<button onClick={() => fetchCandidates(page + 1, q.trim(), false)} className='mt-4 h-11 w-full rounded-xl border border-white/20 font-semibold'>Show more</button>
						)}
					</div>
					{full && <p className='px-4 pb-2 text-center text-sm text-amber-300'>That is the most you can show ({max}). Remove one to add another.</p>}
					<div className='border-t border-white/10 p-4'>
						<button onClick={() => setPicking(false)} className='h-14 w-full rounded-2xl bg-white text-base font-bold text-black'>Done</button>
					</div>
				</div>
			)}
		</div>
	);
}
