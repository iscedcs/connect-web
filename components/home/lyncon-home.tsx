'use client';

/**
 * LYNCON homepage (lyncon.isce.app).
 *
 * Black and white with one accent, the way GADA (violet) and LYDYA (gold)
 * do it. LYNCON's accent is the green already used by its business area
 * (--cp-primary). Plan prices come from the live plans list; device prices
 * are not in this app, so device cards send people to the store instead of
 * showing a made-up price.
 */

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Inter_Tight, Geist_Mono } from 'next/font/google';
import {
	ArrowRight,
	BarChart3,
	Check,
	Link2,
	Menu,
	Monitor,
	Minus,
	Plus,
	QrCode,
	X,
} from 'lucide-react';
import { getSignInUrl, getSignUpUrl } from '@/lib/client-auth-urls';
import {
	formatLimit,
	formatPrice,
	isNone,
	isUnlimited,
	type Plan,
} from '@/lib/types/subscription';
import styles from './lyncon-home.module.css';

const sans = Inter_Tight({
	subsets: ['latin'],
	weight: ['400', '500', '600', '700', '800'],
});
const mono = Geist_Mono({ subsets: ['latin'], weight: ['400', '500'] });

/** Where the NFC card, sticker and wristband are sold (see next.config redirects). */
const STORE_URL = '/store';

const NAV = [
	{ label: 'How it works', href: '#how' },
	{ label: 'Your card', href: '#card' },
	{ label: 'Devices', href: '#devices' },
	{ label: 'For business', href: '#business' },
	{ label: 'Plans', href: '#plans' },
	{ label: 'FAQ', href: '#faq' },
];

const MADE_FOR = [
	'Owambes',
	'Trade fairs',
	'Tech meetups',
	'Market stalls',
	'Church events',
	'Conferences',
	'Client meetings',
];

const PAPER_VS = [
	['Gets lost in a pocket or thrown away', 'Saved straight into their phone contacts'],
	['Wrong the day you change your number', 'You edit it once, and every card updates'],
	['Only shows a name and a number', 'Shows your links, shop, events and videos'],
	['You never know who kept it', 'You see how many people tapped, and when'],
	['You print a new box every few months', 'One card lasts. Your QR code and link are free'],
];

const FAQS = [
	{
		q: 'Does the person I meet need an app?',
		a: 'No. Your card opens in their phone’s browser, and Save contact adds you to their contacts in one tap.',
	},
	{
		q: 'What if my number or job changes?',
		a: 'Update your card in your dashboard. Every card, sticker, wristband, QR code and link you have already given out shows the new details.',
	},
	{
		q: 'What if I lose my card?',
		a: 'Unpair it from your dashboard so it stops opening your page, then pair a new one. Your profile stays the same.',
	},
	{
		q: 'Can I have more than one card?',
		a: 'Yes. You can keep separate cards, for example one for your job and one for your side business, each with its own link.',
	},
	{
		q: 'Do I have to buy a device?',
		a: 'No. Your QR code and link are free. A card, sticker or wristband just makes sharing a single tap.',
	},
	{
		q: 'Who can see my details?',
		a: 'Only what you put on your card. You can hide any link, social account or video at any time without deleting it.',
	},
	{
		q: 'How do I pay for a plan?',
		a: 'In naira, with your bank card or from your Fiscus wallet.',
	},
];

const THEMES_SOON = ['Clean', 'Midnight', 'Warm', 'Bold', 'Studio', 'Craft', 'Corporate'];

/** A few plain lines about a plan, built from its real limits. */
function planLines(plan: Plan): string[] {
	const l = plan.limits;
	if (!l) return [];
	const lines: string[] = [];
	const count = (v: number | null | undefined, one: string, many: string) => {
		if (isNone(v)) return;
		if (isUnlimited(v)) lines.push(`Unlimited ${many}`);
		else lines.push(`${formatLimit(v)} ${v === 1 ? one : many}`);
	};
	count(l.profiles, 'card', 'cards');
	count(l.socialLinks, 'social link', 'social links');
	count(l.videos, 'video', 'videos');
	count(l.files, 'file', 'files');
	if (!isNone(l.analyticsHistoryDays)) {
		lines.push(
			isUnlimited(l.analyticsHistoryDays)
				? 'Full visitor history'
				: `${formatLimit(l.analyticsHistoryDays)} days of visitor history`,
		);
	}
	if (l.themeCustomization === 'full') lines.push('Full theme options');
	if (l.themeCustomization === 'basic') lines.push('Basic theme options');
	if (l.verifiedBadge) lines.push('Verified badge');
	if (l.contactExport) lines.push('Export your contacts');
	if (l.removeIsceBranding) lines.push('No ISCE branding');
	if (l.artisanDirectoryEligible) lines.push('Listed in the artisan directory');
	if (l.prioritySupport) lines.push('Priority support');
	return lines.slice(0, 7);
}

function Eyebrow({ children }: { children: React.ReactNode }) {
	return (
		<span className={`${mono.className} text-xs tracking-[0.12em] text-[#9A9A9A]`}>
			{children}
		</span>
	);
}

function H2({ children, className = '' }: { children: React.ReactNode; className?: string }) {
	return (
		<h2
			className={`m-0 text-[38px] font-bold leading-[1.02] tracking-[-0.035em] md:text-[56px] ${className}`}
		>
			{children}
		</h2>
	);
}

function Tick({ size = 18 }: { size?: number }) {
	return (
		<Check
			aria-hidden
			strokeWidth={2.2}
			className='mt-0.5 flex-none text-[#7DD3FC]'
			style={{ width: size, height: size }}
		/>
	);
}

const card =
	'rounded-[22px] border border-white/12 bg-gradient-to-b from-[#151515] to-[#0F0F0F] p-7 md:p-[30px]';
