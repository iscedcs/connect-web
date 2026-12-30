'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { GHOST, PRIMARY } from '@/components/cardholder/page-title';
import type { CardBrief } from '@/lib/services/ai-assistants';
import { cn } from '@/lib/utils';

const APP_COLOURS: Record<string, string> = { Claude: '#D97757', ChatGPT: '#9CA3AF' };

/** A letter in a coloured square, so two apps are easy to tell apart. */
export function AppTile({ app, className }: { app: string; className?: string }) {
	return (
		<span
			aria-hidden='true'
			style={{ backgroundColor: APP_COLOURS[app] ?? '#B8B5AE' }}
			className={cn(
				'flex size-10 shrink-0 items-center justify-center rounded-xl text-base font-bold text-[#0B0B0B]',
				className,
			)}
		>
			{app === 'ChatGPT' ? 'G' : (app.trim()[0] ?? 'A').toUpperCase()}
		</span>
	);
}

export function CardPhoto({ card, className }: { card: Pick<CardBrief, 'name' | 'profilePhoto'>; className?: string }) {
	const initials = card.name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word[0].toUpperCase())
		.join('');
	return (
		<span
			aria-hidden='true'
			className={cn(
				'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cp-primary font-bold text-cp-on-primary',
				className,
			)}
		>
			{card.profilePhoto ? (
				// eslint-disable-next-line @next/next/no-img-element
				<img src={card.profilePhoto} alt='' className='size-full object-cover' />
			) : (
				initials
			)}
		</span>
	);
}

export function CopyButton({
	text,
	label,
	children = 'Copy',
	primary = false,
	iconOnlyOnPhone = false,
	className,
}: {
	text: string;
	label: string;
	children?: string;
	primary?: boolean;
	iconOnlyOnPhone?: boolean;
	className?: string;
}) {
	const [copied, setCopied] = useState(false);

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			toast.error('We couldn’t copy that. Select the words and copy them yourself.');
			return;
		}
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	}

	return (
		<button
			type='button'
			onClick={copy}
			aria-label={copied ? 'Copied' : label}
			className={cn(
				primary ? PRIMARY : GHOST,
				'shrink-0 px-4',
				iconOnlyOnPhone && 'max-sm:w-11 max-sm:px-0',
				className,
			)}
		>
			{copied ? <Check className='size-4' /> : <Copy className='size-4' />}
			<span className={iconOnlyOnPhone ? 'max-sm:hidden' : undefined}>{copied ? 'Copied' : children}</span>
		</button>
	);
}
