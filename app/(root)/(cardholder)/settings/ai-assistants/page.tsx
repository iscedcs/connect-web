import { notFound, redirect } from 'next/navigation';
import { getAuthInfo } from '@/actions/auth';
import { generateMetadata } from '@/lib/metadata';
import { aiConnectorUrl } from '@/lib/ai/config';
import {
	getAiActivity,
	getAiConnections,
	getAiSettings,
	getCardNames,
	getWaitingApprovals,
} from '@/lib/services/ai-assistants';
import SubpageHeader from '@/components/shared/subpage-header';
import { ActivityList } from '@/components/cardholder/ai/activity-list';
import { AssistantsSwitch } from '@/components/cardholder/ai/assistants-switch';
import { Approvals } from '@/components/cardholder/ai/approvals';
import { ConnectedApps } from '@/components/cardholder/ai/connected-apps';
import { ConnectGuide } from '@/components/cardholder/ai/connect-guide';
import { Sparkles } from 'lucide-react';

export const metadata = generateMetadata({
	title: 'AI assistants',
	description: 'Let Claude or ChatGPT help with your LYNCON cards, and see what they did.',
	keywords: ['ai', 'assistants', 'claude', 'chatgpt'],
});

export default async function AiAssistantsPage() {
	const url = aiConnectorUrl();
	if (!url) notFound();
	const authInfo = await getAuthInfo();
	if ('error' in authInfo || authInfo.isExpired) redirect('/');

	// One part that can't load must not take the whole page down.
	const [approvals, settings, activity, connections, cards] = await Promise.all([
		getWaitingApprovals().catch(() => []),
		getAiSettings().catch(() => null),
		getAiActivity().catch(() => null),
		getAiConnections().catch(() => null),
		getCardNames().catch(() => ({}) as Record<string, string>),
	]);
	const apps = Object.fromEntries((connections ?? []).map((c) => [c.id, c.app]));

	return (
		<main className='min-h-screen bg-black text-white'>
			<SubpageHeader title='AI assistants' backHref='/settings' />
			<div className='mx-auto max-w-md space-y-8 p-4 pb-24'>
				<header className='flex items-start gap-3 rounded-2xl border border-white/5 bg-white/3 p-4'>
					<span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-black'>
						<Sparkles className='h-5 w-5' />
					</span>
					<p className='text-sm text-white/70'>
						Ask Claude or ChatGPT to update your cards: change your details, add or reorder links, show or hide
						things. Deleting and anything you can’t undo always waits for your yes here.
					</p>
				</header>

				<Approvals initial={approvals} cards={cards} apps={apps} />

				{connections && connections.length > 0 && (
					<Section title='Connected apps'>
						<ConnectedApps connections={connections} />
					</Section>
				)}
				{connections === null && (
					<p className='rounded-xl border border-white/5 p-4 text-sm text-white/50'>
						We couldn’t load your connected apps. Reload the page to try again.
					</p>
				)}

				<Section title={connections?.length ? 'Connect another app' : 'Connect Claude or ChatGPT'}>
					<ConnectGuide url={url} />
				</Section>

				{activity && (
					<Section title='What your assistants did'>
						<ActivityList items={activity} cards={cards} />
					</Section>
				)}

				{settings && <AssistantsSwitch initial={settings.aiEnabled} />}
			</div>
		</main>
	);
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
	return (
		<section className='space-y-3'>
			<h2 className='text-base font-semibold'>{title}</h2>
			{children}
		</section>
	);
}