const btnPrimary =
	'inline-flex items-center justify-center gap-2 rounded-full bg-[#38BDF8] font-semibold text-[#04131C] shadow-[0_10px_30px_rgba(56,189,248,0.32)] transition hover:bg-[#7DD3FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]';
const btnGhost =
	'inline-flex items-center justify-center rounded-full border border-white/28 font-medium text-[#F5F3EE] transition hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38BDF8]';
const wrap = 'mx-auto max-w-[1240px] px-5 md:px-8';
const section = 'border-b border-white/10';
const pad = 'py-20 md:py-32';

export function LynconHome({
	isLoggedIn = false,
	plans = [],
}: {
	isLoggedIn?: boolean;
	plans?: Plan[];
}) {
	const [menuOpen, setMenuOpen] = useState(false);
	const [look, setLook] = useState<'classic' | 'spotlight'>('classic');
	const [openFaq, setOpenFaq] = useState(0);

	const startHref = isLoggedIn ? '/dashboard' : getSignUpUrl();
	const signInHref = isLoggedIn ? '/dashboard' : getSignInUrl();
	const planHref = isLoggedIn
		? '/settings/subscription'
		: getSignUpUrl('/settings/subscription');
	const businessHref = isLoggedIn ? '/cp/onboarding' : getSignUpUrl('/cp/onboarding');
	const featuredIndex = plans.length >= 3 ? 1 : -1;

	return (
		<main
			className={`${sans.className} relative min-h-svh overflow-x-hidden bg-[#0B0B0B] text-[#F5F3EE] antialiased`}
		>
			{/* ── Header ── */}
			<header className='sticky top-0 z-30 border-b border-white/10 bg-[#0B0B0B]/80 backdrop-blur-xl'>
				<div className={`${wrap} flex h-[68px] items-center justify-between gap-4`}>
					<Link href='/' aria-label='LYNCON home' className='flex items-center'>
						<Image
							src='/assets/logo/white-transparent.png'
							alt='LYNCON'
							width={119}
							height={28}
							priority
							className='h-7 w-auto'
						/>
					</Link>
					<nav aria-label='Main' className='hidden gap-1 lg:flex'>
						{NAV.map((n) => (
							<a
								key={n.href}
								href={n.href}
								className='px-3 py-2.5 text-sm text-[#B8B8B8] transition hover:text-white'
							>
								{n.label}
							</a>
						))}
					</nav>
					<div className='flex items-center gap-2.5'>
						{!isLoggedIn && (
							<a href={signInHref} className='hidden px-2 py-2.5 text-sm md:inline'>
								Log in
							</a>
						)}
						<a href={startHref} className={`${btnPrimary} h-11 whitespace-nowrap px-[18px] text-sm`}>
							{isLoggedIn ? 'Open dashboard' : 'Get your card'}
						</a>
						<button
							type='button'
							onClick={() => setMenuOpen((o) => !o)}
							aria-label={menuOpen ? 'Close menu' : 'Open menu'}
							aria-expanded={menuOpen}
							className='inline-flex h-11 w-11 items-center justify-center rounded-full border border-white/20 lg:hidden'
						>
							{menuOpen ? <X className='h-[18px] w-[18px]' /> : <Menu className='h-[18px] w-[18px]' />}
						</button>
					</div>
				</div>
				{menuOpen && (
					<nav aria-label='Menu' className='flex flex-col border-t border-white/10 px-5 pb-4 pt-2 lg:hidden'>
						{NAV.map((n) => (
							<a
								key={n.href}
								href={n.href}
								onClick={() => setMenuOpen(false)}
								className='py-3 text-[17px]'
							>
								{n.label}
							</a>
						))}
						{!isLoggedIn && (
							<a href={signInHref} className='py-3 text-[17px]'>
								Log in
							</a>
						)}
					</nav>
				)}
			</header>

			{/* ── Hero ── */}
			<section
				id='top'
				className={`${section} relative overflow-hidden`}
				style={{
					backgroundColor: '#0B0B0B',
					backgroundImage:
						'radial-gradient(ellipse 55% 60% at 78% 45%, rgba(56,189,248,0.13), rgba(11,11,11,0) 70%), radial-gradient(rgba(245,243,238,0.07) 1px, transparent 1px)',
					backgroundSize: 'auto, 28px 28px',
				}}
			>
				<div className={`${wrap} grid items-center gap-12 py-20 md:py-[110px] lg:grid-cols-[1.1fr_0.9fr]`}>
					<div className='flex flex-col gap-7'>
						<span
							className={`${mono.className} inline-flex items-center gap-2 self-start rounded-full border border-white/16 bg-[#121212]/80 px-3 py-[7px] text-xs tracking-[0.12em] text-[#C9C6BF]`}
						>
							<span className='h-[7px] w-[7px] rounded-full bg-[#38BDF8] shadow-[0_0_0_4px_rgba(56,189,248,0.2)]' />
							DIGITAL BUSINESS CARD · NFC + QR
						</span>
						<h1 className='m-0 text-[54px] font-extrabold leading-[0.95] tracking-[-0.045em] md:text-[96px]'>
							Meet once.
							<br />
							<span className='text-[#7DD3FC]'>Stay in their phone.</span>
						</h1>
						<p className='m-0 max-w-[540px] text-lg leading-[1.55] text-[#C9C6BF] md:text-xl'>
							LYNCON puts your contact, your links, your shop and your events behind one tap. Share by card,
							sticker, wristband, QR code or link. They save your number in one tap, straight from their
							browser.
						</p>
						<div className='flex flex-col items-start gap-3 sm:flex-row sm:items-center'>
							<a href={startHref} className={`${btnPrimary} h-[52px] px-6 text-base`}>
								Get your card <ArrowRight className='h-4 w-4' aria-hidden />
							</a>
							<a href='#plans' className={`${btnGhost} h-[52px] px-6 text-base`}>
								Make a free profile
							</a>
						</div>
						<div className='mt-1.5 grid gap-[18px] border-t border-white/12 pt-6 sm:grid-cols-3'>
							{[
								['No app needed', 'The person you meet just taps or scans. Your card opens in their browser.'],
								['Always up to date', 'Change your number or job in your dashboard. Every card and sticker shows the new details.'],
								['Free to start', 'Make your card and share it by QR code or link at no cost.'],
							].map(([t, d]) => (
								<div key={t} className='flex flex-col gap-1.5'>
									<span className='flex items-center gap-2 text-[15px] font-semibold'>
										<Tick />
										{t}
									</span>
									<span className='text-sm leading-normal text-[#9A9A9A]'>{d}</span>
								</div>
							))}
						</div>
					</div>

					{/* Phone with a LYNCON card tapping it */}
					<div className='relative mx-auto -mb-[98px] h-[700px] w-full max-w-[460px] origin-top scale-[0.86] sm:mb-0 sm:h-[720px] sm:scale-100 lg:mx-0 lg:h-[660px] lg:pl-9'>
						<div aria-hidden className={`${styles.ripple} absolute left-[46px] top-[420px] h-[150px] w-[150px] rounded-full border-2 border-[#38BDF8] opacity-35`} />
						<div aria-hidden className={`${styles.rippleLate} absolute left-[46px] top-[420px] h-[150px] w-[150px] rounded-full border-2 border-[#38BDF8] opacity-20`} />
						<div className='relative mx-auto h-[640px] w-[312px] rounded-[46px] bg-[#1B1B1B] p-2.5 shadow-[0_40px_80px_rgba(0,0,0,0.55),0_0_0_1px_rgba(245,243,238,0.12)] lg:mx-0'>
							<div
								className={`flex h-full w-full flex-col overflow-hidden rounded-[37px] ${
									look === 'classic' ? 'bg-white text-[#0B0B0B]' : 'bg-[#0D0B09] text-[#FFF8EE]'
								}`}
							>
								{look === 'classic' ? <ClassicScreen /> : <SpotlightScreen />}
							</div>
						</div>
						<div
							role='img'
							aria-label='LYNCON NFC card tapping the phone'
							className='absolute left-[-6px] top-[440px] flex h-[134px] w-[214px] -rotate-12 flex-col justify-between rounded-[14px] bg-gradient-to-br from-[#202020] to-[#050505] px-[18px] py-4 shadow-[0_24px_50px_rgba(0,0,0,0.6),0_0_0_1px_rgba(245,243,238,0.16)]'
						>
							<div className='flex items-center justify-between'>
								<LynconSymbol size={26} />
								<NfcArcs />
							</div>
							<div>
								<Image src='/assets/logo/white-transparent.png' alt='' width={72} height={17} className='h-[17px] w-auto' />
								<div className='mt-1 text-[9px] tracking-[0.12em] text-[#8A8A8A]'>TAP TO CONNECT</div>
							</div>
						</div>
						<div
							role='group'
							aria-label='Card look'
							className='absolute bottom-0 left-1/2 flex -translate-x-1/2 gap-2 lg:bottom-auto lg:left-auto lg:right-0 lg:top-4 lg:translate-x-0 lg:flex-col'
						>
							<span className={`${mono.className} hidden text-[11px] tracking-[0.1em] text-[#9A9A9A] lg:block`}>CARD LOOK</span>
							{(['classic', 'spotlight'] as const).map((k) => (
								<button
									key={k}
									type='button'
									onClick={() => setLook(k)}
									aria-pressed={look === k}
									className={`h-11 rounded-full border px-4 text-sm font-semibold capitalize transition ${
										look === k
											? 'border-[#38BDF8] bg-[#38BDF8] text-[#04131C]'
											: 'border-white/28 bg-transparent text-[#F5F3EE]'
									}`}
								>
									{k}
								</button>
							))}
						</div>
					</div>
				</div>
			</section>

			{/* ── Made for ── */}
			<section aria-label='Where people tap' className={section}>
				<div className={`${wrap} flex flex-wrap items-center justify-center gap-2.5 py-[30px] text-[15px] font-medium`}>
					<span className={`${mono.className} mr-2 text-xs tracking-[0.12em] text-[#9A9A9A]`}>MADE FOR</span>
					{MADE_FOR.map((m) => (
						<span key={m} className='rounded-full border border-white/16 bg-[#121212] px-3.5 py-[9px] text-[#E4E1DA]'>
							{m}
						</span>
					))}
				</div>
			</section>

			{/* ── What is LYNCON ── */}
			<section id='what' className={section}>
				<div className={`${wrap} ${pad} grid items-center gap-14 lg:grid-cols-[0.85fr_1.15fr]`}>
					<div className='flex flex-col gap-[18px]'>
						<Eyebrow>WHAT IS LYNCON?</Eyebrow>
						<H2>A business card that lives online.</H2>
						<p className='m-0 text-lg leading-relaxed text-[#B8B5AE]'>
							Your LYNCON card is a small web page about you: your name, number, links and work. Your physical
							card, sticker or wristband has a tiny chip inside. When someone holds their phone to it, your page
							opens.
						</p>
						<p className='m-0 text-lg leading-relaxed text-[#B8B5AE]'>
							No chip? Show your QR code or send your link. It opens the same page.
						</p>
					</div>
					<div className='overflow-hidden rounded-[22px] border border-white/12 bg-[#101010]'>
						<div className='grid grid-cols-2'>
							<div className={`${mono.className} px-[18px] py-4 text-xs tracking-[0.12em] text-[#9A9A9A]`}>PAPER CARD</div>
							<div className={`${mono.className} border-l border-white/10 bg-[#38BDF8]/[0.04] px-[18px] py-4 text-xs tracking-[0.12em] text-[#7DD3FC]`}>LYNCON</div>
						</div>
						{PAPER_VS.map(([a, b]) => (
							<div key={a} className='grid grid-cols-2 border-t border-white/10'>
								<div className='flex gap-2.5 px-[18px] py-4 text-[15px] leading-[1.45] text-[#9A9A9A]'>
									<X aria-hidden className='mt-0.5 h-4 w-4 flex-none text-[#6B6B6B]' />
									{a}
								</div>
								<div className='flex gap-2.5 border-l border-white/10 bg-[#38BDF8]/[0.04] px-[18px] py-4 text-[15px] leading-[1.45]'>
									<Tick size={16} />
									{b}
								</div>
							</div>
						))}
					</div>
				</div>
			</section>

			{/* ── How it works ── */}
			<section id='how' className={section}>
				<div className={`${wrap} ${pad}`}>
					<div className='mb-14 flex max-w-[760px] flex-col gap-4'>
						<Eyebrow>HOW IT WORKS</Eyebrow>
						<H2>
							No paper to print.
							<br />
							No number to spell out.
						</H2>
					</div>
					<div className='grid gap-5 md:grid-cols-3'>
						{[
							['Tap or scan', 'Hold your LYNCON card, sticker or wristband to their phone, or let them scan your QR code. You can also send your link on WhatsApp.'],
							['Your card opens', 'Your profile opens in their browser, with no app to download. They see your details, your links, and your shop and events if you have them.'],
							['Saved in one tap', 'Save contact puts your name, number and email straight into their phone book. When they call next month, it’s you who comes up.'],
						].map(([t, d], i) => (
							<article key={t} className={`${card} flex flex-col gap-3.5`}>
								<span className={`${mono.className} flex h-11 w-11 items-center justify-center rounded-full border border-white/18 text-[15px] font-semibold text-[#9A9A9A]`}>
									{i + 1}
								</span>
								<h3 className='m-0 text-2xl tracking-[-0.02em]'>{t}</h3>
								<p className='m-0 text-base leading-relaxed text-[#B8B5AE]'>{d}</p>
							</article>
						))}
					</div>
				</div>
			</section>

			{/* ── Your card ── */}
			<section id='card' className={section}>
				<div className={`${wrap} ${pad}`}>
					<div className='mb-14 flex max-w-[780px] flex-col gap-4'>
						<Eyebrow>YOUR CARD</Eyebrow>
						<H2>A business card that can sell for you.</H2>
						<p className='m-0 text-lg leading-relaxed text-[#B8B5AE]'>
							Your LYNCON card is a small website about you. Put your work on it, and it keeps working after the
							handshake.
						</p>
					</div>
					<div className='grid gap-5 lg:grid-cols-3'>
						<article className={`${card} flex flex-wrap items-center gap-7 lg:col-span-2`}>
							<div className='flex min-w-[260px] flex-1 flex-col gap-3'>
								<Eyebrow>STORE TAB · LYDYA</Eyebrow>
								<h3 className='m-0 text-[26px] tracking-[-0.02em]'>Your shop, on your card</h3>
								<p className='m-0 text-base leading-relaxed text-[#B8B5AE]'>
									Pick up to 12 products from your LYDYA store to show in a Store tab. People who tap your card
									can browse and buy.
								</p>
							</div>
							<div aria-hidden className='grid min-w-[240px] flex-1 grid-cols-3 gap-2.5'>
								{[
									['Party pack', '#3A2A1A'],
									['Aso-oke set', '#203A2C'],
									['Solar kit', '#2C2440'],
								].map(([n, c]) => (
									<span key={n} className='overflow-hidden rounded-[14px] border border-white/10 bg-[#1C1C1C]'>
										<span className='block h-[84px]' style={{ background: c }} />
										<span className='block p-2 text-xs font-semibold'>{n}</span>
									</span>
								))}
							</div>
						</article>
						<Feature eyebrow='EVENTS TAB · GADA' title='Your events'>
							Hosting on GADA? Your next events show on your card, with a way to get tickets.
						</Feature>
						<Feature icon={<Link2 className='h-[30px] w-[30px]' strokeWidth={1.8} />} title='Links, socials, videos'>
							Add your WhatsApp, Instagram and LinkedIn, your website, files like a menu or price list, and YouTube
							or Spotify.
						</Feature>
						<Feature icon={<Monitor className='h-[30px] w-[30px]' strokeWidth={1.8} />} title='Looks good on a laptop'>
							Opened on a computer, your card shows a QR code beside it, so people can scan it straight to their
							phone.
						</Feature>
						<Feature icon={<BarChart3 className='h-[30px] w-[30px]' strokeWidth={1.8} />} title='See who tapped'>
							Your dashboard shows taps and visitors, so you know which event or stall brought people in.
						</Feature>
						<article className={`${card} flex flex-col gap-5 lg:col-span-3`}>
							<div className='flex flex-col items-start justify-between gap-4 md:flex-row md:items-end'>
								<div className='flex max-w-[560px] flex-col gap-2.5'>
									<Eyebrow>CARD LOOKS</Eyebrow>
									<h3 className='m-0 text-[26px] tracking-[-0.02em]'>Classic and Spotlight today. Eight more on the way.</h3>
									<p className='m-0 text-base leading-relaxed text-[#B8B5AE]'>
										Pick a look and your own three colours. New themes are being made for every kind of work.
									</p>
								</div>
								<span className={`${mono.className} rounded-full border border-[#7DD3FC]/40 px-3 py-1.5 text-xs tracking-[0.08em] text-[#7DD3FC]`}>
									COMING SOON
								</span>
							</div>
							<div className='flex flex-wrap gap-2.5'>
								<span className='rounded-[14px] bg-[#F5F3EE] px-4 py-3 text-[15px] font-semibold text-[#0B0B0B]'>Classic</span>
								<span className='rounded-[14px] border border-[#FFB547]/50 bg-[#1A1612] px-4 py-3 text-[15px] font-semibold text-[#FFB547]'>Spotlight</span>
								{THEMES_SOON.map((t) => (
									<span key={t} className='rounded-[14px] border border-dashed border-white/28 px-4 py-3 text-[15px] text-[#C9C6BF]'>
										{t}
									</span>
								))}
								<span
									className='rounded-[14px] px-4 py-3 text-[15px] font-bold text-white [text-shadow:0_1px_2px_#000]'
									style={{
										background: 'repeating-conic-gradient(from 45deg, #C2185B 0 25%, #0E4D34 0 50%) 0 0 / 16px 16px',
									}}
								>
									Naija
								</span>
							</div>
						</article>
					</div>
				</div>
			</section>

			{/* ── Devices ── */}
			<section id='devices' className='bg-[#F5F3EE] text-[#0B0B0B]'>
				<div className={`${wrap} ${pad}`}>
					<div className='mb-14 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end'>
						<div className='flex max-w-[700px] flex-col gap-4'>
							<span className={`${mono.className} text-xs tracking-[0.12em] text-[#6B6B6B]`}>DEVICES</span>
							<H2>Wear it, stick it, carry it.</H2>
						</div>
						<p className='m-0 max-w-[380px] text-[17px] leading-relaxed text-[#4A4A4A]'>
							Every device opens the same card. Lose one, and you can unpair it from your dashboard. A device is
							optional: your QR code and link are free.
						</p>
					</div>
					<div className='grid gap-[18px] sm:grid-cols-2 lg:grid-cols-4'>
						<Device name='Card' line='Fits your wallet. Hand it over, or just tap.'>
							<div className='flex h-[94px] w-[150px] -rotate-8 flex-col justify-between rounded-[10px] bg-gradient-to-br from-[#202020] to-[#050505] p-3 shadow-[0_12px_24px_rgba(0,0,0,0.25)]'>
								<LynconSymbol size={20} />
								<Image src='/assets/logo/white-transparent.png' alt='' width={56} height={13} className='h-[13px] w-auto' />
							</div>
						</Device>
						<Device name='Sticker' line='On your phone case, shop counter or stand.'>
							<div className='flex h-[92px] w-[92px] flex-col items-center justify-center gap-1 rounded-full border-4 border-white bg-[radial-gradient(circle_at_35%_30%,#2A2A2A,#050505_70%)] shadow-[0_10px_20px_rgba(0,0,0,0.25)]'>
								<LynconSymbol size={32} />
								<span className='text-[8px] font-bold tracking-[0.16em] text-[#9A9A9A]'>TAP</span>
							</div>
						</Device>
						<Device name='Wristband' line='For long days on your feet at fairs and events.'>
							<div className='relative'>
								<svg width='160' height='90' viewBox='0 0 160 90' fill='none' aria-hidden>
									<ellipse cx='80' cy='45' rx='68' ry='30' stroke='#2A2A2A' strokeWidth='12' />
								</svg>
								<div className='absolute left-1/2 top-1/2 ml-[-26px] mt-3 flex h-8 w-[52px] items-center justify-center rounded-[9px] bg-gradient-to-br from-[#202020] to-[#050505]'>
									<LynconSymbol size={18} />
								</div>
							</div>
						</Device>
						<article className='flex flex-col gap-3.5 rounded-[22px] bg-[#0B0B0B] p-[26px] text-[#F5F3EE]'>
							<div aria-hidden className='flex h-[150px] items-center justify-center rounded-2xl bg-[#1C1C1C]'>
								<QrCode className='h-24 w-24 text-[#F5F3EE]' strokeWidth={1.2} />
							</div>
							<h3 className='m-0 text-[22px]'>QR code and link</h3>
							<p className='m-0 text-[15px] leading-normal text-[#B8B5AE]'>Print it on flyers, or share it on WhatsApp.</p>
							<span className='mt-auto text-[15px] font-semibold text-[#7DD3FC]'>Free with every card</span>
						</article>
					</div>
					<div className='mt-[22px] grid gap-[18px] rounded-[22px] border border-[#E3DED3] bg-white p-[26px] md:grid-cols-3'>
						<div className='flex flex-col gap-1.5'>
							<span className={`${mono.className} text-xs tracking-[0.12em] text-[#6B6B6B]`}>WILL IT WORK ON THEIR PHONE?</span>
							<span className='text-[22px] font-bold tracking-[-0.02em]'>Almost certainly.</span>
						</div>
						<div className='flex flex-col gap-1.5'>
							<span className='text-base font-semibold'>Tap</span>
							<span className='text-[15px] leading-normal text-[#4A4A4A]'>
								iPhone XS and newer read the chip with no app. Android phones with NFC read it too, once NFC is
								switched on in settings.
							</span>
						</div>
						<div className='flex flex-col gap-1.5'>
							<span className='text-base font-semibold'>Scan or link</span>
							<span className='text-[15px] leading-normal text-[#4A4A4A]'>
								Any phone with a camera can scan your QR code, and any phone can open your link.
							</span>
						</div>
					</div>
				</div>
			</section>

			{/* ── Business ── */}
			<section id='business' className={section}>
				<div className={`${wrap} ${pad} grid items-center gap-14 lg:grid-cols-2`}>
					<div className='flex flex-col gap-[18px]'>
						<Eyebrow>LYNCON FOR BUSINESS</Eyebrow>
						<H2>Cards for the whole team. One place for every lead.</H2>
						<p className='m-0 text-lg leading-relaxed text-[#B8B5AE]'>
							Give every salesperson, agent and staff member a card in your company’s look. The people they meet
							land in one shared pipeline.
						</p>
						<ul className='m-0 mt-2 flex list-none flex-col gap-3.5 p-0'>
							{[
								'Team workspaces with roles, so managers see what they need',
								'A client pipeline that follows each contact from first tap to deal',
								'An AI receptionist that answers calls for you',
								'Works with your AI assistant: update your card by asking it',
							].map((t) => (
								<li key={t} className='flex gap-3 text-base leading-normal'>
									<Tick size={20} />
									{t}
								</li>
							))}
						</ul>
						<a href={businessHref} className={`${btnGhost} mt-2.5 h-[52px] self-start px-6 text-base`}>
							Set up your team
						</a>
					</div>
					<div aria-hidden className='flex flex-col gap-3 rounded-3xl border border-white/12 bg-[#121212] p-6'>
						<div className='flex items-center justify-between'>
							<span className='text-[15px] font-semibold'>Pipeline · this week</span>
							<span className={`${mono.className} text-[11px] text-[#9A9A9A]`}>EXAMPLE</span>
						</div>
						<div className='grid grid-cols-3 gap-2.5'>
							<PipeCol title='NEW TAP' items={[['Emeka O.', 'Lagos trade fair'], ['Halima S.', 'Abuja tech week']]} />
							<PipeCol title='TALKING' items={[['Funke A.', 'Tapped Kemi’s card']]} />
							<div className='flex flex-col gap-2'>
								<span className={`${mono.className} text-[11px] tracking-[0.08em] text-[#9A9A9A]`}>WON</span>
								<span className='rounded-xl border border-[#7DD3FC]/40 bg-[#38BDF8]/[0.14] p-3 text-[13px] font-semibold leading-snug'>
									Chidi &amp; Co.
									<br />
									<span className='font-normal text-[#B8B5AE]'>Office fit-out</span>
								</span>
							</div>
						</div>
						<div className='flex items-center gap-2.5 border-t border-white/10 pt-3.5'>
							<span className='flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F3EE] text-[13px] font-bold text-[#0B0B0B]'>AI</span>
							<span className='text-sm leading-snug text-[#C9C6BF]'>Receptionist took 3 calls today and booked 1 visit.</span>
						</div>
					</div>
				</div>
			</section>

			{/* ── Plans ── */}
			<section id='plans' className={section}>
				<div className={`${wrap} ${pad}`}>
					<div className='mb-14 flex flex-col items-center gap-4 text-center'>
						<Eyebrow>PLANS</Eyebrow>
						<H2>Start free. Grow when you’re ready.</H2>
						<p className='m-0 text-lg text-[#B8B5AE]'>Pay in naira from your card or your Fiscus wallet.</p>
					</div>
					{plans.length > 0 ? (
						<div className={`grid gap-5 ${plans.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
							{plans.map((p, i) => {
								const featured = i === featuredIndex;
								const free = !p.priceMonthly;
								return (
									<article
										key={p.key}
										className={`flex flex-col gap-4 rounded-[22px] p-[30px] ${
											featured
												? 'border border-[#7DD3FC]/55 bg-[#121410] shadow-[0_0_0_4px_rgba(56,189,248,0.08)]'
												: 'border border-white/14'
										}`}
									>
										<div className='flex items-center justify-between'>
											<h3 className='m-0 text-[22px]'>{p.name}</h3>
											{featured && (
												<span className={`${mono.className} rounded-full border border-[#7DD3FC]/40 px-2.5 py-1 text-[11px] tracking-[0.08em] text-[#7DD3FC]`}>
													POPULAR
												</span>
											)}
										</div>
										<div className='text-[44px] font-extrabold tracking-[-0.04em]'>
											{free ? '₦0' : formatPrice(p.priceMonthly)}
											{!free && <span className='text-base font-medium tracking-normal text-[#9A9A9A]'> / month</span>}
										</div>
										<ul className='m-0 flex list-none flex-col gap-2.5 p-0'>
											{planLines(p).map((l) => (
												<li key={l} className='flex gap-2.5 text-[15px] leading-snug text-[#C9C6BF]'>
													<Tick size={16} />
													{l}
												</li>
											))}
										</ul>
										<a
											href={free ? startHref : planHref}
											className={`mt-auto h-12 text-[15px] ${featured ? btnPrimary : btnGhost} font-semibold`}
										>
											{free ? 'Start free' : `Choose ${p.name}`}
										</a>
									</article>
								);
							})}
						</div>
					) : (
						<div className='mx-auto flex max-w-[560px] flex-col items-center gap-5 rounded-[22px] border border-white/14 p-8 text-center'>
							<p className='m-0 text-lg leading-relaxed text-[#C9C6BF]'>
								Start on the free plan. You can see every plan and its price in your dashboard once you sign up.
							</p>
							<a href={planHref} className={`${btnPrimary} h-12 px-6 text-[15px]`}>
								See plans
							</a>
						</div>
					)}
				</div>
			</section>

			{/* ── FAQ ── */}
			<section id='faq' className={section}>
				<div className={`${wrap} ${pad} grid gap-14 lg:grid-cols-[0.8fr_1.2fr]`}>
					<div className='flex flex-col gap-4'>
						<Eyebrow>QUESTIONS</Eyebrow>
						<H2>Good to know.</H2>
						<p className='m-0 text-[17px] leading-relaxed text-[#B8B5AE]'>
							Still unsure?{' '}
							<a href='/support' className='text-[#7DD3FC] underline-offset-4 hover:underline'>
								Talk to us
							</a>
							.
						</p>
					</div>
					<div className='flex flex-col border-t border-white/12'>
						{FAQS.map((f, i) => {
							const open = openFaq === i;
							return (
								<div key={f.q} className='border-b border-white/12'>
									<button
										type='button'
										onClick={() => setOpenFaq(open ? -1 : i)}
										aria-expanded={open}
										className='flex min-h-16 w-full items-center justify-between gap-4 bg-transparent py-4 text-left text-lg font-semibold'
									>
										{f.q}
										<span
											aria-hidden
											className={`flex h-8 w-8 flex-none items-center justify-center rounded-full border border-white/20 ${open ? 'text-[#7DD3FC]' : ''}`}
										>
											{open ? <Minus className='h-4 w-4' /> : <Plus className='h-4 w-4' />}
										</span>
									</button>
									{open && <p className='m-0 pb-5 pr-12 text-base leading-relaxed text-[#B8B5AE]'>{f.a}</p>}
								</div>
							);
						})}
					</div>
				</div>
			</section>

			{/* ── Part of ISCE ── */}
			<section aria-label='Part of ISCE' className={`${section} bg-[#121212]`}>
				<div className={`${wrap} flex flex-col items-start justify-between gap-7 py-14 md:flex-row md:items-center`}>
					<div className='flex max-w-[560px] flex-col gap-2'>
						<Eyebrow>PART OF ISCE</Eyebrow>
						<p className='m-0 mt-1.5 text-lg leading-normal'>
							One ISCE account works across LYNCON, GADA, LYDYA and Fiscus. Already on one of them? You already
							have a login.
						</p>
					</div>
					<div className='flex flex-wrap gap-3.5'>
						{['GADA', 'LYDYA', 'Fiscus'].map((p) => (
							<span key={p} className='inline-flex h-12 items-center rounded-full border border-white/14 px-4 text-[15px] font-semibold'>
								{p}
							</span>
						))}
					</div>
				</div>
			</section>

			{/* ── Final call ── */}
			<section
				className='relative overflow-hidden border-t border-white/10'
				style={{
					background:
						'radial-gradient(ellipse 60% 70% at 50% 100%, rgba(56,189,248,0.22), rgba(11,11,11,0) 70%), #0B0B0B',
				}}
			>
				<div className={`${wrap} flex flex-col items-center gap-[26px] py-20 text-center md:py-[120px]`}>
					<h2 className='m-0 max-w-[1000px] text-[54px] font-extrabold leading-[0.98] tracking-[-0.045em] md:text-[84px]'>
						Your next handshake should end in a saved contact.
					</h2>
					<p className='m-0 max-w-[560px] text-[19px] leading-normal text-[#B8B5AE]'>
						Make your card in a few minutes. Order a device whenever you want one.
					</p>
					<div className='flex flex-col items-center gap-3 sm:flex-row'>
						<a href={startHref} className={`${btnPrimary} h-14 px-7 text-[17px]`}>
							{isLoggedIn ? 'Open my dashboard' : 'Make my free card'}
						</a>
						<a href={STORE_URL} className={`${btnGhost} h-14 px-7 text-[17px] font-semibold`}>
							Order a device
						</a>
					</div>
				</div>
			</section>

			{/* ── Footer ── */}
			<footer className='bg-[#0B0B0B]'>
				<div className={`${wrap} flex flex-col items-start justify-between gap-5 py-11 text-sm text-[#9A9A9A] md:flex-row md:items-center`}>
					<div className='flex items-center gap-2.5'>
						<Image src='/assets/logo/white-transparent.png' alt='LYNCON' width={102} height={24} className='h-6 w-auto' />
						<span>by ISCE Digital Concept, Lagos</span>
					</div>
					<nav aria-label='Footer' className='flex flex-wrap gap-1.5'>
						<Link href='/terms' className='p-2.5 hover:text-white'>Terms</Link>
						<Link href='/privacy' className='p-2.5 hover:text-white'>Privacy</Link>
						<a href='/support' className='p-2.5 hover:text-white'>Help</a>
						<a href='https://isce.app' className='p-2.5 hover:text-white'>isce.app</a>
					</nav>
				</div>
			</footer>
		</main>
	);
}

