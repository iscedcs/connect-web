'use client';

import { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { csrfFetch } from '@/lib/csrf-client';
import PageTitle, { GHOST, PANEL, Screen } from '@/components/cardholder/page-title';

const CONFIRMATION_TEXT = 'DELETE MY ACCOUNT';

const WHAT_HAPPENS = [
	'Your cards and everything on them are deleted',
	'Your links, contacts and files are removed',
	'Your NFC cards and wristbands stop working',
	'You are logged out straight away',
	'This can’t be undone',
];

export default function DeleteAccount() {
	const [step, setStep] = useState<'info' | 'confirm' | 'deleting' | 'done'>('info');
	const [confirmInput, setConfirmInput] = useState('');
	const [error, setError] = useState<string | null>(null);

	const canDelete = confirmInput === CONFIRMATION_TEXT;

	async function handleDelete() {
		if (!canDelete) return;
		setStep('deleting');
		setError(null);
		try {
			const res = await csrfFetch('/api/auth/delete-account', { method: 'PATCH' });
			if (!res.ok) {
				const data = await res.json().catch(() => ({}));
				throw new Error(data.error || 'We couldn’t delete your account. Try again.');
			}
			setStep('done');
			setTimeout(() => {
				window.location.href = '/';
			}, 3000);
		} catch (err) {
			setError(err instanceof Error ? err.message : 'Something went wrong. Try again.');
			setStep('confirm');
		}
	}

	if (step === 'done') {
		return (
			<Screen narrow>
				<div className={`${PANEL} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
					<span className='flex h-14 w-14 items-center justify-center rounded-full bg-red-500/12'>
						<Trash2 className='h-6 w-6 text-red-300' />
					</span>
					<h1 className='text-xl font-semibold'>Your account is deleted</h1>
					<p className='text-sm text-[#9A9A9A]'>We’ll take you to the home page in a moment.</p>
				</div>
			</Screen>
		);
	}

	return (
		<Screen narrow>
			<PageTitle eyebrow='Account' title='Delete account' text='Close your LYNCON account and remove everything on it.' />

			<section className='flex items-start gap-3 rounded-[20px] border border-red-500/30 bg-red-500/8 p-5'>
				<AlertTriangle className='mt-0.5 h-5 w-5 shrink-0 text-red-300' />
				<div>
					<p className='text-[15px] font-semibold text-red-200'>This is permanent</p>
					<p className='mt-1 text-sm text-[#B8B5AE]'>
						If you only want to stop using one card, you can delete that card from{' '}
						<Link href='/profiles' className='text-cp-primary hover:underline'>
							My cards
						</Link>{' '}
						instead.
					</p>
				</div>
			</section>

			<section className={`${PANEL} p-5`}>
				<h2 className='text-[15px] font-semibold'>What happens when you delete your account</h2>
				<ul className='mt-3 flex flex-col gap-2 text-sm text-[#B8B5AE]'>
					{WHAT_HAPPENS.map((line) => (
						<li key={line} className='flex items-start gap-2.5'>
							<span className='mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-red-300' />
							{line}
						</li>
					))}
				</ul>
			</section>

			{step === 'info' ? (
				<div className='flex flex-wrap gap-2.5'>
					<button
						onClick={() => setStep('confirm')}
						className='inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-red-500/40 px-5 text-sm font-semibold text-red-300 hover:bg-red-500/10'
					>
						I want to delete my account
					</button>
					<Link href='/settings' className={GHOST}>
						Keep my account
					</Link>
				</div>
			) : (
				<section className={`${PANEL} flex flex-col gap-4 p-5`}>
					<label htmlFor='confirm-delete' className='text-sm text-[#B8B5AE]'>
						Type <span className='font-mono font-semibold text-red-300'>{CONFIRMATION_TEXT}</span> to confirm
					</label>
					<input
						id='confirm-delete'
						type='text'
						value={confirmInput}
						onChange={(e) => setConfirmInput(e.target.value)}
						disabled={step === 'deleting'}
						placeholder={CONFIRMATION_TEXT}
						autoComplete='off'
						className='min-h-11 w-full rounded-xl border border-white/12 bg-white/4 px-4 text-sm placeholder:text-white/25 focus:border-red-400/60 focus:outline-none disabled:opacity-50'
					/>
					{error && <p className='rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-300'>{error}</p>}
					<div className='flex flex-wrap gap-2.5'>
						<button
							onClick={handleDelete}
							disabled={!canDelete || step === 'deleting'}
							className='inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50'
						>
							{step === 'deleting' ? (
								<>
									<Loader2 className='h-4 w-4 animate-spin' />
									Deleting
								</>
							) : (
								'Delete my account'
							)}
						</button>
						<button
							onClick={() => {
								setStep('info');
								setConfirmInput('');
								setError(null);
							}}
							disabled={step === 'deleting'}
							className={GHOST}
						>
							Cancel
						</button>
					</div>
				</section>
			)}
		</Screen>
	);
}
