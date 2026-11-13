'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Briefcase } from 'lucide-react';
import { cpApi } from '@/lib/cp-api';
import { URLS } from '@/lib/const';
import { useCpWorkspaceStore } from '@/stores/cp-workspace.store';
import type { CpMyWorkspaceMembership } from '@/lib/types/cp';

/**
 * Business workspaces this account has joined. Renders nothing when there are
 * none. Uses the existing `my-workspaces` endpoint (the same one the workspace
 * layout resolves its context from).
 */
export default function MyWorkspacesCard() {
	const router = useRouter();
	const [memberships, setMemberships] = useState<CpMyWorkspaceMembership[]>([]);

	useEffect(() => {
		let cancelled = false;
		cpApi
			.get<CpMyWorkspaceMembership[]>(URLS.workspaces.my_workspaces)
			.then((res) => {
				if (cancelled || !Array.isArray(res.data)) return;
				setMemberships(
					res.data.filter(
						(m) => m.status === 'ACTIVE' && m.workspace?.status === 'ACTIVE',
					),
				);
			})
			.catch((err) => {
				console.warn('[my-workspaces] could not load', err);
			});
		return () => {
			cancelled = true;
		};
	}, []);

	function open(m: CpMyWorkspaceMembership) {
		useCpWorkspaceStore.setState({
			workspaceId: m.workspace.id,
			workspaceSlug: m.workspace.slug,
			workspaceName: m.workspace.name,
			role: m.role,
			memberId: m.memberId,
		});
		router.push(`/cp/${m.workspace.slug}/dashboard`);
	}

	if (memberships.length === 0) return null;

	return (
		<div className='bg-neutral-900 rounded-2xl p-5 space-y-3 border border-white/5'>
			<div className='flex items-center gap-2'>
				<Briefcase size={18} className='text-[var(--cp-primary,#22C55E)]' />
				<h2 className='text-sm font-bold text-white'>Your workspaces</h2>
			</div>
			<ul className='space-y-2'>
				{memberships.map((m) => (
					<li key={m.workspace.id}>
						<button
							onClick={() => open(m)}
							className='w-full flex items-center justify-between rounded-xl bg-neutral-800/60 border border-white/5 px-4 py-3 text-left hover:bg-neutral-800 transition-colors'
						>
							<span className='text-sm font-semibold text-white'>
								{m.workspace.name}
							</span>
							<ArrowRight size={16} className='text-neutral-400' />
						</button>
					</li>
				))}
			</ul>
		</div>
	);
}
