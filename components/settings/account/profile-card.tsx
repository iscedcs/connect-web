'use client';

import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { URLS } from '@/lib/const';
import { getAvatarInitials } from '@/lib/utils';
import { Copy, Eye, Pencil, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';

export interface Profile {
	id: string;
	name: string;
	position: string;
	profilePhoto?: string | null;
	slug?: string | null;
	is_default: boolean;
	/** Not sent by the API yet; the card shows a dash until it is. */
	viewsThisMonth?: number | null;
}

const AVATAR_COLOURS = ['#F28C28', '#60A5FA', '#A78BFA', '#34D399', '#F472B6'];
const GHOST =
	'inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-white/28 px-4 text-sm font-medium hover:bg-white/5';
const ICON =
	'inline-flex size-10 items-center justify-center rounded-full border border-white/28 hover:bg-white/5 disabled:opacity-50';

export default function ProfileCard({
	profile,
	index,
	devices,
	accessToken,
	onUpdated,
}: {
	profile: Profile;
	index: number;
	devices?: number;
	accessToken: string;
	onUpdated: () => Promise<void>;
}) {
	const [isSettingDefault, setIsSettingDefault] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [isCloning, setIsCloning] = useState(false);

	const handleSetDefault = async () => {
		if (isSettingDefault) return;

		setIsSettingDefault(true);

		try {
			const url = `${
				process.env.NEXT_PUBLIC_CONNECT_API_URL
			}${URLS.multi_profile.set_default_one.replace(
				'{profileId}',
				profile.id,
			)}`;

			const res = await fetch(url, {
				method: 'PATCH',
				headers: { Authorization: `Bearer ${accessToken}` },
			});

			const json = await res.json();

			if (res.ok) {
				toast.success('Default card changed');
			} else {
				toast.error(json.message);
			}

			await onUpdated();
		} finally {
			setIsSettingDefault(false);
		}
	};

	const handleDelete = async () => {
		if (isDeleting) return;

		setIsDeleting(true);

		try {
			const url = `${
				process.env.NEXT_PUBLIC_CONNECT_API_URL
			}${URLS.multi_profile.delete_one.replace('{profileId}', profile.id)}`;

			const res = await fetch(url, {
				method: 'PATCH',
				headers: { Authorization: `Bearer ${accessToken}` },
			});

			const json = await res.json();

			if (res.ok) toast.success('Card deleted');
			else toast.error(json.message);

			await onUpdated();
		} finally {
			setIsDeleting(false);
		}
	};

	const handleClone = async () => {
		if (isCloning) return;

		setIsCloning(true);

		try {
			const url = `${
				process.env.NEXT_PUBLIC_CONNECT_API_URL
			}${URLS.multi_profile.clone_a_profile.replace(
				'{profileId}',
				profile.id,
			)}`;

			const res = await fetch(url, {
				method: 'POST',
				headers: { Authorization: `Bearer ${accessToken}` },
			});

			const json = await res.json();

			if (res.ok) {
				toast.success('Card copied');
				await onUpdated();
			} else {
				toast.error(json.message);
			}
		} finally {
			setIsCloning(false);
		}
	};

	const host = (process.env.NEXT_PUBLIC_URL || '').replace(/^https?:\/\//, '').replace(/\/$/, '');
	const photo = profile.profilePhoto;

	return (
		<article className='flex flex-col gap-4 rounded-[20px] border border-white/10 bg-[#131313] p-[22px]'>
			<div className='flex items-start justify-between gap-3'>
				<div className='flex min-w-0 items-center gap-3.5'>
					<span
						aria-hidden='true'
						className='flex size-[52px] shrink-0 items-center justify-center overflow-hidden rounded-full text-lg font-bold text-[#1F1A14]'
						style={{ background: AVATAR_COLOURS[index % AVATAR_COLOURS.length] }}
					>
						{photo?.startsWith('http') ?
							<Image src={photo} alt='' width={52} height={52} unoptimized className='size-full object-cover' />
						:	getAvatarInitials(profile.name)}
					</span>
					<div className='flex min-w-0 flex-col gap-0.5'>
						<h2 className='truncate text-[17px] font-semibold'>{profile.name}</h2>
						{profile.position && <p className='truncate text-sm text-[#9A9A9A]'>{profile.position}</p>}
					</div>
				</div>
				{profile.is_default ?
					<span className='inline-flex h-6 shrink-0 items-center rounded-full bg-cp-primary/15 px-2.5 text-xs font-semibold text-cp-primary'>
						Default
					</span>
				:	<button
						type='button'
						onClick={handleSetDefault}
						disabled={isSettingDefault}
						className='shrink-0 text-[13px] font-semibold text-cp-primary disabled:opacity-50'
					>
						{isSettingDefault ? 'Saving...' : 'Make default'}
					</button>
				}
			</div>

			{profile.slug && (
				<span className='truncate text-[13px] text-[#C9C6BF]'>{host}/p/{profile.slug}</span>
			)}

			<span className='text-[13px] text-[#9A9A9A]'>
				{profile.viewsThisMonth?.toLocaleString() ?? '—'} {profile.viewsThisMonth === 1 ? 'view' : 'views'} this month
				{devices !== undefined && ` · ${devices} ${devices === 1 ? 'device' : 'devices'} paired`}
			</span>

			<div className='mt-auto flex flex-wrap gap-2'>
				<Link href={`/settings/account/edit/${profile.id}`} className={GHOST}>
					<Pencil className='size-4' />
					Edit
				</Link>
				{profile.slug && (
					<Link href={`/profiles/${profile.slug}/preview`} className={GHOST}>
						<Eye className='size-4' />
						Preview
					</Link>
				)}
				<button type='button' onClick={handleClone} disabled={isCloning} className={ICON} aria-label='Make a copy' title='Make a copy'>
					<Copy className='size-4' />
				</button>
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<button type='button' disabled={isDeleting} className={ICON} aria-label='Delete card' title='Delete card'>
							<Trash2 className='size-4' />
						</button>
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>Delete {profile.name}?</AlertDialogTitle>
							<AlertDialogDescription>
								Its link stops working. You can bring it back from Deleted cards.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Keep it</AlertDialogCancel>
							<AlertDialogAction onClick={handleDelete}>Delete card</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</div>
		</article>
	);
}
