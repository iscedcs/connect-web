import { getAuthInfo } from '@/actions/auth';
import ShopPage from '@/components/cardholder/connect/shop/shop-page';
import { URLS } from '@/lib/const';

export const dynamic = 'force-dynamic';

export default async function ShopLinksPage() {
	const auth = await getAuthInfo();
	const isAuthed = !('error' in auth) && !auth.isExpired;
	const accessToken = auth?.accessToken;
	let profileId: string | null = null;

	if (accessToken) {
		try {
			const res = await fetch(
				`${process.env.NEXT_PUBLIC_CONNECT_API_URL}${URLS.multi_profile.all}`,
				{
					headers: { Authorization: `Bearer ${accessToken}` },
					cache: 'no-store',
				},
			);
			const json = await res.json();
			if (json?.data?.profiles?.length) {
				const defaultProfile =
					json.data.profiles.find((p: any) => p.is_default === true) ??
					json.data.profiles[0];
				profileId = defaultProfile.id;
			}
		} catch (err) {
			console.error('Error fetching profiles:', err);
		}
	}

	return (
		<main className='min-h-screen bg-black text-white'>
			<section className='relative px-5 pb-4 pt-10'>
				<h1 className='text-3xl font-semibold leading-snug tracking-tight'>
					Shop
					<span className='ml-1 bg-gradient-to-r from-primary/80 to-white/90 bg-clip-text text-transparent'>
						on your card
					</span>
				</h1>
				<p className='mt-3 max-w-md text-sm leading-relaxed text-white/60'>
					Show products from your LYDYA store on your card. People tap a product
					and buy it safely on LYDYA.
				</p>
				<div className='mt-6 h-px bg-gradient-to-r from-white/10 via-white/5 to-transparent' />
			</section>
			<section className='p-5'>
				<ShopPage
					accessToken={accessToken}
					profileId={profileId ?? undefined}
					isAuthed={isAuthed}
				/>
			</section>
		</main>
	);
}
