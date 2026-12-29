import { getAuthInfo } from '@/actions/auth';
import {
	getMyArtisanProfile,
	getArtisanServices,
} from '@/lib/services/artisan';
import { getConnectProfile } from '@/lib/services/profile';
import { redirect } from 'next/navigation';
import ArtisanServicesClient from '@/components/cardholder/artisan/services/artisan-services-client';
import { generateMetadata } from '@/lib/metadata';

export const metadata = generateMetadata({
	title: 'Manage Services',
	description: 'Add, edit and manage your artisan services.',
	keywords: ['artisan', 'services', 'manage'],
});

export default async function ArtisanServicesPage() {
	const [authInfo, connectProfile] = await Promise.all([
		getAuthInfo(),
		getConnectProfile(),
	]);

	const isAuthed = !('error' in authInfo) && !authInfo.isExpired;
	if (!isAuthed || !connectProfile?.id) {
		redirect('/dashboard');
	}

	const artisan = await getMyArtisanProfile(connectProfile.id);
	if (!artisan) {
		redirect('/connect/artisan/setup');
	}

	const services = await getArtisanServices(connectProfile.id);

	return (
		<main className='relative text-[#F5F3EE]'>
			<div className='mx-auto w-full max-w-[1180px] px-4 py-5 lg:px-8 lg:pb-16 lg:pt-9'>
				<ArtisanServicesClient
					services={services}
					accessToken={authInfo.accessToken}
					profileId={connectProfile.id}
				/>
			</div>
		</main>
	);
}
