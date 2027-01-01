'use client';

import EditProfileForm from '@/components/cardholder/forms/editProfile-form';
import ProfileSkeleton from '@/components/shared/skeleton/profile-skeleton';
import { uploadImage } from '@/lib/client-upload';
import { toast } from 'sonner';
import { useState } from 'react';
import { URLS } from '@/lib/const';
import { useRouter } from 'next/navigation';
import CardStylePicker from '@/components/cardholder/card-style-picker';
import { normalizeCardStyle, type CardStyle } from '@/lib/public-card/theme';
import { GHOST, Screen } from '@/components/cardholder/page-title';

export default function ProfileClient({
	connectProfile,
	authUser,
	profileId,
	accessToken,
}: any) {
	const [loading, setLoading] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);
	const [profile, setProfile] = useState(connectProfile);
	const router = useRouter();
	const savedStyle = normalizeCardStyle(profile?.cardStyle);
	const [picked, setPicked] = useState<CardStyle | null>(null);
	const style = picked ?? savedStyle;

	async function refetch() {
		if (!profileId || !accessToken) return;

		setLoading(true);
		try {
			const res = await fetch(
				`${
					process.env.NEXT_PUBLIC_CONNECT_API_URL
				}${URLS.multi_profile.one.replace('{profileId}', profileId)}`,
				{
					headers: { Authorization: `Bearer ${accessToken}` },
				},
			);
			const json = await res.json();
			setProfile(json.data?.profile ?? null);
		} catch (e) {
			console.error(e);
			toast.error('Failed to refresh profile');
		} finally {
			setLoading(false);
		}
	}

	const mode: 'create' | 'update' = profile ? 'update' : 'create';

	if (loading) return <ProfileSkeleton />;

	const defaults =
		profile ?
			{
				name: profile?.name ?? '',
				slug: profile?.slug ?? '',
				position: profile?.position ?? '',
				company: profile?.company ?? '',
				bio: profile?.description ?? '',
				address:
					profile?.address?.street ??
					profile?.address ??
					profile?.location ??
					'',
				profileImage: profile?.profilePhoto ?? null,
				coverImage: profile?.coverPhoto ?? null,
			}
		:	{
				name:
					[authUser?.firstName, authUser?.lastName]
						.filter(Boolean)
						.join(' ') || '',
				position: authUser?.position || '',
				bio: authUser?.description || '',
				address: authUser?.address || '',
				profileImage: null,
				coverImage: null,
			};

	async function updateProfileFn(payload: any) {
		const res = await fetch(
			`${
				process.env.NEXT_PUBLIC_CONNECT_API_URL
			}${URLS.multi_profile.update_one.replace('{profileId}', profileId)}`,
			{
				method: 'PATCH',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${accessToken}`,
				},
				body: JSON.stringify(payload),
			},
		);

		const json = await res.json();
		if (!res.ok) throw new Error(json.message);
	}

	async function deleteProfileFn() {
		const res = await fetch(
			`${
				process.env.NEXT_PUBLIC_CONNECT_API_URL
			}${URLS.multi_profile.delete_one.replace('{profileId}', profileId)}`,
			{
				method: 'PATCH',
				headers: { Authorization: `Bearer ${accessToken}` },
			},
		);

		if (!res.ok) throw new Error('Failed to delete profile');
	}

	return (
		<Screen>
			<EditProfileForm
				style={style}
				look={
					mode === 'update' && (
						<CardStylePicker value={style} saved={savedStyle} onChange={setPicked} slug={profile?.slug} />
					)
				}
				danger={mode === 'update' && (
				<section className='flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-red-500/25 p-5'>
					<div>
						<p className='text-[15px] font-semibold'>Delete this card</p>
						<p className='mt-1 text-sm text-[#9A9A9A]'>
							Its link stops working. You can bring it back from Deleted cards.
						</p>
					</div>
					{confirmDelete ? (
						<div className='flex flex-wrap gap-2.5'>
							<button
								type='button'
								className='inline-flex min-h-11 items-center justify-center rounded-full bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700'
								onClick={async () => {
									try {
										await deleteProfileFn();
										toast.success('Card deleted');
										window.location.href = '/profiles';
									} catch {
										toast.error('We couldn’t delete that card.');
									}
								}}
							>
								Yes, delete it
							</button>
							<button type='button' className={GHOST} onClick={() => setConfirmDelete(false)}>
								Keep it
							</button>
						</div>
					) : (
						<button
							type='button'
							className='inline-flex min-h-11 items-center justify-center rounded-full border border-red-500/40 px-5 text-sm font-semibold text-red-300 hover:bg-red-500/10'
							onClick={() => setConfirmDelete(true)}
						>
							Delete card
						</button>
					)}
				</section>
				)}
				defaultValues={defaults}
				accessToken={accessToken}
				mode={mode}
				onSubmit={async (data: any) => {
					try {
						let profilePhotoUrl: string | undefined;
						let coverPhotoUrl: string | undefined;

						if (data.profileImage instanceof File) {
							const up = await uploadImage(
								data.profileImage,
								'profiles',
							);
							profilePhotoUrl = up.url;
						}

						if (data.coverImage instanceof File) {
							const up = await uploadImage(
								data.coverImage,
								'covers',
							);
							coverPhotoUrl = up.url;
						}

						const structured = (data as any).structuredAddress;

						const slug = data.slug?.trim();

						const payload: any = {
							name: data.name,
							position: data.position ?? '',
							description: data.bio ?? '',
							address:
								structured ?
									{
										street: structured.street ?? '',
										city: structured.city ?? '',
										state: structured.state ?? '',
										zipCode: structured.zipCode ?? '',
										country: structured.country ?? '',
									}
								:	{ street: data.address ?? '' },
							location:
								structured ?
									[
										structured.city,
										structured.state,
										structured.country,
									]
										.filter(Boolean)
										.join(', ')
								:	data.address || '',
						};

						if (slug) payload.slug = slug;
						// Sent only when changed, so an older API still saves the rest.
						if (style !== savedStyle) payload.cardStyle = style;
						if ((data.company ?? '') !== (profile?.company ?? ''))
							payload.company = data.company ?? '';

						if (profilePhotoUrl)
							payload.profilePhoto = profilePhotoUrl;
						if (coverPhotoUrl) payload.coverPhoto = coverPhotoUrl;

						if (mode === 'update') {
							await updateProfileFn(payload);
							toast.success('Card saved');
							router.push('/profiles');
						}
						await refetch();
					} catch (err: any) {
						console.error(err);
						toast.error(err.message || 'Save error');
					}
				}}
			/>

		</Screen>
	);
}