function Feature({
	eyebrow,
	icon,
	title,
	children,
}: {
	eyebrow?: string;
	icon?: React.ReactNode;
	title: string;
	children: React.ReactNode;
}) {
	return (
		<article className={`${card} flex flex-col gap-3`}>
			{eyebrow ? <Eyebrow>{eyebrow}</Eyebrow> : <span className='text-[#F5F3EE]'>{icon}</span>}
			<h3 className='m-0 text-[26px] tracking-[-0.02em]'>{title}</h3>
			<p className='m-0 text-base leading-relaxed text-[#B8B5AE]'>{children}</p>
		</article>
	);
}

function Device({ name, line, children }: { name: string; line: string; children: React.ReactNode }) {
	return (
		<article className='flex flex-col gap-3.5 rounded-[22px] border border-[#E3DED3] bg-white p-[26px]'>
			<div aria-hidden className='flex h-[150px] items-center justify-center rounded-2xl bg-[#EDE9E0]'>
				{children}
			</div>
			<h3 className='m-0 text-[22px]'>{name}</h3>
			<p className='m-0 text-[15px] leading-normal text-[#4A4A4A]'>{line}</p>
			{/* Device prices are not in this app yet: the store shows the real price. */}
			<a
				href={STORE_URL}
				className='mt-auto inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#0B0B0B] underline-offset-4 hover:underline'
			>
				See price in the store <ArrowRight className='h-4 w-4' aria-hidden />
			</a>
		</article>
	);
}

