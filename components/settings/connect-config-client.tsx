'use client';

import { useState, useCallback } from 'react';
import { csrfFetch } from '@/lib/csrf-client';
import { URLS } from '@/lib/const';
import { toast } from 'sonner';
import {
	GripVertical,
	Eye,
	EyeOff,
	Palette,
	Save,
	Loader2,
	LayoutList,
} from 'lucide-react';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import type {
	ModuleConfig,
	ConnectConfig,
	ConnectConfigTheme,
} from '@/lib/services/connect-config';
import type { PlanLimits } from '@/lib/types/subscription';
import Link from 'next/link';
import { PANEL, PRIMARY } from '@/components/cardholder/page-title';

const MODULE_TYPES = [
	{
		type: 'socials',
		label: 'Social links',
		description: 'LinkedIn, Twitter, Instagram, etc.',
	},
	{
		type: 'links',
		label: 'Links',
		description: 'Website, portfolio, and other URLs',
	},
	{
		type: 'contact',
		label: 'Contact details',
		description: 'Phone numbers and contact details',
	},
	{
		type: 'videos',
		label: 'Videos',
		description: 'YouTube, Vimeo, and other embeds',
	},
	{
		type: 'meetings',
		label: 'Meeting links',
		description: 'Calendly, Zoom, Google Meet',
	},
	{
		type: 'appointments',
		label: 'Appointments',
		description: 'Booking and scheduling links',
	},
	{
		type: 'spotify',
		label: 'Spotify',
		description: 'Tracks, playlists, and albums',
	},
	{
		type: 'files',
		label: 'Files',
		description: 'PDFs, documents, and downloads',
	},
	{
		type: 'forms',
		label: 'Forms',
		description: 'Custom forms and surveys',
	},
	{
		type: 'wallets',
		label: 'Crypto wallets',
		description: 'Bitcoin, Ethereum, and other addresses',
	},
];

interface ConnectConfigClientProps {
	profileId: string;
	accessToken: string;
	initialConfig: ConnectConfig | null;
	limits: PlanLimits | null;
}

