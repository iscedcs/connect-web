// components/pages/devices/devices-list.tsx
'use client';

import PageTitle, { GHOST, PANEL, PRIMARY } from '@/components/cardholder/page-title';
import { STORE_URL } from '@/components/shared/layout/nav-config';
import { useState } from 'react';
import { DEVICE_TYPE } from '@/lib/const';
import { getDeviceName, normalizeDeviceType } from '@/lib/utils';
import { RefreshIcon, DisconnectIcon } from '@/lib/icons';
import { Button } from '@/components/ui/button';
import {
	CreditCard,
	Watch,
	Tag,
	Cog,
	Pencil,
	Plus,
	Link2,
	Unlink,
	ChevronDown,
	User,
} from 'lucide-react';
import { DevicesListSkeleton } from '@/components/shared/skeleton/deviceList';
import { toast } from 'sonner';
import { removeDevice } from '@/lib/services/device';
import UpdateDeviceModal from '@/components/shared/models/updateDeviceModel';
import Link from 'next/link';
import {
	linkDeviceToProfile,
	unlinkDeviceFromProfile,
	type DeviceBinding,
} from '@/lib/services/device-profile';
import Image from 'next/image';

type Device = DeviceInterface;

interface ProfileInfo {
	id: string;
	name: string;
	slug: string | null;
	profilePhoto: string | null;
}

