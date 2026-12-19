'use client';

import { useState } from 'react';
import { Check, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { URLS } from '@/lib/const';

type Style = 'classic' | 'spotlight';

function MiniClassic() {
	return (
		<div aria-hidden className='relative h-[190px] w-[112px] shrink-0 overflow-hidden rounded-[14px] border border-white/10 bg-[#08080C]'>
			<div className='h-[54px] bg-[linear-gradient(150deg,#7B93FFcc,#7B93FF33)]' />
			<div className='-mt-[19px] ml-2.5 h-[38px] w-[38px] rounded-full border-[3px] border-[#7B93FF] bg-[#444]' />
			<div className='ml-2.5 mt-2 h-2 w-[62px] rounded bg-white' />
			<div className='ml-2.5 mt-1.5 h-[5px] w-11 rounded bg-white/45' />
			<div className='mx-2.5 mt-2.5 h-5 rounded-[7px] bg-[#7B93FF]' />
			<div className='mx-2.5 mt-2 flex gap-1'>
				<span className='h-3.5 flex-1 rounded-[5px] bg-white/15' />
				<span className='h-3.5 flex-1 rounded-[5px] bg-white/10' />
				<span className='h-3.5 flex-1 rounded-[5px] bg-white/10' />
			</div>
			<div className='mx-2.5 mt-2 h-4 rounded-md bg-white/10' />
			<div className='mx-2.5 mt-1.5 h-4 rounded-md bg-white/10' />
		</div>
	);
}

function MiniSpotlight() {
	return (
		<div aria-hidden className='relative h-[190px] w-[112px] shrink-0 overflow-hidden rounded-[14px] border border-white/10 bg-[#0D0B09]'>
			<div className='h-24 bg-[radial-gradient(120%_90%_at_50%_20%,#6a5238,#2b2017_60%,#120d09)]' />
			<div className='absolute left-2.5 top-[60px]'>
				<div className='h-[9px] w-14 rounded bg-[#FFF8EE]' />
				<div className='mt-1 h-[9px] w-11 rounded bg-[#FFF8EE]' />
			</div>
			<div className='mx-2 mt-2 h-[26px] rounded-[9px] bg-[#FFB547]' />
			<div className='mx-2 mt-1.5 grid grid-cols-4 gap-[3px]'>
				{[0, 1, 2, 3].map((i) => <span key={i} className='h-5 rounded-md bg-[#1A1612]' />)}
			</div>
			<div className='mx-2 mt-1.5 h-3 rounded-full bg-[#1A1612]' />
		</div>
	);
}

const OPTIONS: { key: Style; name: string; tag?: string; text: string }[] = [
	{ key: 'classic', name: 'Classic', tag: 'Default', text: 'Cover, round photo, clean list of your links. Calm and easy to read.' },
	{ key: 'spotlight', name: 'Spotlight', text: 'Your photo fills the top with your name over it. Bold, with big buttons and tiles.' },
];

/** Owner picks how the public card looks. Saved on the profile (cardStyle). */
export default function CardStylePicker({
	profileId,
	accessToken,
	current,
	slug,
}: {
	profileId: string;
	accessToken: string;
	current?: string | null;
	slug?: string | null;
}) {
	const saved: Style = current === 'spotlight' ? 'spotlight' : 'classic';
	const [savedStyle, setSavedStyle] = useState<Style>(saved);
	const [picked, setPicked] = useState<Style>(saved);
	const [busy, setBusy] = useState(false);
	const changed = picked !== savedStyle;

	async function save() {
		setBusy(true);
		try {
			const res = await fetch(
				`${process.env.NEXT_PUBLIC_CONNECT_API_URL}${URLS.multi_profile.update_one.replace('{profileId}', profileId)}`,
				{
					method: 'PATCH',
					headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
					body: JSON.stringify({ cardStyle: picked }),
				},
			);
			const json = await res.json();
			if (!res.ok || json?.success === false) throw new Error(json?.message || 'Could not save');
			setSavedStyle(picked);
			toast.success('Card style saved');
		} catch (e: any) {
			toast.error(e.message || 'Could not save card style');
		} finally {
			setBusy(false);
		}
	}

	return (
		<section className='px-4 pb-6' aria-labelledby='card-style-title'>
			<h2 id='card-style-title' className='text-lg font-bold'>Card style</h2>
			<p className='mb-4 mt-1 text-sm leading-relaxed text-white/70'>
				Choose how your public card looks to people who tap or scan it.
			</p>
			<div role='radiogroup' aria-label='Card style' className='flex flex-col gap-3'>
				{OPTIONS.map((o) => {
					const on = picked === o.key;
					return (
						<button
							key={o.key}
							type='button'
							role='radio'
							aria-checked={on}
							onClick={() => setPicked(o.key)}
							className={`flex items-center gap-3.5 rounded-[22px] bg-white/[0.06] p-3.5 text-left ${on ? 'border-2 border-white' : 'border border-white/15'}`}
						>
							{o.key === 'classic' ? <MiniClassic /> : <MiniSpotlight />}
							<span className='min-w-0 flex-1'>
								<span className='flex items-center'>
									<span className='text-lg font-bold'>{o.name}</span>
									{o.tag && <span className='ml-2 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-bold text-white/70'>{o.tag}</span>}
								</span>
								<span className='mt-1.5 block text-[13px] leading-relaxed text-white/70'>{o.text}</span>
							</span>
							<span
								aria-hidden
								className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${on ? 'bg-white text-black' : 'border-2 border-white/50'}`}
							>
								{on && <Check className='h-3.5 w-3.5' strokeWidth={3} />}
							</span>
						</button>
					);
				})}
			</div>
			{slug && (
				<a
					href={`/p/${slug}`}
					target='_blank'
					rel='noopener noreferrer'
					className='mt-4 flex h-12 items-center justify-center gap-2 rounded-[14px] border border-white/15 text-[15px] font-semibold'
				>
					<ExternalLink className='h-4 w-4' /> Preview on my card
				</a>
			)}
			<p className='mt-3 text-xs text-white/60'>Your colour theme works with both styles. Preview shows the saved style.</p>
			<button
				type='button'
				disabled={!changed || busy}
				onClick={save}
				className='mt-4 h-14 w-full rounded-2xl bg-white text-base font-bold text-black disabled:opacity-45'
			>
				{busy ? 'Saving...' : changed ? 'Save card style' : 'Saved'}
			</button>
		</section>
	);
}
