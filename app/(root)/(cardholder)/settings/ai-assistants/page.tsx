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
import PageTitle, { PANEL, Screen } from '@/components/cardholder/page-title';
import { ActivityList } from '@/components/cardholder/ai/activity-list';
import { AssistantsSwitch } from '@/components/cardholder/ai/assistants-switch';
import { Approvals } from '@/components/cardholder/ai/approvals';
import { ConnectedApps } from '@/components/cardholder/ai/connected-apps';
import { ConnectGuide, FillCardGuide } from '@/components/cardholder/ai/connect-guide';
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
		<Screen narrow>
				<PageTitle eyebrow='Privacy and apps' title='AI assistants' text='Let Claude or ChatGPT help with your cards, and see what they did.' />
				<header className={`${PANEL} flex items-start gap-3 p-5`}>
					<span className='flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cp-primary/15 text-cp-primary'>
						<Sparkles className='h-5 w-5' />
					</span>
					<p className='text-sm text-[#B8B5AE]'>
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
					<p className={`${PANEL} p-5 text-sm text-[#9A9A9A]`}>
						We couldn’t load your connected apps. Reload the page to try again.
					</p>
				)}

				<Section title={connections?.length ? 'Connect another app' : 'Connect Claude or ChatGPT'}>
					<ConnectGuide url={url} />
				</Section>

				<Section title='Fill in your card for you' id='fill-card'>
					<FillCardGuide />
				</Section>

				{activity && (
					<Section title='What your assistants did'>
						<ActivityList items={activity} cards={cards} />
					</Section>
				)}

				{settings && <AssistantsSwitch initial={settings.aiEnabled} />}
		</Screen>
	);
}

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
	return (
		<section id={id} className='flex scroll-mt-24 flex-col gap-3'>
			<h2 className='font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>{title}</h2>
			{children}
		</section>
	);
}
