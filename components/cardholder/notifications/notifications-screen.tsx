'use client';

import { useEffect, useState, useCallback } from 'react';
import {
	fetchNotifications,
	fetchUnreadNotifications,
	fetchNotificationsByType,
	fetchNotificationStats,
	markNotificationRead,
	markAllNotificationsRead,
	deleteNotification,
	CATEGORY_TYPES,
	type Notification,
	type NotificationStats,
	type NotificationType,
	type NotificationCategory,
} from '@/lib/services/notification';
import { useNotificationSocket } from '@/hooks/useNotificationSocket';
import {
	Bell,
	CheckCheck,
	Trash2,
	Users,
	CreditCard,
	Wallet,
	Calendar,
	Star,
	MessageSquare,
	Banknote,
	ShieldCheck,
	ShieldOff,
	Megaphone,
	Handshake,
	UserPlus,
	Send,
	Receipt,
	AlertTriangle,
	Video,
	Bookmark,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import PageTitle, { GHOST, PANEL, Screen } from '@/components/cardholder/page-title';

export default function NotificationsScreen({
	accessToken,
}: {
	accessToken: string;
}) {
	const router = useRouter();
	const [notifications, setNotifications] = useState<Notification[]>([]);
	const [stats, setStats] = useState<NotificationStats | null>(null);
	const [tab, setTab] = useState<NotificationCategory>('all');
	const [page, setPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [loading, setLoading] = useState(true);

	// Real-time notifications via WebSocket
	const { unreadCount } = useNotificationSocket({
		accessToken,
		onNotification: useCallback(
			(notification: Notification) => {
				// Prepend new notification if on "all" or matching category tab
				if (tab === 'all' || tab === 'unread') {
					setNotifications((prev) => [notification, ...prev]);
				} else {
					const categoryTypes =
						CATEGORY_TYPES[tab as keyof typeof CATEGORY_TYPES];
					if (categoryTypes?.includes(notification.type)) {
						setNotifications((prev) => [notification, ...prev]);
					}
				}
				// Update stats
				setStats((prev) =>
					prev ?
						{
							...prev,
							totalNotifications: prev.totalNotifications + 1,
							unreadNotifications: prev.unreadNotifications + 1,
							todayNotifications: prev.todayNotifications + 1,
							thisWeekNotifications:
								prev.thisWeekNotifications + 1,
						}
					:	prev,
				);
			},
			[tab],
		),
	});

	const loadNotifications = useCallback(async () => {
		setLoading(true);
		try {
			let data;
			if (tab === 'all') {
				data = await fetchNotifications({ accessToken, page });
			} else if (tab === 'unread') {
				data = await fetchUnreadNotifications({ accessToken, page });
			} else {
				// Fetch by each type in the category and merge
				const categoryTypes =
					CATEGORY_TYPES[tab as keyof typeof CATEGORY_TYPES];
				if (categoryTypes && categoryTypes.length === 1) {
					data = await fetchNotificationsByType({
						accessToken,
						type: categoryTypes[0],
						page,
					});
				} else if (categoryTypes) {
					// Fetch all types in parallel for multi-type categories
					const results = await Promise.all(
						categoryTypes.map((type) =>
							fetchNotificationsByType({
								accessToken,
								type,
								page,
							}).catch(() => ({
								notifications: [],
								pagination: { page: 1, pages: 1 },
							})),
						),
					);
					const merged = results
						.flatMap((r) => r.notifications)
						.sort(
							(a, b) =>
								new Date(b.createdAt).getTime() -
								new Date(a.createdAt).getTime(),
						);
					data = {
						notifications: merged,
						pagination: {
							page,
							pages: Math.max(
								...results.map((r) => r.pagination.pages),
								1,
							),
						},
					};
				} else {
					data = await fetchNotifications({ accessToken, page });
				}
			}
			setNotifications(data.notifications);
			setTotalPages(data.pagination.pages);
		} catch {
			toast.error('We couldn’t load your notifications. Try again.');
		} finally {
			setLoading(false);
		}
	}, [accessToken, tab, page]);

	const loadStats = useCallback(async () => {
		try {
			const s = await fetchNotificationStats({ accessToken });
			setStats(s);
		} catch {
			/* stats are optional */
		}
	}, [accessToken]);

	useEffect(() => {
		loadNotifications();
	}, [loadNotifications]);

	useEffect(() => {
		loadStats();
	}, [loadStats]);

	async function handleRead(id: string) {
		try {
			await markNotificationRead({ accessToken, id });
			setNotifications((prev) =>
				prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
			);
			setStats((prev) =>
				prev ?
					{
						...prev,
						unreadNotifications: Math.max(
							0,
							prev.unreadNotifications - 1,
						),
					}
				:	prev,
			);
		} catch {
			toast.error('We couldn’t mark that as read.');
		}
	}

	async function handleReadAll() {
		try {
			await markAllNotificationsRead({ accessToken });
			setNotifications((prev) =>
				prev.map((n) => ({ ...n, isRead: true })),
			);
			setStats((prev) =>
				prev ? { ...prev, unreadNotifications: 0 } : prev,
			);
			toast.success('All marked as read');
		} catch {
			toast.error('We couldn’t mark them all as read.');
		}
	}

	async function handleDelete(id: string) {
		try {
			await deleteNotification({ accessToken, id });
			setNotifications((prev) => prev.filter((n) => n.id !== id));
			toast.success('Removed');
			loadStats();
		} catch {
			toast.error('We couldn’t remove that.');
		}
	}

	function handleNotificationClick(n: Notification) {
		if (!n.isRead) handleRead(n.id);
		// Navigate to action URL if available
		const actionUrl = (n as Notification & { actionUrl?: string })
			.actionUrl;
		if (actionUrl) router.push(actionUrl);
	}

	function changeTab(newTab: NotificationCategory) {
		setTab(newTab);
		setPage(1);
	}

	const tabs: { key: NotificationCategory; label: string }[] = [
		{ key: 'all', label: 'All' },
		{ key: 'unread', label: 'Unread' },
		{ key: 'card', label: 'Card' },
		{ key: 'contact', label: 'Contacts' },
		{ key: 'booking', label: 'Bookings' },
		{ key: 'thread', label: 'Messages' },
		{ key: 'payment', label: 'Payments' },
		{ key: 'wallet', label: 'Wallet' },
		{ key: 'artisan', label: 'Artisan' },
	];

	const displayUnread = unreadCount ?? stats?.unreadNotifications ?? 0;
	const groups = groupByDay(notifications);

	return (
		<Screen narrow>
			<PageTitle
				eyebrow='People'
				title='Notifications'
				text='Taps, shared contacts, bookings and payments.'
				actions={
					<>
						{displayUnread > 0 && (
							<button onClick={handleReadAll} className={GHOST}>
								<CheckCheck className='h-4 w-4' />
								Mark all as read
							</button>
						)}
						<Link href='/settings' className={GHOST}>
							Settings
						</Link>
					</>
				}
			/>

			<nav aria-label='Notification type' className='-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0'>
				{tabs.map((t) => (
					<button
						key={t.key}
						onClick={() => changeTab(t.key)}
						aria-pressed={tab === t.key}
						className='flex min-h-10 shrink-0 items-center rounded-full border border-white/12 px-4 text-sm font-medium text-[#C9C6BF] hover:bg-white/5 aria-pressed:border-transparent aria-pressed:bg-cp-primary/15 aria-pressed:text-cp-primary'
					>
						{t.label}
						{t.key === 'unread' && displayUnread > 0 ? ` (${displayUnread})` : ''}
					</button>
				))}
			</nav>

			{loading ? (
				<div className='flex flex-col gap-3'>
					{[...Array(4)].map((_, i) => (
						<div key={i} className='h-20 animate-pulse rounded-[20px] bg-white/5' />
					))}
				</div>
			) : notifications.length === 0 ? (
				<div className={`${PANEL} flex flex-col items-center gap-3 px-6 py-14 text-center`}>
					<Bell className='h-8 w-8 text-white/25' />
					<p className='text-base font-medium'>Nothing here yet</p>
					<p className='max-w-[360px] text-sm text-[#9A9A9A]'>
						When someone taps your card, shares their contact or books you, you’ll see it here.
					</p>
				</div>
			) : (
				groups.map((group) => (
					<section key={group.label} className='flex flex-col gap-3'>
						<h2 className='font-mono text-[11px] uppercase tracking-[0.14em] text-[#9A9A9A]'>{group.label}</h2>
						<ul className={`${PANEL} divide-y divide-white/8 overflow-hidden`}>
							{group.items.map((n) => (
								<li key={n.id} className={`group relative flex items-start gap-4 px-5 py-4 ${n.isRead ? '' : 'bg-white/[0.03]'}`}>
									<span className='mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/8'>
										<NotificationIcon type={n.type} />
									</span>
									<button onClick={() => handleNotificationClick(n)} className='min-w-0 flex-1 text-left'>
										<span className='flex items-center gap-2'>
											{!n.isRead && <span className='h-2 w-2 shrink-0 rounded-full bg-cp-primary' aria-label='Unread' />}
											<span className='text-[15px] font-medium leading-snug'>{n.title}</span>
										</span>
										{n.message && <span className='mt-0.5 block text-sm text-[#B8B5AE] line-clamp-2'>{n.message}</span>}
										<span className='mt-1 block text-xs text-[#9A9A9A]'>
											{labelForType(n.type)} · {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}
										</span>
									</button>
									<span className='flex shrink-0 gap-1'>
										{!n.isRead && (
											<button
												onClick={() => handleRead(n.id)}
												aria-label='Mark as read'
												className='flex h-9 w-9 items-center justify-center rounded-full text-[#9A9A9A] hover:bg-white/8 hover:text-white'
											>
												<CheckCheck className='h-4 w-4' />
											</button>
										)}
										<button
											onClick={() => handleDelete(n.id)}
											aria-label='Remove'
											className='flex h-9 w-9 items-center justify-center rounded-full text-[#9A9A9A] hover:bg-red-500/10 hover:text-red-300'
										>
											<Trash2 className='h-4 w-4' />
										</button>
									</span>
								</li>
							))}
						</ul>
					</section>
				))
			)}

			{totalPages > 1 && (
				<div className='flex items-center justify-center gap-3'>
					<button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className={GHOST}>
						Newer
					</button>
					<span className='text-sm text-[#9A9A9A]'>
						Page {page} of {totalPages}
					</span>
					<button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page >= totalPages} className={GHOST}>
						Older
					</button>
				</div>
			)}
		</Screen>
	);
}

/** Splits a newest-first list into Today, Yesterday and Earlier, in Lagos time. */
function groupByDay(list: Notification[]) {
	const key = (d: Date) => d.toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
	const today = key(new Date());
	const yesterday = key(new Date(Date.now() - 86_400_000));
	const out: { label: string; items: Notification[] }[] = [];
	for (const n of list) {
		const k = key(new Date(n.createdAt));
		const label = k === today ? 'Today' : k === yesterday ? 'Yesterday' : 'Earlier';
		const last = out[out.length - 1];
		if (last?.label === label) last.items.push(n);
		else out.push({ label, items: [n] });
	}
	return out;
}

/* ---------- Icon for each notification type ---------- */

function NotificationIcon({ type }: { type: NotificationType }) {
	const cls = 'h-4 w-4';
	switch (type) {
		// Card
		case 'CARD_INTERACTION':
			return <CreditCard className={`${cls} text-cp-primary`} />;

		// Contact
		case 'CONTACT_SHARED':
			return <Users className={`${cls} text-cp-success`} />;
		case 'CONTACT_SAVED':
			return <UserPlus className={`${cls} text-cp-success`} />;

		// Booking
		case 'BOOKING_RECEIVED':
			return <Bookmark className={`${cls} text-cp-primary`} />;
		case 'BOOKING_CONFIRMED':
			return <Handshake className={`${cls} text-cp-success`} />;
		case 'BOOKING_CANCELLED':
			return <AlertTriangle className={`${cls} text-red-400`} />;
		case 'BOOKING_COMPLETED':
			return <CheckCheck className={`${cls} text-cp-success`} />;
		case 'APPOINTMENT_BOOKED':
			return <Calendar className={`${cls} text-cp-primary`} />;
		case 'MEETING_REQUEST':
			return <Video className={`${cls} text-cp-primary`} />;

		// Thread
		case 'THREAD_NEW_INQUIRY':
			return <MessageSquare className={`${cls} text-cp-primary`} />;
		case 'THREAD_NEW_MESSAGE':
			return <Send className={`${cls} text-cp-primary`} />;
		case 'THREAD_PROPOSAL_RECEIVED':
			return <Receipt className={`${cls} text-amber-300`} />;
		case 'THREAD_PROPOSAL_ACCEPTED':
			return <Handshake className={`${cls} text-cp-success`} />;
		case 'THREAD_PROPOSAL_DECLINED':
			return <AlertTriangle className={`${cls} text-red-400`} />;

		// Payment
		case 'PAYMENT_SENT_CONFIRMED':
			return <Send className={`${cls} text-cp-success`} />;
		case 'PAYMENT_RECEIVED_CONFIRMED':
			return <Banknote className={`${cls} text-cp-success`} />;
		case 'PAYMENT_DISPUTED':
			return <AlertTriangle className={`${cls} text-amber-300`} />;

		// Wallet
		case 'WALLET_UPDATE':
			return <Wallet className={`${cls} text-cp-primary`} />;
		case 'WALLET_FUNDED':
			return <Banknote className={`${cls} text-cp-success`} />;
		case 'WALLET_TRANSFER':
			return <Send className={`${cls} text-cp-primary`} />;

		// Artisan
		case 'ARTISAN_ACTIVATED':
			return <ShieldCheck className={`${cls} text-cp-success`} />;
		case 'ARTISAN_SUSPENDED':
			return <ShieldOff className={`${cls} text-red-400`} />;
		case 'REVIEW_RECEIVED':
			return <Star className={`${cls} text-amber-300`} />;
		case 'PROMOTION_STARTED':
			return <Megaphone className={`${cls} text-amber-300`} />;
		case 'PROMOTION_EXPIRED':
			return <Megaphone className={`${cls} text-white/30`} />;

		default:
			return <Bell className={`${cls} text-[#9A9A9A]`} />;
	}
}

/* ---------- Human-readable label per type ---------- */

function labelForType(type: NotificationType): string {
	const labels: Record<NotificationType, string> = {
		CARD_INTERACTION: 'Card',
		CONTACT_SHARED: 'Contact',
		CONTACT_SAVED: 'Contact',
		WALLET_UPDATE: 'Wallet',
		WALLET_FUNDED: 'Wallet',
		WALLET_TRANSFER: 'Transfer',
		MEETING_REQUEST: 'Meeting',
		APPOINTMENT_BOOKED: 'Appointment',
		ARTISAN_ACTIVATED: 'Artisan',
		ARTISAN_SUSPENDED: 'Artisan',
		BOOKING_RECEIVED: 'Booking',
		BOOKING_CONFIRMED: 'Booking',
		BOOKING_CANCELLED: 'Booking',
		BOOKING_COMPLETED: 'Booking',
		REVIEW_RECEIVED: 'Review',
		PROMOTION_STARTED: 'Promo',
		PROMOTION_EXPIRED: 'Promo',
		THREAD_NEW_INQUIRY: 'Thread',
		THREAD_NEW_MESSAGE: 'Thread',
		THREAD_PROPOSAL_RECEIVED: 'Proposal',
		THREAD_PROPOSAL_ACCEPTED: 'Proposal',
		THREAD_PROPOSAL_DECLINED: 'Proposal',
		PAYMENT_SENT_CONFIRMED: 'Payment',
		PAYMENT_RECEIVED_CONFIRMED: 'Payment',
		PAYMENT_DISPUTED: 'Dispute',
	};
	return labels[type] ?? type;
}
