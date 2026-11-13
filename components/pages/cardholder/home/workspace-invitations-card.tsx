'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Building2 } from 'lucide-react';
import { cpApi } from '@/lib/cp-api';
import { URLS } from '@/lib/const';
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store';
import type { CpAcceptedInvite, CpMyInvite } from '@/lib/types/cp';

const ROLE_LABEL: Record<string, string> = {
	STAFF: 'team member',
	WORKSPACE_ADMIN: 'admin',
	CLIENT: 'client',
};

/**
 * Pending LYNCON Plus workspace invitations addressed to the signed-in account
 * (matched by email on the API). Renders nothing when there are none, so the
 * dashboard is unchanged for everyone else.
 */
export default function WorkspaceInvitationsCard() {
	const router = useRouter();
	const [invites, setInvites] = useState<CpMyInvite[]>([]);
	const [busyId, setBusyId] = useState<string | null>(null);

	useEffect(() => {
		let cancelled = false;
		cpApi
			.get<CpMyInvite[]>(URLS.my_invites.all)
			.then((res) => {
				if (!cancelled) setInvites(Array.isArray(res.data) ? res.data : []);
			})
			.catch((err) => {
				// A side widget: never block the dashboard if this service is unavailable.
				console.warn('[workspace-invitations] could not load', err);
			});
		return () => {
			cancelled = true;
		};
	}, []);

	async function accept(invite: CpMyInvite) {
		setBusyId(invite.id);
		try {
			const res = await cpApi.post<CpAcceptedInvite>(
				URLS.my_invites.accept.replace('{inviteId}', invite.id),
			);
			toast.success(`You joined ${res.data.workspaceName}`);
			// Seed the workspace context so the first requests carry the right header;
			// the workspace layout then resolves the rest from the API.
			useCpWorkspaceStore.setState({
				workspaceId: res.data.workspaceId,
				workspaceSlug: res.data.workspaceSlug,
				workspaceName: res.data.workspaceName,
				role: res.data.role,
			});
			router.push(`/cp/${res.data.workspaceSlug}/dashboard`);
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not accept the invitation');
			setBusyId(null);
		}
	}

	async function decline(invite: CpMyInvite) {
		setBusyId(invite.id);
		try {
			await cpApi.post(URLS.my_invites.decline.replace('{inviteId}', invite.id));
			setInvites((list) => list.filter((i) => i.id !== invite.id));
			toast.success('Invitation declined');
		} catch (err) {
			toast.error(err instanceof Error ? err.message : 'Could not decline the invitation');
		} finally {
			setBusyId(null);
		}
	}

	if (invites.length === 0) return null;

	return (
		<div className='bg-neutral-900 rounded-2xl p-5 space-y-4 border border-emerald-500/30'>
			<div className='flex items-center gap-2'>
				<Building2 size={18} className='text-emerald-400' />
				<h2 className='text-sm font-bold text-white'>
					Workspace invitation{invites.length > 1 ? 's' : ''}
				</h2>
			</div>
			<ul className='space-y-3'>
				{invites.map((invite) => (
					<li
						key={invite.id}
						className='rounded-xl bg-neutral-800/60 border border-white/5 p-4 space-y-3'
					>
						<div>
							<p className='text-sm font-semibold text-white'>
								{invite.workspace.name}
							</p>
							<p className='text-xs text-neutral-400 mt-0.5'>
								{invite.inviterName} invited you as a{' '}
								{ROLE_LABEL[invite.role] ?? 'member'} · expires{' '}
								{new Date(invite.expiresAt).toLocaleDateString()}
							</p>
						</div>
						<div className='flex gap-2'>
							<button
								onClick={() => accept(invite)}
								disabled={busyId === invite.id}
								className='px-4 py-2 rounded-lg bg-emerald-500 text-black text-xs font-bold hover:bg-emerald-400 disabled:opacity-50'
							>
								{busyId === invite.id ? 'Working...' : 'Accept'}
							</button>
							<button
								onClick={() => decline(invite)}
								disabled={busyId === invite.id}
								className='px-4 py-2 rounded-lg text-neutral-300 text-xs font-semibold hover:bg-white/5 disabled:opacity-50'
							>
								Decline
							</button>
						</div>
					</li>
				))}
			</ul>
		</div>
	);
}
