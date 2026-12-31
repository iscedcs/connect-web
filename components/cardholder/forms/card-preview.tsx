'use client';

import { useEffect, useState } from 'react';
import { resolveCardTheme, type CardStyle } from '@/lib/public-card/theme';

/** A picture chosen but not yet uploaded, or the saved one. */
export function usePictureUrl(value: unknown): string | null {
	const [url, setUrl] = useState<string | null>(null);
	useEffect(() => {
		if (!(value instanceof File)) {
			setUrl(typeof value === 'string' && value ? value : null);
			return;
		}
		const next = URL.createObjectURL(value);
		setUrl(next);
		return () => URL.revokeObjectURL(next);
	}, [value]);
	return url;
}

const initials = (name: string) =>
	name.split(' ').map((n) => n[0]).filter(Boolean).slice(0, 2).join('').toUpperCase() || '?';

/** A phone-sized sketch of the public card that follows the form as you type. */
export default function CardPreview({
	name,
	position,
	bio,
	photo,
	cover,
	style,
}: {
	name: string;
	position: string;
	bio: string;
	photo: string | null;
	cover: string | null;
	style: CardStyle;
}) {
	const { vars } = resolveCardTheme(null, style);
	return (
		<aside className='flex flex-col items-center gap-3 lg:sticky lg:top-6'>
			<span className='font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>Live preview</span>
			<div className='h-[580px] w-[280px] rounded-[46px] bg-[#1B1B1B] p-2.5 shadow-[0_40px_80px_rgba(0,0,0,.55),0_0_0_1px_rgba(245,243,238,.12)]'>
				<div style={vars} className='flex h-full w-full flex-col overflow-hidden rounded-[37px] bg-[var(--c-bg)] text-[var(--c-tx)]'>
					<div
						className='h-28 shrink-0 bg-cover bg-center'
						style={{ backgroundImage: cover ? `url("${cover}")` : 'linear-gradient(135deg,var(--c-ac),var(--c-surf2))' }}
					/>
					<div className='-mt-10 flex flex-col items-center gap-2 px-[18px] text-center'>
						<span
							className='flex h-20 w-20 items-center justify-center rounded-full border-4 border-[var(--c-bg)] bg-[var(--c-surf2)] bg-cover bg-center text-2xl font-bold'
							style={photo ? { backgroundImage: `url("${photo}")` } : undefined}
						>
							{photo ? '' : initials(name)}
						</span>
						<span className='w-full break-words text-[19px] font-bold leading-tight'>{name || 'Your name'}</span>
						{position && <span className='w-full truncate text-[13px] text-[var(--c-mu)]'>{position}</span>}
						{bio && <span className='line-clamp-3 text-xs leading-relaxed text-[var(--c-mu)]'>{bio}</span>}
						<span className='mt-1 flex h-[42px] w-full items-center justify-center rounded-full bg-[var(--c-ac)] text-sm font-semibold text-[var(--c-on)]'>
							Save contact
						</span>
						{[0, 1].map((i) => (
							<span key={i} className='h-10 w-full rounded-xl border border-[var(--c-bd)] bg-[var(--c-surf)]' />
						))}
					</div>
				</div>
			</div>
		</aside>
	);
}
