'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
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
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { GHOST, PANEL } from '@/components/cardholder/page-title';
import { disconnectApp } from '@/actions/ai-assistants';
import type { AiConnection } from '@/lib/services/ai-assistants';
import { lastUsed, shortDay } from '@/lib/ai/when';
import { cn } from '@/lib/utils';
import { ConnectSteps } from './connect-guide';
import { AppTile } from './parts';

const ENDS_SOON_MS = 14 * 86_400_000;

/** Most recently used first, so two connections of the same app can be told apart. */
export function ConnectedApps({ connections, url, now }: { connections: AiConnection[]; url: string; now: number }) {
	const sorted = [...connections].sort((a, b) => Date.parse(b.lastUsedAt) - Date.parse(a.lastUsedAt));
	return (
		<section className={cn(PANEL, 'p-5')}>
			<h2 className='mb-3 text-lg font-bold tracking-[-0.02em]'>Connected apps</h2>
			<ul className='divide-y divide-white/7 border-t border-white/7'>
				{sorted.map((connection, at) => (
					<Row
						key={connection.id}
						connection={connection}
						now={now}
						older={sorted.findIndex((c) => c.app === connection.app) < at}
					/>
				))}
			</ul>
			<Dialog>
				<DialogTrigger className={cn(GHOST, 'mt-1.5 w-full')}>
					<Plus className='size-4' />
					Connect another app
				</DialogTrigger>
				<DialogContent className='font-[family-name:var(--inter-tight)] max-h-[90dvh] overflow-y-auto rounded-3xl border-white/12 bg-[#151515] p-5 text-[#F5F3EE] sm:max-w-[560px] sm:p-8'>
					<div className='flex flex-col gap-1.5 pr-8'>
						<DialogTitle className='text-2xl font-bold tracking-[-0.03em]'>Connect another app</DialogTitle>
						<DialogDescription className='text-[15px] text-[#B8B5AE]'>You only do this once for each app.</DialogDescription>
					</div>
					<ConnectSteps url={url} />
				</DialogContent>
			</Dialog>
		</section>
	);
}

function Row({ connection, older, now }: { connection: AiConnection; older: boolean; now: number }) {
	const [pending, start] = useTransition();
	const used = lastUsed(connection.lastUsedAt, now);
	const name = older ? `${connection.app} (older)` : connection.app;
	const endsSoon = Date.parse(connection.endsAt) - now < ENDS_SOON_MS;

	function disconnect() {
		start(async () => {
			const result = await disconnectApp(connection.id);
			if (result.success) toast.success(`${connection.app} disconnected`);
			else toast.error(result.error);
		});
	}

	return (
		<li className='flex items-center gap-3 py-3.5'>
			<AppTile app={connection.app} />
			<div className='min-w-0 flex-1'>
				<p className='truncate text-[15px] font-semibold'>{name}</p>
				<p className='flex items-center gap-1.5 text-[13px] text-[#9A9A9A]'>
					<span
						aria-hidden='true'
						className={cn('size-1.5 shrink-0 rounded-full', used.recent ? 'bg-cp-primary' : 'bg-[#6B6B6B]')}
					/>
					{used.text}
				</p>
				{endsSoon && <p className='text-[13px] text-amber-300'>Connect it again by {shortDay(connection.endsAt)}</p>}
			</div>
			<AlertDialog>
				<AlertDialogTrigger
					disabled={pending}
					aria-label={`Disconnect ${name}`}
					className='min-h-11 shrink-0 px-1 text-sm font-medium text-[#B8B5AE] hover:text-white disabled:opacity-50'
				>
					{pending ? 'Disconnecting…' : 'Disconnect'}
				</AlertDialogTrigger>
				<AlertDialogContent className='rounded-3xl border-white/12 bg-[#151515] font-[family-name:var(--inter-tight)] text-[#F5F3EE] max-sm:max-w-[calc(100%-2rem)]'>
					<AlertDialogHeader>
						<AlertDialogTitle>Disconnect {name}?</AlertDialogTitle>
						<AlertDialogDescription className='text-[#B8B5AE]'>
							It stops working with your LYNCON cards within half a minute. You can connect it again any time.
						</AlertDialogDescription>
					</AlertDialogHeader>
					<AlertDialogFooter>
						<AlertDialogCancel className='min-h-11 rounded-full border-white/28 bg-transparent px-5 hover:bg-white/5 hover:text-white'>Keep it</AlertDialogCancel>
						<AlertDialogAction onClick={disconnect} className='min-h-11 rounded-full bg-[#F5F3EE] px-5 font-semibold text-[#0B0B0B] hover:bg-white'>Disconnect</AlertDialogAction>
					</AlertDialogFooter>
				</AlertDialogContent>
			</AlertDialog>
		</li>
	);
}
