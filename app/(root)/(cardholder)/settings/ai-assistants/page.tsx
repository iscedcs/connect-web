import { notFound, redirect } from 'next/navigation';
import { getAuthInfo } from '@/actions/auth';
import { generateMetadata } from '@/lib/metadata';
import { aiConnectorUrl } from '@/lib/ai/config';
import {
	getAiActivity,
	getAiConnections,
	getAiSettings,
	getCards,
	getWaitingApprovals,
	type CardBrief,
} from '@/lib/services/ai-assistants';
import { groupActivity } from '@/lib/ai/describe-activity';
import PageTitle, { PANEL, Screen } from '@/components/cardholder/page-title';
import { ActivityList } from '@/components/cardholder/ai/activity-list';
import { AssistantsSwitch } from '@/components/cardholder/ai/assistants-switch';
import { Approvals } from '@/components/cardholder/ai/approvals';
import { CanDo } from '@/components/cardholder/ai/can-do';
import { ConnectedApps } from '@/components/cardholder/ai/connected-apps';
import { FirstTime } from '@/components/cardholder/ai/connect-guide';
import { Ideas } from '@/components/cardholder/ai/ideas';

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
		getCards().catch(() => ({}) as Record<string, CardBrief>),
	]);
	const apps = Object.fromEntries((connections ?? []).map((c) => [c.id, c.app]));
	const scopes = new Set((connections ?? []).flatMap((c) => c.scopes));
	const now = Date.now();
	const changes = groupActivity(
		// An older row has no app name; a connected app still tells us.
		(activity ?? []).map((item) => ({ ...item, app: item.app ?? apps[item.connectionId ?? ''] ?? null })),
		(item) => item.card ?? (item.profileId ? cards[item.profileId]?.name : null) ?? null,
	);
	const firstTime = connections?.length === 0;
	const off = settings?.aiEnabled === false;
	const showChanges = !firstTime || changes.length > 0;

	return (
		<Screen>
			<PageTitle
				eyebrow='Account'
				title='AI assistants'
				text='Let Claude or ChatGPT look after your cards. You see everything they do.'
			/>

			<Approvals initial={approvals} cards={cards} apps={apps} serverNow={now} />

			{connections === null && (
				<p className={`${PANEL} p-5 text-[15px] text-[#B8B5AE]`}>
					We couldn’t load your connected apps. Reload the page to try again.
				</p>
			)}

			{off && !showChanges && <AssistantsSwitch initial={false} />}
			{off && showChanges && (
				<p className={`${PANEL} p-5 text-[15px] text-[#B8B5AE]`}>
					Assistants are off, so they can’t see or change your cards.{' '}
					<a href='#assistants-switch' className='font-semibold text-cp-primary hover:text-cp-primary-hover'>
						Go to the switch
					</a>
				</p>
			)}

			{firstTime && <FirstTime url={url} />}
			{!firstTime && connections && !off && approvals.length === 0 && <Ideas canSeeVisitors={scopes.has('lyncon.contacts')} />}

			{showChanges && (
				<div className='grid grid-cols-1 items-start gap-5 xl:gap-6 xl:grid-cols-[minmax(0,1fr)_372px]'>
					{activity ? (
						<ActivityList entries={changes} now={now} />
					) : (
						<p className={`${PANEL} p-5 text-[15px] text-[#B8B5AE]`}>
							We couldn’t load what your assistants changed. Reload the page to try again.
						</p>
					)}
					<div className='flex flex-col gap-5'>
						{!firstTime && connections && <ConnectedApps connections={connections} url={url} now={now} />}
						{settings && <AssistantsSwitch initial={settings.aiEnabled} />}
						{!firstTime && connections && <CanDo scopes={scopes} />}
					</div>
				</div>
			)}
		</Screen>
	);
}