function PipeCol({ title, items }: { title: string; items: [string, string][] }) {
	return (
		<div className='flex flex-col gap-2'>
			<span className={`${mono.className} text-[11px] tracking-[0.08em] text-[#9A9A9A]`}>{title}</span>
			{items.map(([n, s]) => (
				<span key={n} className='rounded-xl bg-[#1C1C1C] p-3 text-[13px] leading-snug'>
					{n}
					<br />
					<span className='text-[#9A9A9A]'>{s}</span>
				</span>
			))}
		</div>
	);
}

/** The LYNCON symbol, cut from the wordmark so the two always match. */
function LynconSymbol({ size }: { size: number }) {
	return (
		<span
			aria-hidden
			className='block flex-none overflow-hidden'
			style={{ width: size, height: size * (488 / 520) }}
		>
			<Image
				src='/assets/logo/white-transparent.png'
				alt=''
				width={Math.round((size * 2068) / 520)}
				height={Math.round((size * 488) / 520)}
				className='h-full w-auto max-w-none'
			/>
		</span>
	);
}

function NfcArcs() {
	return (
		<svg width='22' height='22' viewBox='0 0 24 24' fill='none' stroke='#7DD3FC' strokeWidth='2' strokeLinecap='round' aria-hidden>
			<path d='M6 9a4.5 4.5 0 010 6M10 6.5a8.5 8.5 0 010 11M14 4a12.5 12.5 0 010 16' />
		</svg>
	);
}

