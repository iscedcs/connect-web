'use client';

import { useTransition } from 'react';
import { toast } from 'sonner';
import { Bot } from 'lucide-react';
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
import { disconnectApp } from '@/actions/ai-assistants';
import type { AiConnection } from '@/lib/services/ai-assistants';

/** The words the person saw when they allowed it. "See your cards" is always on. */
const PERMISSIONS: Record<string, string> = {
	'lyncon.read': 'See your cards',
	'lyncon.content': 'Change your cards',
	'lyncon.contacts': 'See who left their details',
};

const day = (iso: string) =>
	new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Africa/Lagos' });

export function ConnectedApps({ connections }: { connections: AiConnection[] }) {
	return (
		<ul className='space-y-3'>
			{connections.map((connection) => (
				<Row key={connection.id} connection={connection} />
			))}
		</ul>
	);
}

function Row({ connection }: { connection: AiConnection }) {
	const [pending, start] = useTransition();

	function disconnect() {
		start(async () => {
			const result = await disconnectApp(connection.id);
			if (result.success) toast.success(`${connection.app} disconnected`);
			else toast.error(result.error);
		});
	}

	return (
		<li className='space-y-3 rounded-[20px] border border-white/10 bg-[#131313] p-4'>
			<div className='flex items-start gap-3'>
				<span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/6'>
					<Bot className='h-5 w-5 text-[#B8B5AE]' />
				</span>
				<div className='min-w-0 flex-1'>
					<p className='truncate font-medium'>{connection.app}</p>
					<p className='text-xs text-[#9A9A9A]'>
						Connected {day(connection.connectedAt)} · last used {day(connection.lastUsedAt)} · ends{' '}
						{day(connection.endsAt)}
					</p>
				</div>
				<AlertDialog>
					<AlertDialogTrigger asChild>
						<button
							disabled={pending}
							className='rounded-lg border border-white/15 px-3 py-1.5 text-xs font-medium hover:bg-white/5 disabled:opacity-50'
						>
							{pending ? 'Disconnecting…' : 'Disconnect'}
						</button>
					</AlertDialogTrigger>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>Disconnect {connection.app}?</AlertDialogTitle>
							<AlertDialogDescription>
								It stops working with your LYNCON cards within half a minute. You can connect it again any
								time.
							</AlertDialogDescription>
						</AlertDialogHeader>
						<AlertDialogFooter>
							<AlertDialogCancel>Keep it</AlertDialogCancel>
							<AlertDialogAction onClick={disconnect}>Disconnect</AlertDialogAction>
						</AlertDialogFooter>
					</AlertDialogContent>
				</AlertDialog>
			</div>
			<div className='flex flex-wrap gap-1.5'>
				{connection.scopes
					.filter((scope) => PERMISSIONS[scope])
					.map((scope) => (
						<span key={scope} className='rounded-full bg-white/6 px-2.5 py-1 text-xs text-[#B8B5AE]'>
							{PERMISSIONS[scope]}
						</span>
					))}
			</div>
		</li>
	);
}