export default function ConnectConfigClient({
	profileId,
	accessToken,
	initialConfig,
	limits,
}: ConnectConfigClientProps) {
	const [saving, setSaving] = useState(false);
	const [modules, setModules] = useState<ModuleConfig[]>(() => {
		if (initialConfig?.modules?.length) return initialConfig.modules;
		// Default: all modules enabled in the standard order
		return MODULE_TYPES.map((m, i) => ({
			id: `mod_${m.type}`,
			type: m.type,
			enabled: true,
			order: i + 1,
			visibility: 'public' as const,
		}));
	});

	const [theme, setTheme] = useState<ConnectConfigTheme>(
		initialConfig?.theme || {
			mode: 'light',
			primary: '#0EA5E9',
			accent: '#F59E0B',
		},
	);

	const [draggedIdx, setDraggedIdx] = useState<number | null>(null);

	const sortedModules = [...modules].sort(
		(a, b) => (a.order || 0) - (b.order || 0),
	);

	const getModuleMeta = (type: string) =>
		MODULE_TYPES.find((m) => m.type === type) || {
			type,
			label: type,
			description: '',
		};

	const toggleModule = useCallback((moduleId: string) => {
		setModules((prev) =>
			prev.map((m) =>
				m.id === moduleId ? { ...m, enabled: !m.enabled } : m,
			),
		);
	}, []);

	const toggleVisibility = useCallback((moduleId: string) => {
		setModules((prev) =>
			prev.map((m) =>
				m.id === moduleId ?
					{
						...m,
						visibility:
							m.visibility === 'public' ? 'private' : 'public',
					}
				:	m,
			),
		);
	}, []);

	const moveModule = useCallback((fromIdx: number, toIdx: number) => {
		setModules((prev) => {
			const sorted = [...prev].sort(
				(a, b) => (a.order || 0) - (b.order || 0),
			);
			const [moved] = sorted.splice(fromIdx, 1);
			sorted.splice(toIdx, 0, moved);
			return sorted.map((m, i) => ({ ...m, order: i + 1 }));
		});
	}, []);

	const handleDragStart = (idx: number) => setDraggedIdx(idx);
	const handleDragOver = (e: React.DragEvent, idx: number) => {
		e.preventDefault();
		if (draggedIdx !== null && draggedIdx !== idx) {
			moveModule(draggedIdx, idx);
			setDraggedIdx(idx);
		}
	};
	const handleDragEnd = () => setDraggedIdx(null);

	const handleSave = async () => {
		setSaving(true);
		try {
			const base = process.env.NEXT_PUBLIC_CONNECT_API_URL || '';
			const url = `${base}${URLS.connect_config.update.replace('{profileId}', profileId)}`;
			const res = await csrfFetch(url, {
				method: 'PATCH',
				headers: {
					'Content-Type': 'application/json',
					Authorization: `Bearer ${accessToken}`,
				},
				body: JSON.stringify({ modules, theme }),
			});
			if (res.ok) {
				toast.success('Your card’s look is saved');
			} else {
				const err = await res.json().catch(() => null);
				toast.error(err?.message || 'We couldn’t save your changes. Try again.');
			}
		} catch {
			toast.error('Failed to save configuration');
		} finally {
			setSaving(false);
		}
	};

	const themeLevel = limits?.themeCustomization ?? 'none';
	const themeLocked = themeLevel === 'none';
	const presets: Array<{ name: string; theme: ConnectConfigTheme }> = [
		{ name: 'Sky', theme: { mode: 'dark', primary: '#0EA5E9', accent: '#38BDF8' } },
		{ name: 'Amber', theme: { mode: 'dark', primary: '#F59E0B', accent: '#FCD34D' } },
		{ name: 'Violet', theme: { mode: 'dark', primary: '#8B5CF6', accent: '#C4B5FD' } },
	];

	return (
		<div className='flex flex-col gap-6'>
			{/* Module Order & Visibility */}
			<section className={`${PANEL} p-5`}>
				<div className='mb-1.5 flex items-center gap-2'>
					<LayoutList className='h-5 w-5 text-cp-primary' />
					<h2 className='text-[17px] font-semibold'>Sections</h2>
				</div>
				<p className='mb-4 text-sm text-[#9A9A9A]'>
					Drag a section to move it. The switch shows or hides it on your card, and the eye keeps it to you only.
				</p>

				<div className='space-y-2'>
					{sortedModules.map((mod, idx) => {
						const meta = getModuleMeta(mod.type);
						return (
							<div
								key={mod.id}
								draggable
								onDragStart={() => handleDragStart(idx)}
								onDragOver={(e) => handleDragOver(e, idx)}
								onDragEnd={handleDragEnd}
								className={`flex items-center gap-3 rounded-xl border px-4 py-3 transition-all ${
									draggedIdx === idx ?
										'border-cp-primary bg-cp-primary/10'
									:	'border-white/10 bg-white/[0.02]'
								} ${!mod.enabled ? 'opacity-50' : ''}`}
							>
								<div className='cursor-grab active:cursor-grabbing text-white/40'>
									<GripVertical className='h-4 w-4' />
								</div>

								<div className='flex-1 min-w-0'>
									<p className='text-[15px] font-medium'>
										{meta.label}
									</p>
									<p className='truncate text-sm text-[#9A9A9A]'>
										{meta.description}
									</p>
								</div>

								<button
									type='button'
									onClick={() => toggleVisibility(mod.id)}
									className='p-1.5 rounded-lg hover:bg-white/10 transition'
									title={
										mod.visibility === 'public' ?
											'Everyone sees this. Click to keep it to you.'
										:	'Only you see this. Click to show everyone.'
									}
								>
									{mod.visibility === 'public' ?
										<Eye className='h-4 w-4 text-cp-primary' />
									:	<EyeOff className='h-4 w-4 text-white/40' />
									}
								</button>

								<Switch
									checked={mod.enabled !== false}
									onCheckedChange={() => toggleModule(mod.id)}
								/>
							</div>
						);
					})}
				</div>
			</section>

			{/* Theme */}
			<section className={`${PANEL} p-5`}>
				<div className='mb-4 flex items-center gap-2'>
					<Palette className='h-5 w-5 text-cp-primary' />
					<h2 className='text-[17px] font-semibold'>Colours</h2>
				</div>

				<div className='flex flex-col gap-4'>
					{themeLocked && (
						<div className='flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4'>
							<p className='text-sm text-[#C9C6BF]'>Colour themes come with Pro Lite and Pro Plus.</p>
							<Link href='/settings/subscription' className={PRIMARY}>See plans</Link>
						</div>
					)}

					{!themeLocked && (
						<div>
							<h3 className='mb-2 text-sm font-medium text-[#C9C6BF]'>Ready-made themes</h3>
							<div className='grid grid-cols-3 gap-2'>
								{presets.map(({ name, theme: presetTheme }) => {
									const active = theme.primary === presetTheme.primary;
									return (
										<button
											type='button'
											key={name}
											onClick={() => setTheme(presetTheme)}
											className={`flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-medium transition-all ${active ? 'border-cp-primary bg-cp-primary/10 text-white' : 'border-white/10 text-white/70 hover:bg-white/10'}`}
										>
											<span className='h-3 w-3 rounded-full' style={{ background: presetTheme.primary }} aria-hidden />
											{name}
										</button>
									);
								})}
							</div>
						</div>
					)}

					{themeLevel === 'full' && (
						<>
							<div className='flex items-center justify-between'>
								<Label className='text-sm'>Dark card</Label>
								<Switch
									checked={theme.mode === 'dark'}
									onCheckedChange={(checked) => setTheme((t) => ({ ...t, mode: checked ? 'dark' : 'light' }))
									}
								/>
							</div>
							<div className='flex items-center justify-between'>
								<Label className='text-sm'>Main colour</Label>
								<input
									title='Main colour'
									type='color'
									value={theme.primary}
									onChange={(e) => setTheme((t) => ({ ...t, primary: e.target.value }))}
									className='h-9 w-9 cursor-pointer rounded-lg border border-white/20 bg-transparent'
								/>
							</div>
							<div className='flex items-center justify-between'>
								<Label className='text-sm'>Second colour</Label>
								<input
									title='Second colour'
									type='color'
									value={theme.accent}
									onChange={(e) => setTheme((t) => ({ ...t, accent: e.target.value }))}
									className='h-8 w-8 rounded-lg border border-white/20 cursor-pointer bg-transparent'
								/>
							</div>
						</>
					)}
				</div>
			</section>

			{/* Save */}
			<button
				type='button'
				onClick={handleSave}
				disabled={saving}
				className={`${PRIMARY} w-full`}
			>
				{saving ?
					<Loader2 className='h-4 w-4 animate-spin' />
				:	<Save className='h-4 w-4' />}
				Save changes
			</button>
		</div>
	);
}