function SocialDot({ src, alt }: { src: string; alt: string }) {
	return (
		<span className='flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E4E4]'>
			<Image src={src} alt={alt} width={18} height={18} className='h-[18px] w-[18px]' />
		</span>
	);
}

function ClassicScreen() {
	return (
		<>
			<div className='h-[120px] flex-none bg-gradient-to-br from-[#0E4D34] to-[#16794F]' />
			<div className='-mt-[42px] flex flex-col items-center gap-2 px-5 text-center'>
				<div className='flex h-[84px] w-[84px] items-center justify-center rounded-full border-4 border-white bg-[#F28C28] text-[28px] font-bold text-[#1F1A14]'>
					TB
				</div>
				<div className='text-xl font-bold tracking-[-0.02em]'>Tolu Bankole</div>
				<div className='text-[13px] text-[#5C5C5C]'>Caterer · Tolu’s Kitchen, Surulere</div>
				<div className='my-1 flex gap-2'>
					<SocialDot src='/svgs/icons8-whatsapp.svg' alt='WhatsApp' />
					<SocialDot src='/svgs/icons8-instagram.svg' alt='Instagram' />
					<SocialDot src='/svgs/icons8-linkedin.svg' alt='LinkedIn' />
					<SocialDot src='/svgs/icons8-facebook.svg' alt='Facebook' />
				</div>
				<div className='flex h-11 w-full items-center justify-center rounded-full bg-[#0B0B0B] text-sm font-semibold text-white'>
					Save contact
				</div>
				<div className='mt-1.5 flex w-full gap-1.5 border-b border-[#EEEEEE]'>
					<span className='flex-1 border-b-2 border-[#0B0B0B] py-2.5 text-[13px] font-semibold'>Links</span>
					<span className='flex-1 py-2.5 text-[13px] text-[#6B6B6B]'>Store</span>
					<span className='flex-1 py-2.5 text-[13px] text-[#6B6B6B]'>Events</span>
				</div>
				<div className='mt-1.5 flex w-full flex-col gap-2'>
					<span className='rounded-xl border border-[#E4E4E4] p-[13px] text-left text-[13px] font-semibold'>Book catering for your event</span>
					<span className='rounded-xl border border-[#E4E4E4] p-[13px] text-left text-[13px] font-semibold'>See this week’s menu</span>
				</div>
			</div>
		</>
	);
}

