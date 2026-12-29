'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { toast } from 'sonner';

/** What to say to the assistant. The connector has the same words as a ready-made prompt. */
const FILL_CARD_MESSAGE =
	'Here is my CV or business card. Fill in my LYNCON card with my name, job title, short bio, city, phone, email, socials and website. Leave out my home address, date of birth and anyone else’s details. Show me everything before you save.';

function CopyButton({ text, label }: { text: string; label: string }) {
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
			aria-label={label}
			className='flex shrink-0 items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium hover:bg-white/15'
		>
			{copied ? <Check className='h-3.5 w-3.5' /> : <Copy className='h-3.5 w-3.5' />}
			{copied ? 'Copied' : 'Copy'}
		</button>
	);
}

/** Lets an assistant that is already connected fill in the card from a CV or business card. */
export function FillCardGuide() {
	return (
		<div className='space-y-4 rounded-[20px] border border-white/10 bg-[#131313] p-4'>
			<p className='text-sm text-[#B8B5AE]'>
				Give Claude or ChatGPT your CV or a photo of your business card, then send this message with it:
			</p>
			<div className='flex items-start gap-2 rounded-lg bg-black px-3 py-2.5 ring-1 ring-white/10'>
				<p className='min-w-0 flex-1 text-sm'>{FILL_CARD_MESSAGE}</p>
				<CopyButton text={FILL_CARD_MESSAGE} label='Copy the message' />
			</div>
			<p className='text-xs text-[#9A9A9A]'>
				Check what it found before you say yes. Visitors will see the phone numbers and emails you add. Your
				document goes to your Claude or ChatGPT account, not to LYNCON.
			</p>
		</div>
	);
}

/** How to connect Claude or ChatGPT: the address, and where to paste it. */
export function ConnectGuide({ url }: { url: string }) {

	return (
		<div className='space-y-4 rounded-[20px] border border-white/10 bg-[#131313] p-4'>
			<div className='flex items-center gap-2 rounded-lg bg-black px-3 py-2.5 ring-1 ring-white/10'>
				<code className='min-w-0 flex-1 truncate text-sm'>{url}</code>
				<CopyButton text={url} label='Copy the address' />
			</div>
			<ol className='list-decimal space-y-1.5 pl-5 text-sm text-[#B8B5AE]'>
				<li>
					In <strong className='text-white'>Claude</strong>: Customize → Connectors → Add → Add custom connector. A
					free account can have one.
				</li>
				<li>
					In <strong className='text-white'>ChatGPT</strong> on the web, with a Business, Enterprise or Edu plan:
					Plugins → + → Add custom MCP server.
				</li>
				<li>Paste the address above.</li>
				<li>Sign in with your ISCE account and choose what the assistant may do.</li>
			</ol>
			<p className='text-xs text-[#9A9A9A]'>
				You can switch off any permission, or disconnect, here at any time. Changes that can’t be undone wait for
				your yes on this page.
			</p>
		</div>
	);
}
