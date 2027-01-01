import { FileText, List, Phone, Users } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CopyButton } from './parts';

/** What to say to the assistant. The connector has the first one as a ready-made prompt. */
const FILL_CARD = {
	Icon: FileText,
	title: 'Fill in your card',
	message:
		'Here is my CV or business card. Fill in my LYNCON card with my name, job title, company, short bio, city, phone, email, socials and website. Leave out my home address, date of birth and anyone else’s details. Show me everything before you save.',
};
const NEW_NUMBER = {
	Icon: Phone,
	title: 'Change your number',
	message: 'I have a new phone number. Ask me for it, make it the main number on my LYNCON card and hide the old one.',
};
const VISITORS = {
	Icon: Users,
	title: 'See who got in touch',
	message: 'Who left their details on my LYNCON card this week?',
};
const TIDY_LINKS = {
	Icon: List,
	title: 'Tidy up your links',
	message: 'Look at the links on my LYNCON card and suggest a better order. Show me before you change anything.',
};

/** Ready-made messages, shown when nothing is waiting for an answer. */
export function Ideas({ canSeeVisitors }: { canSeeVisitors: boolean }) {
	const ideas = [FILL_CARD, NEW_NUMBER, canSeeVisitors ? VISITORS : TIDY_LINKS];
	return (
		<section id='fill-card' className='flex min-w-0 scroll-mt-24 flex-col gap-4'>
			<div>
				<h2 className='text-xl font-bold tracking-[-0.025em] lg:text-[22px]'>Things you can ask</h2>
				<p className='text-[15px] text-[#9A9A9A]'>Copy one and send it to Claude or ChatGPT.</p>
			</div>
			<ul className='-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pb-1 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-4 lg:overflow-visible lg:px-0 lg:pb-0'>
				{ideas.map(({ Icon, title, message }, at) => (
					<li
						key={title}
						className={cn(
							'flex w-72 shrink-0 snap-start flex-col gap-3.5 rounded-[20px] border p-5 lg:w-auto',
							at === 0 ? 'border-cp-primary/35 bg-cp-primary/8' : 'border-white/10 bg-[#131313]',
						)}
					>
						<h3 className='flex items-center gap-2.5 font-semibold'>
							<Icon className='size-5 text-cp-primary' />
							{title}
						</h3>
						<p className='flex-1 text-[15px] leading-normal text-[#D8D5CE]'>“{message}”</p>
						<CopyButton text={message} label={`Copy the message: ${title}`} primary={at === 0} className='self-start'>
							Copy message
						</CopyButton>
					</li>
				))}
			</ul>
			<p className='text-[13px] text-[#9A9A9A]'>
				Your document goes to your Claude or ChatGPT account, not to LYNCON. Visitors will see the phone numbers and emails you
				add.
			</p>
		</section>
	);
}
