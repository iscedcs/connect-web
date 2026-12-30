'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { download } from '@/components/cardholder/contacts/export';
import { GHOST, PANEL } from '@/components/cardholder/page-title';

const FAILURES: Record<number, string> = {
	401: 'Sign in again, then try once more.',
	404: 'Downloading your data is not available yet.',
	429: 'You can download your data once an hour. Try again later.',
};

export default function DownloadData() {
	const [busy, setBusy] = useState(false);

	async function run() {
		setBusy(true);
		try {
			const res = await fetch('/api/me/export', { cache: 'no-store' });
			if (!res.ok) {
				toast.error(FAILURES[res.status] ?? 'Could not get your data');
				return;
			}
			const day = new Date().toISOString().slice(0, 10);
			download(`lyncon-my-data-${day}.json`, 'application/json', await res.text());
		} catch {
			toast.error('Could not get your data');
		} finally {
			setBusy(false);
		}
	}

	return (
		<section className={`${PANEL} flex flex-wrap items-center justify-between gap-4 p-5`}>
			<div className='max-w-[460px]'>
				<h2 className='text-[15px] font-medium'>Download my data</h2>
				<p className='text-sm text-[#9A9A9A]'>
					Your cards and what is on them, contacts, plan and payments, as one file. Wallet and sign-in data are kept by other ISCE services and are not in it.
				</p>
			</div>
			<button type='button' className={GHOST} onClick={run} disabled={busy}>
				<Download className='h-4 w-4' />
				{busy ? 'Getting it...' : 'Download'}
			</button>
		</section>
	);
}
