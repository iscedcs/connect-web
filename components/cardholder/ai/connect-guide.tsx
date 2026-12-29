'use client';

import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** How to connect Claude or ChatGPT: the address, and where to paste it. */
export function ConnectGuide({ url }: { url: string }) {
	const [copied, setCopied] = useState(false);

	async function copy() {
		await navigator.clipboard.writeText(url);
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	}

	return (
		<div className='space-y-4 rounded-[20px] border border-white/10 bg-[#131313] p-4'>
			<div className='flex items-center gap-2 rounded-lg bg-black px-3 py-2.5 ring-1 ring-white/10'>
				<code className='min-w-0 flex-1 truncate text-sm'>{url}</code>
				<button
					onClick={copy}
					className='flex shrink-0 items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 text-xs font-medium hover:bg-white/15'
				>
					{copied ? <Check className='h-3.5 w-3.5' /> : <Copy className='h-3.5 w-3.5' />}
					{copied ? 'Copied' : 'Copy'}
				</button>
			</div>
			<ol className='list-decimal space-y-1.5 pl-5 text-sm text-[#B8B5AE]'>
				<li>
					In <strong className='text-white'>Claude</strong>: Settings → Connectors → Add custom connector. In{' '}
					<strong className='text-white'>ChatGPT</strong>: Settings → Apps → Create app.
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