function SpotlightScreen() {
	return (
		<div className='flex flex-col gap-3.5 px-[18px] pt-[34px]'>
			<div className='flex items-center gap-3'>
				<div className='flex h-[58px] w-[58px] items-center justify-center rounded-[18px] bg-[#FFB547] text-[21px] font-bold text-[#1A1000]'>TB</div>
				<div>
					<div className='text-[19px] font-bold tracking-[-0.02em]'>Tolu Bankole</div>
					<div className='text-xs text-[#FFF8EE]/65'>Caterer · Surulere</div>
				</div>
			</div>
			<div className='flex h-11 items-center justify-center rounded-[14px] bg-[#FFB547] text-sm font-bold text-[#1A1000]'>Save contact</div>
			<div className='mt-1 text-[15px] font-bold'>Find me on</div>
			<div className='grid grid-cols-2 gap-2'>
				{[
					['/svgs/icons8-whatsapp.svg', 'WhatsApp'],
					['/svgs/icons8-instagram.svg', 'Instagram'],
				].map(([src, n]) => (
					<span key={n} className='flex h-[58px] items-center gap-2 rounded-2xl border border-[#FFEBC8]/15 bg-[#1A1612] px-2.5 text-xs font-semibold'>
						<Image src={src} alt='' width={20} height={20} className='h-5 w-5' />
						{n}
					</span>
				))}
			</div>
			<div className='mt-1 text-[15px] font-bold'>Store</div>
			<div className='grid grid-cols-2 gap-2'>
				{[
					['Small chops tray', '#3A2A1A'],
					['Jollof party pack', '#4A2E14'],
				].map(([n, c]) => (
					<span key={n} className='overflow-hidden rounded-2xl border border-[#FFEBC8]/15 bg-[#1A1612]'>
						<span className='block h-[70px]' style={{ background: c }} />
						<span className='block px-2.5 py-2 text-xs font-semibold'>{n}</span>
					</span>
				))}
			</div>
		</div>
	);
}
