'use client';

import { useState } from 'react';
import { Check, FileText, List, Shield, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { AppTile, CopyButton } from './parts';

/** Where each app keeps this. The words are the ones on its own screens. */
const APPS = {
	Claude: 'Customize → Connectors → Add → Add custom connector. A free account can have one.',
	ChatGPT: 'On the web, with a Business, Enterprise or Edu plan: Plugins → + → Add custom MCP server.',
} as const;
type App = keyof typeof APPS;

/** The address, and where to paste it. */
export function ConnectSteps({ url }: { url: string }) {
	const [app, setApp] = useState<App>('Claude');
	return (
		<div className='flex min-w-0 flex-col gap-5.5'>
			<div
				role='group'
				aria-label='Your assistant'
				className='flex gap-1 rounded-full border border-white/12 bg-[#0B0B0B] p-1 sm:self-start'
			>
				{(Object.keys(APPS) as App[]).map((name) => (
					<button
						key={name}
						type='button'
						aria-pressed={app === name}
						onClick={() => setApp(name)}
						className={cn(
							'min-h-11 flex-1 rounded-full px-5.5 text-sm sm:flex-none',
							app === name ? 'bg-[#F5F3EE] font-semibold text-[#0B0B0B]' : 'font-medium text-[#B8B5AE] hover:text-white',
						)}
					>
						{name}
					</button>
				))}
			</div>
			<ol className='flex flex-col gap-4.5'>
				<Step n={1} title='Copy this address' text={`${app} asks for it in the next step.`}>
					<div className='mt-2 flex items-center gap-2 rounded-[14px] border border-white/14 bg-[#0B0B0B] py-1.5 pl-3.5 pr-1.5'>
						<code className='min-w-0 flex-1 truncate font-mono text-sm text-[#D8D5CE]'>{url}</code>
						<CopyButton text={url} label='Copy the address' primary />
					</div>
				</Step>
				<Step n={2} title={`Add it in ${app}`} text={APPS[app]} />
				<Step n={3} title='Sign in with your ISCE account' text={`Then choose what ${app} may do.`} />
			</ol>
		</div>
	);
}

function Step({ n, title, text, children }: { n: number; title: string; text: string; children?: React.ReactNode }) {
	return (
		<li className='flex items-start gap-3.5'>
			<span
				aria-hidden='true'
				className='flex size-7.5 shrink-0 items-center justify-center rounded-full bg-cp-primary/14 text-sm font-bold text-cp-primary'
			>
				{n}
			</span>
			<div className='min-w-0 flex-1 pt-1'>
				<p className='font-semibold leading-snug'>{title}</p>
				<p className='mt-0.5 text-sm text-[#9A9A9A]'>{text}</p>
				{children}
			</div>
		</li>
	);
}

/** Before any app is connected: what it does for them, and the three steps. */
export function FirstTime({ url }: { url: string }) {
	return (
		<>
			<section
				id='fill-card'
				className='flex scroll-mt-24 flex-col overflow-hidden rounded-3xl border border-white/12 bg-[#151515] lg:flex-row'
			>
				<div className='flex min-w-0 flex-1 flex-col gap-5.5 px-4.5 py-5.5 lg:p-9'>
					<div className='flex flex-col gap-2'>
						<h2 className='text-balance text-[25px] font-bold leading-[1.12] tracking-[-0.035em] lg:text-[32px]'>
							Send your CV. Get a finished card.
						</h2>
						<p className='text-[#B8B5AE]'>Connect the assistant you already use. You only do this once.</p>
					</div>
					<ConnectSteps url={url} />
				</div>
				<Example />
			</section>
			<section aria-label='You stay in charge' className='grid gap-4.5 px-0.5 lg:grid-cols-3 lg:gap-7 lg:px-2'>
				<Assurance icon={<Shield className='size-4.5' />} title='Big changes wait for you'>
					Changing your main number or deleting a card needs your yes on this page.
				</Assurance>
				<Assurance icon={<List className='size-4.5' />} title='You see every change'>
					Each one is listed here, with the app that made it.
				</Assurance>
				<Assurance icon={<X className='size-4.5' />} title='Stop any time'>
					Disconnect an app, or switch them all off.
				</Assurance>
			</section>
		</>
	);
}

/** A made-up chat, so people see what they would get. */
function Example() {
	return (
		<div
			role='img'
			aria-label='Example: you send Claude your CV and ask it to fill in your LYNCON card. It adds your bio, phone number, email, Instagram and website.'
			className='flex flex-col justify-center gap-4 bg-[#0E0E0E] px-4.5 py-5 lg:w-[420px] lg:shrink-0 lg:border-l lg:border-white/8 lg:p-8'
		>
			<div className='flex max-w-[290px] flex-col items-end gap-2 self-end'>
				<span className='inline-flex items-center gap-2 rounded-xl border border-white/12 bg-[#1C1C1C] px-3.5 py-2.5 text-sm font-medium'>
					<FileText className='size-4.5 text-cp-primary' />
					My CV.pdf
				</span>
				<span className='rounded-[18px] rounded-br-sm bg-[#2A2A2A] px-4 py-3 text-[15px]'>Fill in my LYNCON card from this.</span>
			</div>
			<div className='flex items-start gap-3'>
				<AppTile app='Claude' className='size-8 rounded-[10px] text-[13px]' />
				<div className='flex min-w-0 flex-1 flex-col gap-3'>
					<span className='pt-1 text-[15px]'>Done. Your card now has:</span>
					<div className='flex flex-col gap-3.5 rounded-[18px] border border-white/12 bg-[#181818] p-4'>
						<div className='flex items-center gap-3'>
							<span className='flex size-11 items-center justify-center rounded-full bg-[#F28C28] text-[15px] font-bold text-[#1F1A14]'>
								TK
							</span>
							<div>
								<p className='font-bold tracking-[-0.01em]'>Tolu’s Kitchen</p>
								<p className='text-sm text-[#B8B5AE]'>Caterer · Lagos</p>
							</div>
						</div>
						<ul className='flex flex-col gap-2'>
							{['A short bio', 'Phone number and email', 'Instagram and website'].map((line) => (
								<li key={line} className='flex items-center gap-2.5 text-sm text-[#D8D5CE]'>
									<Check className='size-4 text-cp-primary' strokeWidth={2.4} />
									{line}
								</li>
							))}
						</ul>
					</div>
				</div>
			</div>
		</div>
	);
}

function Assurance({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
	return (
		<div className='flex items-start gap-3.5'>
			<span
				aria-hidden='true'
				className='flex size-10 shrink-0 items-center justify-center rounded-xl bg-cp-primary/10 text-cp-primary'
			>
				{icon}
			</span>
			<div>
				<h3 className='text-[15px] font-semibold'>{title}</h3>
				<p className='text-sm text-[#B8B5AE]'>{children}</p>
			</div>
		</div>
	);
}
