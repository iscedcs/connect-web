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
import { AttachmentIcon } from '@/lib/icons';
import { editProfileSchema, type EditProfileInput } from '@/schemas';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, LinkIcon, Check, X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';

type Props = {
	defaultValues?: Partial<EditProfileInput>;
	accessToken: string;
	mode: 'create' | 'update';
	onSubmit?: (data: EditProfileInput) => void | Promise<void>;
};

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
}: Props) {
	const router = useRouter();
	const form = useForm<EditProfileInput>({
		resolver: zodResolver(editProfileSchema),
		mode: 'onChange',
		defaultValues: {
			name: '',
			slug: '',
			position: '',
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

	return (
		<div className='flex flex-col gap-7'>
			<PageTitle
				eyebrow='My cards'
				title={mode === 'create' ? 'Make a card' : 'Edit card'}
				text={
					mode === 'create'
						? 'Add your name, role and photos. You can add links and more after.'
						: 'Change what people see on this card.'
				}
				actions={
					<button type='button' onClick={() => router.back()} className={GHOST}>
						<ArrowLeft className='h-4 w-4' />
						Back
					</button>
				}
			/>

			<Form {...form}>
				<form
					onSubmit={submit}
					className={`${PANEL} space-y-6 p-5 lg:p-7`}
				>
					<FormField
						control={form.control}
						name='name'
						render={({ field }) => (
							<FormItem>
								<FormControl>
									<div className='flex items-center gap-2 pb-3 border-b border-white/10'>
										<AttachmentIcon />
										<Input
											{...field}
											type='text'
											placeholder='Full name'
											className='w-full bg-transparent border-none outline-none shadow-none rounded-none text-base placeholder-white/60'
											aria-invalid={
												!!form.formState.errors.name
											}
										/>
									</div>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>
					{/* Profile Link (Slug) */}
					<FormField
						control={form.control}
						name='slug'
						render={({ field }) => {
							const slugValue = field.value ?? '';
							const hasSlug = slugValue.length >= 3;
							const slugError = form.formState.errors.slug;
							return (
								<FormItem>
									<p className='text-xs text-[#9A9A9A]'>
										Profile Link
									</p>
									<FormControl>
										<div className='flex items-center gap-2 pb-3 border-b border-white/10'>
											<LinkIcon className='h-4 w-4 text-white/40 shrink-0' />
											<span className='text-white/40 text-sm shrink-0'>
												{profileLinkBase}
											</span>
											<Input
												{...field}
												value={field.value ?? ''}
												onChange={(e) => {
													const v = e.target.value
														.toLowerCase()
														.replace(
															/[^a-z0-9-]/g,
															'',
														)
														.replace(/--+/g, '-');
													field.onChange(v);
												}}
												type='text'
												placeholder='your-name'
												className='w-full bg-transparent border-none outline-none shadow-none rounded-none text-base placeholder-white/60 px-0'
												aria-invalid={!!slugError}
											/>
											{hasSlug && !slugError && (
												<Check className='h-4 w-4 text-cp-success shrink-0' />
											)}
											{slugError && (
												<X className='h-4 w-4 text-red-400 shrink-0' />
											)}
										</div>
									</FormControl>
									{hasSlug && !slugError && (
										<p className='text-xs text-white/40 mt-1'>
											Your shareable link:
											{' '}
											{profileLinkBase}
											{slugValue}
										</p>
									)}
									<FormMessage />
								</FormItem>
							);
						}}
					/>

					<FormField
						control={form.control}
						name='position'
						render={({ field }) => (
							<FormItem>
								<p className='text-xs text-[#9A9A9A] '>
									Position
								</p>
								<FormControl>
									<div className='flex items-center gap-2 pb-3 border-b border-white/10'>
										<Input
											{...field}
											type='text'
											placeholder='Enter your position'
											className='w-full bg-transparent border-none outline-none shadow-none rounded-none text-base placeholder-white/60'
											aria-invalid={
												!!form.formState.errors.position
											}
										/>
									</div>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					{/* Bio */}
					<FormField
						control={form.control}
						name='bio'
						render={({ field }) => (
							<FormItem>
								<p className='text-xs text-[#9A9A9A] '>Bio</p>
								<FormControl>
									<div className='border-b border-white/10'>
										<Textarea
											{...field}
											value={field.value ?? ''}
											rows={2}
											maxLength={BIO_MAX}
											placeholder='A short description'
											className='w-full pl-0 bg-transparent border-none outline-none shadow-none rounded-none text-base placeholder-white/60'
											aria-invalid={
												!!form.formState.errors.bio
											}
										/>
									</div>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<FormField
						control={form.control}
						name='address'
						render={({ field }) => (
							<FormItem>
								<FormControl>
									<GoogleAddressField
										value={field.value ?? ''}
										onChange={(val) => field.onChange(val)}
										onSelectAddress={(structured) => {
											form.setValue(
												'structuredAddress',
												structured,
											);
										}}
									/>
								</FormControl>
								<FormMessage />
							</FormItem>
						)}
					/>

					<div>
						<p className='text-sm mb-2'>Add a profile photo</p>
						<Controller
							control={form.control}
							name='profileImage'
							render={({ field: { value, onChange } }) => (
								<ImagePicker
									value={value instanceof File ? value : null}
									initialUrl={
										typeof value === 'string' ? value : null
									}
									onChange={onChange}
									variant='profile'
								/>
							)}
						/>
					</div>

					<div>
						<p className='text-sm mb-2'>Add a cover photo</p>
						<Controller
							control={form.control}
							name='coverImage'
							render={({ field: { value, onChange } }) => (
								<ImagePicker
									value={value instanceof File ? value : null}
									initialUrl={
										typeof value === 'string' ? value : null
									}
									onChange={onChange}
									variant='cover'
									placeholder={
										<p className='text-sm text-white/80 leading-snug px-4'>
											Take a picture and leave it here
											<br />
											or click to select a photo.
										</p>
									}
								/>
							)}
						/>
					</div>

					<Button
						type='submit'
						className='min-h-11 w-full cursor-pointer rounded-full bg-cp-primary text-sm font-semibold text-cp-on-primary hover:bg-cp-primary-hover'
						disabled={!isValid || isSubmitting}
					>
						{isSubmitting ?
							mode === 'update' ?
								'Saving'
							:	'Making your card'
						: mode === 'update' ?
							'Save'
						:	'Make card'}
					</Button>
				</form>
			</Form>
		</div>
	);
}