export default function DevicesList({
	devices: initialDevices,
	userId,
	accessToken,
	profiles: initialProfiles,
	bindings: initialBindings,
}: {
	devices: Device[];
	userId: string;
	accessToken: string;
	profiles: ProfileInfo[];
	bindings: DeviceBinding[];
}) {
	const [devices, setDevices] = useState<Device[]>(initialDevices);
	const [selected, setSelected] = useState<string | null>(null);
	const [activeModal, setActiveModal] = useState<Device | null>(null);
	const [profiles] = useState<ProfileInfo[]>(initialProfiles);
	const [bindings, setBindings] = useState<DeviceBinding[]>(initialBindings);
	const [linkingDevice, setLinkingDevice] = useState<string | null>(null);
	const [actionInProgress, setActionInProgress] = useState<string | null>(
		null,
	);

	const [loading, setLoading] = useState(false);

	/** Get the profile a device is currently linked to */
	const getBoundProfile = (deviceId: string): DeviceBinding | undefined =>
		bindings.find((b) => b.deviceId === deviceId);

	const handleRemoveDevice = async (device: Device) => {
		const confirmed = window.confirm(
			`Remove "${device.label || device.productId}" from your account? You can re-add it later.`,
		);
		if (!confirmed) return;

		setActionInProgress(device.id);
		try {
			const res = await removeDevice(device.id, accessToken);
			if (res.ok) {
				toast.success('Device removed from your account');
				setDevices((prev) => prev.filter((d) => d.id !== device.id));
				setBindings((prev) =>
					prev.filter((b) => b.deviceId !== device.id),
				);
				setSelected(null);
			} else {
				toast.error(res.data?.message || 'Failed to remove device');
			}
		} catch {
			toast.error('Failed to remove device');
		}
		setActionInProgress(null);
	};

	const handleRefresh = async () => {
		setLoading(true);
		try {
			const res = await fetch(`/api/device?userId=${userId}`, {
				headers: { Authorization: `Bearer ${accessToken}` },
			});
			const json = await res.json();
			setDevices(json?.data ?? []);

			// Also refresh bindings
			const bindingsRes = await fetch('/api/connect/device-bindings', {
				headers: { Authorization: `Bearer ${accessToken}` },
			});
			if (bindingsRes.ok) {
				const bindingsJson = await bindingsRes.json();
				setBindings(bindingsJson?.data?.bindings ?? []);
			}
		} catch {
			toast.error('Failed to refresh devices');
		}
		setLoading(false);
	};

	const handleLink = async (deviceId: string, profileId: string) => {
		setActionInProgress(deviceId);
		const result = await linkDeviceToProfile(profileId, deviceId);
		if (result.success) {
			toast.success(result.message || 'Device linked to profile');
			// Optimistic update
			setBindings((prev) => {
				const filtered = prev.filter((b) => b.deviceId !== deviceId);
				const profile = profiles.find((p) => p.id === profileId);
				return [
					...filtered,
					{
						id: `temp-${Date.now()}`,
						deviceId,
						profileId,
						linkedAt: new Date().toISOString(),
						profile: profile ?? undefined,
					},
				];
			});
		} else {
			toast.error(result.message || 'Failed to link device');
		}
		setLinkingDevice(null);
		setActionInProgress(null);
	};

	const handleUnlink = async (deviceId: string) => {
		const binding = getBoundProfile(deviceId);
		if (!binding) return;

		setActionInProgress(deviceId);
		const result = await unlinkDeviceFromProfile(
			binding.profileId,
			deviceId,
		);
		if (result.success) {
			toast.success(result.message || 'Device unlinked');
			setBindings((prev) => prev.filter((b) => b.deviceId !== deviceId));
		} else {
			toast.error(result.message || 'Failed to unlink device');
		}
		setActionInProgress(null);
	};

	const getDeviceIcon = (type: string, productId: string) => {
		const normalizedType = normalizeDeviceType(type, productId);
		if (normalizedType === DEVICE_TYPE.CARD)
			return <CreditCard className='h-5 w-5' />;
		if (normalizedType === DEVICE_TYPE.WRISTBAND)
			return <Watch className='h-5 w-5' />;
		if (normalizedType === DEVICE_TYPE.STICKER)
			return <Tag className='h-5 w-5' />;
		return <Cog className='h-5 w-5' />;
	};

	return (
		<>
			{activeModal && (
				<UpdateDeviceModal
					open={!!activeModal}
					onClose={() => setActiveModal(null)}
					device={activeModal}
					accessToken={accessToken}
					onUpdated={handleRefresh}
				/>
			)}

			<PageTitle
				eyebrow='Devices'
				title='Your devices'
				text='Choose which card each NFC card, sticker or wristband opens. Disconnect a lost one so it stops opening your page.'
				actions={
					<>
						<Link href='/connect' className={PRIMARY}>
							<Plus className='h-4 w-4' />
							Pair a device
						</Link>
						<a href={STORE_URL} className={GHOST}>
							Buy a device
						</a>
						<button onClick={handleRefresh} className={GHOST} aria-label='Refresh'>
							<RefreshIcon className='h-4 w-4' />
							Refresh
						</button>
					</>
				}
			/>

			{loading ?
				<DevicesListSkeleton />
			: devices.length === 0 ?
				<div className={`${PANEL} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
					<p className='text-base font-medium'>No devices yet</p>
					<p className='max-w-[400px] text-sm text-[#9A9A9A]'>
						Pair an NFC card, sticker or wristband so a tap opens your card.
					</p>
					<Link href='/connect' className={PRIMARY}>
						Pair a device
					</Link>
				</div>
			:	<div className='space-y-4'>
					{devices.map((device) => {
						const isExpanded = selected === device.id;
						const binding = getBoundProfile(device.productId);
						const isLinking = linkingDevice === device.productId;
						const isBusy = actionInProgress === device.productId;

						return (
							<div
								key={device.id}
								className='overflow-hidden rounded-[20px] border border-white/10 bg-[#131313]'
							>
								{/* Device header */}
								<button
									onClick={() =>
										setSelected(
											isExpanded ? null : device.id,
										)
									}
									className='flex w-full items-center justify-between p-5 text-left'
								>
									<div className='flex items-center gap-3'>
										<div className='w-9 h-9 rounded-full bg-white/8 flex items-center justify-center'>
											{getDeviceIcon(
												device.type,
												device.productId,
											)}
										</div>
										<div>
											<h2 className='text-sm font-medium'>
												{device.label || 'Unlabelled'}
											</h2>
											<p className='text-[10px] text-[#9A9A9A]'>
												{getDeviceName(
													device.type,
													device.productId,
												)}{' '}
												· •••
												{device.productId?.slice(-5)}
											</p>
											<p className='text-xs text-[#9A9A9A] mt-0.5'>
												Added{' '}
												{(
													device.assignedAt ||
													device.createdAt
												) ?
													new Date(
														device.assignedAt ||
															device.createdAt!,
													).toLocaleDateString(
														'en-GB',
														{
															day: 'numeric',
															month: 'short',
															year: 'numeric',
														},
													)
												:	'—'}
											</p>
										</div>
									</div>

									<div className='flex items-center gap-2'>
										{/* Binding badge */}
										{binding?.profile ?
											<span className='inline-flex items-center gap-1.5 rounded-full bg-cp-success/15 text-cp-success px-2.5 py-0.5 text-xs'>
												<Link2 className='w-3 h-3' />
												{binding.profile.name}
											</span>
										:	<span className='inline-flex items-center gap-1 rounded-full bg-amber-300/15 text-amber-300 px-2.5 py-0.5 text-xs'>
												<Unlink className='w-3 h-3' />
												Unlinked
											</span>
										}
										<ChevronDown
											className={`w-4 h-4 text-white/40 transition-transform ${isExpanded ? 'rotate-180' : ''}`}
										/>
									</div>
								</button>

								{/* Expanded content */}
								{isExpanded && (
									<div className='border-t border-white/8 px-5 pb-5'>
										{/* Profile Binding Section */}
										<div className='mt-4'>
											<h3 className='mb-3 font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>
												Profile Binding
											</h3>

											{binding?.profile ?
												<div className='flex items-center justify-between bg-white/[0.04] rounded-xl p-3'>
													<div className='flex items-center gap-3'>
														{(
															binding.profile
																.profilePhoto
														) ?
															<Image
																src={
																	binding
																		.profile
																		.profilePhoto
																}
																alt={
																	binding
																		.profile
																		.name
																}
																width={36}
																height={36}
																className='rounded-full object-cover'
															/>
														:	<div className='w-9 h-9 rounded-full bg-white/10 flex items-center justify-center'>
																<User className='w-4 h-4 text-[#9A9A9A]' />
															</div>
														}
														<div>
															<p className='text-sm font-medium'>
																{
																	binding
																		.profile
																		.name
																}
															</p>
															{binding.profile
																.slug && (
																<p className='text-xs text-[#9A9A9A]'>
																	/
																	{
																		binding
																			.profile
																			.slug
																	}
																</p>
															)}
														</div>
													</div>
													<Button
														size='sm'
														variant='ghost'
														className='text-red-400 hover:text-red-300 hover:bg-red-500/10'
														disabled={isBusy}
														onClick={() =>
															handleUnlink(
																device.productId,
															)
														}
													>
														<Unlink className='w-3.5 h-3.5 mr-1' />
														Unlink
													</Button>
												</div>
											: isLinking ?
												<div className='space-y-2'>
													<p className='text-xs text-[#9A9A9A] mb-2'>
														Select a profile to link
														this device to:
													</p>
													{profiles.length === 0 ?
														<p className='text-sm text-white/40 py-2'>
															No profiles found.{' '}
															<Link
																href='/settings/account/create'
																className='text-cp-primary hover:underline'
															>
																Create one
															</Link>
														</p>
													:	profiles.map((profile) => (
															<button
																key={profile.id}
																disabled={
																	isBusy
																}
																onClick={() =>
																	handleLink(
																		device.productId,
																		profile.id,
																	)
																}
																className='flex items-center gap-3 w-full rounded-xl bg-white/[0.04] hover:bg-white/[0.08] p-3 transition text-left disabled:opacity-50'
															>
																{(
																	profile.profilePhoto
																) ?
																	<Image
																		src={
																			profile.profilePhoto
																		}
																		alt={
																			profile.name
																		}
																		width={
																			32
																		}
																		height={
																			32
																		}
																		className='rounded-full object-cover'
																	/>
																:	<div className='w-8 h-8 rounded-full bg-white/10 flex items-center justify-center'>
																		<User className='w-3.5 h-3.5 text-[#9A9A9A]' />
																	</div>
																}
																<div>
																	<p className='text-sm font-medium'>
																		{
																			profile.name
																		}
																	</p>
																	{profile.slug && (
																		<p className='text-xs text-[#9A9A9A]'>
																			/
																			{
																				profile.slug
																			}
																		</p>
																	)}
																</div>
															</button>
														))
													}
													<Button
														size='sm'
														variant='ghost'
														className='text-[#9A9A9A] mt-1'
														onClick={() =>
															setLinkingDevice(
																null,
															)
														}
													>
														Cancel
													</Button>
												</div>
											:	<button
													disabled={isBusy}
													onClick={() =>
														setLinkingDevice(
															device.productId,
														)
													}
													className='flex items-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/[0.02] hover:bg-white/[0.05] p-3 w-full text-left transition disabled:opacity-50'
												>
													<Link2 className='w-4 h-4 text-white/40' />
													<span className='text-sm text-[#9A9A9A]'>
														Link to a profile
													</span>
												</button>
											}
										</div>

										{/* Actions */}
										<div className='grid grid-cols-3 gap-3 text-center mt-5'>
											<button
												disabled={!!actionInProgress}
												onClick={() =>
													handleRemoveDevice(device)
												}
												className='flex flex-col items-center gap-2 disabled:opacity-50'
											>
												<span className='w-12 h-12 rounded-full bg-white/8 flex items-center justify-center'>
													<DisconnectIcon className='w-5 h-5' />
												</span>
												<span className='text-xs'>
													Disconnect
												</span>
											</button>
											<button
												onClick={handleRefresh}
												className='flex flex-col items-center gap-2'
											>
												<span className='w-12 h-12 rounded-full bg-white/8 flex items-center justify-center'>
													<RefreshIcon className='w-5 h-5' />
												</span>
												<span className='text-xs'>
													Refresh
												</span>
											</button>
											<button
												onClick={() =>
													setActiveModal(device)
												}
												className='flex flex-col items-center gap-2'
											>
												<span className='w-12 h-12 rounded-full bg-white/8 flex items-center justify-center'>
													<Pencil className='w-5 h-5' />
												</span>
												<span className='text-xs'>
													Update
												</span>
											</button>
										</div>
									</div>
								)}
							</div>
						);
					})}
				</div>
			}
		</>
	);
}
