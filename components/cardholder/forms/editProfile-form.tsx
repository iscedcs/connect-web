'use client';

import PageTitle, { GHOST, PANEL } from '@/components/cardholder/page-title';
import ImagePicker from '@/components/shared/image-picker';
import GoogleAddressField from '@/components/shared/location-auto-complete';
import { Button } from '@/components/ui/button';
import {
	Form,
	FormControl,
	FormField,
	FormItem,
	FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import CardPreview, { usePictureUrl } from './card-preview';
import type { CardStyle } from '@/lib/public-card/theme';
import { editProfileSchema, type EditProfileInput } from '@/schemas';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Check, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { roleLine } from '@/lib/public-card/role-line';

type Props = {
	defaultValues?: Partial<EditProfileInput>;
	accessToken: string;
	mode: 'create' | 'update';
	onSubmit?: (data: EditProfileInput) => void | Promise<void>;
	/** The card-look picker; only an existing card has one. */
	look?: React.ReactNode;
	/** The delete panel, shown above the save button. */
	danger?: React.ReactNode;
	/** The look the preview draws. */
	style?: CardStyle;
};

const HEADING = 'text-lg font-semibold';
const LABEL = 'mb-1.5 text-sm font-medium text-[#C9C6BF]';
const INPUT = 'w-full rounded-xl border-white/16 bg-[#0E0E0E] text-base placeholder:text-white/40';

const BIO_MAX = 160;

/** Shown before the slug, e.g. "lyncon.isce.app/p/". Follows NEXT_PUBLIC_URL. */
const profileLinkBase = (() => {
	try {
		return `${new URL(process.env.NEXT_PUBLIC_URL || 'https://lyncon.isce.app').host}/p/`;
	} catch {
		return 'lyncon.isce.app/p/';
	}
})();

export default function EditProfileForm({
	defaultValues,
	accessToken,
	mode,
	onSubmit,
	look,
	danger,
	style = 'classic',
}: Props) {
	const router = useRouter();
	const form = useForm<EditProfileInput>({
		resolver: zodResolver(editProfileSchema),
		mode: 'onChange',
		defaultValues: {
			name: '',
			slug: '',
			position: '',
			company: '',
			bio: '',
			address: '',

			profileImage: null,
			coverImage: null,
			...defaultValues,
		},
	});

	useEffect(() => {
		if (defaultValues) {
			form.reset({
				name: defaultValues.name ?? '',
				slug: defaultValues.slug ?? '',
				position: defaultValues.position ?? '',
				company: defaultValues.company ?? '',
				bio: defaultValues.bio ?? '',
				address: defaultValues.address ?? '',
				profileImage: defaultValues.profileImage ?? null,
				coverImage: defaultValues.coverImage ?? null,
			});
		}
	}, [
		defaultValues?.name,
		defaultValues?.slug,
		defaultValues?.position,
		defaultValues?.company,
		defaultValues?.bio,
		defaultValues?.address,
		defaultValues?.profileImage,
		defaultValues?.coverImage,
	]);

	const bioCount = form.watch('bio')?.length ?? 0;

	const isSubmitting = form.formState.isSubmitting;
	const isValid = form.formState.isValid;

	const submit = form.handleSubmit(async (data) => {
		if (onSubmit) {
			await onSubmit(data);
		}
	});

	const [name, position, company, bio, profileImage, coverImage] = form.watch(['name', 'position', 'company', 'bio', 'profileImage', 'coverImage']);
	const photoUrl = usePictureUrl(profileImage);
	const coverUrl = usePictureUrl(coverImage);

	return (
		<div className='flex flex-col gap-7'>
			<PageTitle
				eyebrow='My cards'
				title={mode === 'create' ? 'Make a card' : 'Edit card'}
				text={
					mode === 'create'
						? 'Add your name, role and photos. You can add links and more after.'
						: 'Changes show on every device and link once you save.'
				}
				actions={
					<button type='button' onClick={() => router.back()} className={GHOST}>
						<ArrowLeft className='h-4 w-4' />
						Back
					</button>
				}
			/>

			<div className='grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px]'>
				<Form {...form}>
					<form onSubmit={submit} className='flex min-w-0 flex-col gap-4'>
						<section className={`${PANEL} flex flex-col gap-4 p-5 lg:p-7`}>
							<h2 className={HEADING}>Photos</h2>
							<div className='flex flex-wrap gap-4'>
							<div className='flex flex-col gap-2'>
								<p className={LABEL}>Profile photo</p>
								<Controller
									control={form.control}
									name='profileImage'
									render={({ field: { value, onChange } }) => (
										<ImagePicker
											value={value instanceof File ? value : null}
											initialUrl={typeof value === 'string' ? value : null}
											onChange={onChange}
											variant='profile'
											className='!h-28 !w-28 !rounded-full [&_img]:!rounded-full'
										/>
									)}
								/>
							</div>
								<div className='min-w-[220px] flex-1'>
							<div className='flex flex-col gap-2'>
								<p className={LABEL}>Cover photo</p>
								<Controller
									control={form.control}
									name='coverImage'
									render={({ field: { value, onChange } }) => (
										<ImagePicker
											value={value instanceof File ? value : null}
											initialUrl={typeof value === 'string' ? value : null}
											onChange={onChange}
											variant='cover'
											className='!h-28'
										/>
									)}
								/>
							</div>
								</div>
							</div>
							<p className='text-[13px] text-[#9A9A9A]'>Tap a picture to change it. A square photo works best for your face.</p>
						</section>

						<section className={`${PANEL} flex flex-col gap-4 p-5 lg:p-7`}>
							<h2 className={HEADING}>About you</h2>
							<div className='grid gap-3.5 sm:grid-cols-2'>
						<FormField
							control={form.control}
							name='name'
							render={({ field }) => (
								<FormItem className='sm:col-span-2'>
									<p className={LABEL}>Full name</p>
									<FormControl>
										<Input {...field} value={field.value ?? ''} placeholder='Your name' className={INPUT} aria-invalid={!!form.formState.errors.name} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name='position'
							render={({ field }) => (
								<FormItem>
									<p className={LABEL}>Job or role</p>
									<FormControl>
										<Input {...field} value={field.value ?? ''} placeholder='e.g. Fashion designer' className={INPUT} aria-invalid={!!form.formState.errors.position} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
						<FormField
							control={form.control}
							name='company'
							render={({ field }) => (
								<FormItem>
									<p className={LABEL}>Company or business</p>
									<FormControl>
										<Input {...field} maxLength={120} value={field.value ?? ''} placeholder='e.g. Adaeze Stitches' className={INPUT} aria-invalid={!!form.formState.errors.company} />
									</FormControl>
									<FormMessage />
								</FormItem>
							)}
						/>
							</div>

							<FormField
								control={form.control}
								name='bio'
								render={({ field }) => (
									<FormItem>
										<p className={LABEL}>Short description</p>
										<FormControl>
											<Textarea {...field} value={field.value ?? ''} rows={3} maxLength={BIO_MAX} placeholder='What you do, in a sentence or two' className={INPUT} aria-invalid={!!form.formState.errors.bio} />
										</FormControl>
										<p className='text-right text-xs text-[#9A9A9A]'>{bioCount}/{BIO_MAX}</p>
										<FormMessage />
									</FormItem>
								)}
							/>

							<FormField
								control={form.control}
								name='address'
								render={({ field }) => (
									<FormItem>
										<p className={LABEL}>Address</p>
										<FormControl>
											<GoogleAddressField
												value={field.value ?? ''}
												onChange={(val) => field.onChange(val)}
												onSelectAddress={(structured) => form.setValue('structuredAddress', structured)}
											/>
										</FormControl>
										<FormMessage />
									</FormItem>
								)}
							/>

							<FormField
								control={form.control}
								name='slug'
								render={({ field }) => {
									const slugError = form.formState.errors.slug;
									const hasSlug = (field.value ?? '').length >= 3;
									return (
										<FormItem>
											<p className={LABEL}>Card link</p>
											<FormControl>
												<div className='flex items-center rounded-xl border border-white/16 bg-[#0E0E0E] focus-within:border-cp-primary'>
													<span className='shrink-0 pl-3 text-[15px] text-[#9A9A9A]'>{profileLinkBase}</span>
													<Input
														{...field}
														value={field.value ?? ''}
														onChange={(e) =>
															field.onChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/--+/g, '-'))
														}
														placeholder='your-name'
														className='min-w-0 border-0 bg-transparent pl-0 shadow-none focus-visible:ring-0'
														aria-invalid={!!slugError}
													/>
													{hasSlug && !slugError && <Check className='mr-3 h-4 w-4 shrink-0 text-cp-success' />}
													{slugError && <X className='mr-3 h-4 w-4 shrink-0 text-red-400' />}
												</div>
											</FormControl>
											{mode === 'update' && (
												<p className='text-[13px] text-cp-primary'>
													Changing it breaks links you already shared. Your NFC devices keep working.
												</p>
											)}
											<FormMessage />
										</FormItem>
									);
								}}
							/>
						</section>

						{look && (
							<section className={`${PANEL} flex flex-col gap-4 p-5 lg:p-7`}>
								<h2 className={HEADING}>Card look</h2>
								<p className='text-sm text-[#9A9A9A]'>How your card looks to people who tap or scan it.</p>
								{look}
							</section>
						)}

						{danger}

						<div className='flex flex-wrap gap-2.5'>
							<Button
								type='submit'
								className='min-h-11 cursor-pointer rounded-full bg-cp-primary px-6 text-sm font-semibold text-cp-on-primary hover:bg-cp-primary-hover'
								disabled={!isValid || isSubmitting}
							>
								{isSubmitting ?
									mode === 'update' ? 'Saving' : 'Making your card'
								: mode === 'update' ? 'Save card' : 'Make card'}
							</Button>
							<button type='button' onClick={() => router.back()} className={GHOST}>
								Cancel
							</button>
						</div>
					</form>
				</Form>

				<CardPreview
					name={name ?? ''}
					position={roleLine({ position, company })}
					bio={bio ?? ''}
					photo={photoUrl}
					cover={coverUrl}
					style={style}
				/>
			</div>
		</div>
	);
}
