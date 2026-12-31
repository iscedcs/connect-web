'use client';

import { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { THEMED_PALETTES, isThemedStyle, normalizeCardStyle, type CardStyle as Style, type ThemedStyle } from '@/lib/public-card/theme';

/** A thumbnail in the look's own colours. */
function MiniThemed({ style }: { style: ThemedStyle }) {
	const p = THEMED_PALETTES[style];
	return (
		<div aria-hidden className='relative h-[150px] w-[88px] shrink-0 overflow-hidden rounded-[10px] border border-white/10' style={{ background: p.bg }}>
			<div className='h-6' style={{ background: p.ac }} />
			<div className='mx-auto -mt-2.5 h-5 w-5 rounded-full border-2' style={{ background: p.surf2, borderColor: p.bg }} />
			<div className='mx-auto mt-1.5 h-[5px] w-8 rounded' style={{ background: p.tx }} />
			<div className='mx-1.5 mt-2 h-3' style={{ background: p.ac, borderRadius: p.radius }} />
			<div className='mx-1.5 mt-1 h-3 border' style={{ background: p.surf, borderColor: p.bd, borderRadius: p.radius }} />
		</div>
	);
}

function MiniClassic() {
	return (
		<div aria-hidden className='relative h-[150px] w-[88px] shrink-0 overflow-hidden rounded-[14px] border border-white/10 bg-[#08080C]'>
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
		<div aria-hidden className='relative h-[150px] w-[88px] shrink-0 overflow-hidden rounded-[14px] border border-white/10 bg-[#0D0B09]'>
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

const OPTIONS: { key: Style; name: string; text: string }[] = [
	{ key: 'classic', name: 'Classic', text: 'Cover, round photo, clean list of your links. Calm and easy to read.' },
	{ key: 'spotlight', name: 'Spotlight', text: 'Your photo fills the top with your name over it. Bold, with big buttons and tiles.' },
	{ key: 'clean', name: 'Clean', text: 'White and blue. For professionals and firms.' },
	{ key: 'bold', name: 'Bold', text: 'Yellow and black with a large name. For promoters.' },
	{ key: 'midnight', name: 'Midnight', text: 'Deep navy, centred. For DJs and artists.' },
	{ key: 'naija', name: 'Naija', text: 'Green, pink and pattern. For fashion and events.' },
	{ key: 'studio', name: 'Studio', text: 'A tall photo and elegant type. For photographers.' },
	{ key: 'warm', name: 'Warm', text: 'Soft cream and terracotta. For coaches and wellness.' },
	{ key: 'corporate', name: 'Corporate', text: 'A navy letterhead. For company staff.' },
	{ key: 'craft', name: 'Craft', text: 'Kraft paper and serif type. For makers and artisans.' },
];

/** Owner picks how the public card looks. The card form saves the choice. */
export default function CardStylePicker({
	value,
	saved,
	onChange,
	slug,
}: {
	value: Style;
	saved: Style;
	onChange: (style: Style) => void;
	slug?: string | null;
}) {
	/** The themed looks are Pro Plus; the API refuses them otherwise. */
	const [premium, setPremium] = useState(false);
	useEffect(() => {
		fetch('/api/subscriptions/limits')
			.then((r) => r.json())
			.then((j) => setPremium(j?.data?.limits?.themeCustomization === 'full'))
			.catch(() => {});
	}, []);

	return (
		<div className='flex flex-col gap-3'>
			<div role='radiogroup' aria-label='Card look' className='grid grid-cols-[repeat(auto-fill,minmax(100px,1fr))] gap-2.5'>
				{OPTIONS.map((o) => {
					const on = value === o.key;
					const locked = !premium && isThemedStyle(o.key) && o.key !== saved;
					return (
						<button
							key={o.key}
							type='button'
							role='radio'
							aria-checked={on}
							disabled={locked}
							title={locked ? `${o.text} Part of Pro Plus.` : o.text}
							onClick={() => onChange(o.key)}
							className={`flex flex-col items-center gap-2 rounded-2xl p-2.5 disabled:opacity-55 ${on ? 'border-2 border-cp-primary' : 'border border-white/14 hover:bg-white/5'}`}
						>
							{isThemedStyle(o.key) ? <MiniThemed style={o.key} /> : o.key === 'classic' ? <MiniClassic /> : <MiniSpotlight />}
							<span className='flex items-center gap-1 text-[13px] font-semibold'>
								{locked && <Lock className='h-3 w-3' aria-label='Pro Plus' />}
								{o.name}
							</span>
						</button>
					);
				})}
			</div>
			<p className='text-[13px] text-[#9A9A9A]'>
				{OPTIONS.find((o) => o.key === value)?.text}{' '}
				{slug && (
					<a href={`/p/${slug}`} target='_blank' rel='noopener noreferrer' className='text-cp-primary hover:underline'>
						Open my saved card
					</a>
				)}
			</p>
			<p className='text-[13px] text-[#9A9A9A]'>
				Colours and section order are in{' '}
				<a href='/settings/connect-config' className='text-cp-primary hover:underline'>Look &amp; layout</a>.
			</p>
		</div>
	);
}
