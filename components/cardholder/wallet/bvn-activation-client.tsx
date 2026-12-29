'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import BvnScreen from './bvn-screen';
import { csrfFetch } from '@/lib/csrf-client';
import { Loader2, RefreshCw, XCircle } from 'lucide-react';

type BvnFormData = { bvn: string; accountNumber: string; bankCode: string };

/**
 * Client wrapper around BvnScreen that wires up the real API call.
 * Checks wallet status on mount — if BVN_SUBMITTED, shows a recheck UI
 * instead of the form. If BVN_VERIFIED, redirects to settings.
 */
export default function BvnActivationClient() {
	const router = useRouter();
	const [walletStatus, setWalletStatus] = useState<string | null>(null);
	const [rejectionReason, setRejectionReason] = useState<string | null>(null);
	const [showRetryForm, setShowRetryForm] = useState(false);
	const [loading, setLoading] = useState(true);
	const [rechecking, setRechecking] = useState(false);

	// Fetch wallet status on mount
	useEffect(() => {
		(async () => {
			try {
				const res = await fetch('/api/wallet/status');
				if (res.ok) {
					const json = await res.json();
					const status = json?.data?.kycStatus ?? null;
					setWalletStatus(status);
					if (json?.data?.kycRejectionReason) {
						setRejectionReason(json.data.kycRejectionReason);
					}
					if (status === 'BVN_VERIFIED') {
						toast.success('Your wallet is already activated!');
						router.push('/wallet');
						return;
					}
				}
			} catch {
				// Ignore — show the form as fallback
			} finally {
				setLoading(false);
			}
		})();
	}, [router]);

	// Recheck KYC status from Paystack
	const handleRecheck = async () => {
		setRechecking(true);
		try {
			const res = await fetch('/api/wallet/kyc-status');
			if (!res.ok) {
				toast.error('Could not check status. Try again later.');
				return;
			}
			const json = await res.json();
			const status = json?.data?.kycStatus;
			setWalletStatus(status);

			if (status === 'BVN_VERIFIED') {
				toast.success(
					'Wallet activated! Your virtual account is ready.',
				);
				setTimeout(() => router.push('/wallet'), 1500);
			} else if (status === 'REJECTED') {
				toast.error(
					'Verification was rejected. Please try again with correct details.',
				);
				setWalletStatus('REJECTED');
			} else if (status === 'UNVERIFIED') {
				// Stale customer record was cleared — let user re-submit
				toast.info(
					json?.data?.message ||
						'Please submit your BVN again to start verification.',
				);
				setWalletStatus('UNVERIFIED');
			} else {
				toast.info(
					'Still processing. Paystack is verifying your identity — check back shortly.',
				);
			}
		} catch {
			toast.error('Something went wrong. Please try again.');
		} finally {
			setRechecking(false);
		}
	};

	const handleContinue = async (data: BvnFormData) => {
		const isRetry =
			showRetryForm ||
			walletStatus === 'REJECTED' ||
			walletStatus === 'UNVERIFIED';
		const endpoint = isRetry ? '/api/wallet/kyc-retry' : '/api/wallet/kyc';
		try {
			const res = await csrfFetch(endpoint, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					bvn: data.bvn,
					accountNumber: data.accountNumber,
					bankCode: data.bankCode,
				}),
			});

			const json = await res.json();

			if (!res.ok || !json.success) {
				toast.error(
					json.message || 'Verification failed. Please try again.',
				);
				return;
			}

			// Already verified or just submitted
			if (json.data?.kycStatus === 'BVN_VERIFIED') {
				toast.success('Your wallet is already activated!');
			} else {
				toast.success(
					"BVN submitted! We'll notify you once your wallet is activated.",
				);
				setWalletStatus('BVN_SUBMITTED');
			}

			router.push('/wallet');
		} catch {
			toast.error('Something went wrong. Please check your connection.');
		}
	};

	// Loading state
	if (loading) {
		return (
			<div className='flex min-h-[60vh] items-center justify-center'>
				<Loader2 className='w-6 h-6 animate-spin text-white/50' />
			</div>
		);
	}

	// BVN already submitted — show recheck UI or retry form
	if (walletStatus === 'BVN_SUBMITTED') {
		if (showRetryForm) {
			return (
				<div className='flex flex-col'>
					<div className='mx-auto mt-5 flex w-[calc(100%-2rem)] max-w-[728px] flex-col gap-1 rounded-[20px] border border-amber-300/30 bg-amber-300/8 px-5 py-4'>
						<div className='flex items-center justify-between'>
							<div className='flex items-center gap-3'>
								<RefreshCw className='w-5 h-5 text-yellow-400 flex-shrink-0' />
								<p className='text-yellow-300 text-sm font-medium'>
									Enter your corrected details to restart verification.
								</p>
							</div>
							<button
								onClick={() => setShowRetryForm(false)}
								className='text-yellow-400/70 text-xs hover:text-yellow-300 transition-colors ml-4 flex-shrink-0'
							>
								Cancel
							</button>
						</div>
						<p className='text-yellow-400/70 text-xs ml-8'>
							The previous pending submission will be replaced.
						</p>
					</div>
					<BvnScreen
						onContinue={handleContinue}
						backHref='#'
					/>
				</div>
			);
		}

		return (
			<div className='mx-auto my-10 flex w-[calc(100%-2rem)] max-w-[560px] flex-col items-center gap-6 rounded-[20px] border border-white/10 bg-[#131313] px-6 py-12 text-center'>
				<div className='w-16 h-16 rounded-full bg-yellow-500/10 flex items-center justify-center'>
					<RefreshCw className='w-8 h-8 text-yellow-400' />
				</div>
				<div>
					<h2 className='text-xl font-semibold text-white mb-2'>
						We’re checking your BVN
					</h2>
					<p className='text-[#9A9A9A] text-sm max-w-xs'>
						Your BVN has been submitted to Paystack for
						verification. This usually takes a few minutes.
					</p>
				</div>
				<button
					onClick={handleRecheck}
					disabled={rechecking}
					className='flex items-center gap-2 min-h-11 px-6 bg-cp-primary text-cp-on-primary rounded-full font-semibold hover:bg-cp-primary-hover text-sm disabled:opacity-50 transition-opacity'
				>
					{rechecking ?
						<Loader2 className='w-4 h-4 animate-spin' />
					:	<RefreshCw className='w-4 h-4' />}
					{rechecking ? 'Checking' : 'Check again'}
				</button>
				<button
					onClick={() => setShowRetryForm(true)}
					className='text-yellow-400/70 text-sm hover:text-yellow-300 transition-colors underline underline-offset-2'
				>
					Use different information
				</button>
				<button
					onClick={() => router.push('/wallet')}
					className='text-white/40 text-sm hover:text-white/60 transition-colors'
				>
					Back to wallet
				</button>
			</div>
		);
	}

	// REJECTED — show retry banner + form
	if (walletStatus === 'REJECTED') {
		return (
			<div className='flex flex-col'>
				<div className='mx-auto mt-5 flex w-[calc(100%-2rem)] max-w-[728px] flex-col gap-1 rounded-[20px] border border-red-500/30 bg-red-500/8 px-5 py-4'>
					<div className='flex items-center gap-3'>
						<XCircle className='w-5 h-5 text-red-400 flex-shrink-0' />
						<p className='text-red-300 text-sm font-medium'>
							Verification rejected. Please try again with corrected details.
						</p>
					</div>
					{rejectionReason && (
						<p className='text-red-400/80 text-xs ml-8'>
							Reason: {rejectionReason}
						</p>
					)}
				</div>
				<BvnScreen
					onContinue={handleContinue}
					backHref='/wallet'
				/>
			</div>
		);
	}

	// Default — show the BVN form (UNVERIFIED or null)
	return (
		<BvnScreen
			onContinue={handleContinue}
			backHref='/wallet'
		/>
	);
}
