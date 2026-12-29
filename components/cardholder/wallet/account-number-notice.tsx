const WALLET_WEB_URL =
	process.env.NEXT_PUBLIC_WALLET_WEB_URL || 'https://wallet.isce.app';

/**
 * A verified wallet can still be missing its account number, usually because
 * the profile has no phone number. Fiscus is the one place that fixes this.
 */
export default function AccountNumberNotice() {
	return (
		<div className='flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-amber-300/30 bg-amber-300/8 p-5'>
			<div>
				<p className='text-[15px] font-semibold'>Your account number isn’t ready yet</p>
				<p className='mt-1 text-sm text-[#B8B5AE]'>Finish this on Fiscus. You may need to add your mobile number.</p>
			</div>
			<a
				href={`${WALLET_WEB_URL}/settings/kyc`}
				className='inline-flex min-h-11 items-center justify-center rounded-full border border-white/28 px-5 text-sm font-medium hover:bg-white/5'
			>
				Get your account number
			</a>
		</div>
	);
}
