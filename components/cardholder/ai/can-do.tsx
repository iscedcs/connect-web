import { Check, Lock, Shield } from 'lucide-react';
import { PANEL } from '@/components/cardholder/page-title';
import { cn } from '@/lib/utils';

/** What the connected apps may do, from the permissions the person gave them. */
export function CanDo({ scopes }: { scopes: Set<string> }) {
	const changes = scopes.has('lyncon.content');
	const onTheirOwn = [
		changes
			? 'Change your details, links, socials and videos. Add or hide a phone number.'
			: 'Look at your cards. They can’t change anything.',
		scopes.has('lyncon.contacts') && 'See who left their details.',
	]
		.filter(Boolean)
		.join(' ');
	return (
		<section className={cn(PANEL, 'flex flex-col gap-4 p-5')}>
			<h2 className='text-lg font-bold tracking-[-0.02em]'>What they can do</h2>
			<Rule icon={<Check className='size-4.5 text-cp-primary' />} title='On their own'>
				{onTheirOwn}
			</Rule>
			{changes && (
				<Rule icon={<Shield className='size-4.5 text-amber-300' />} title='Only if you approve here'>
					Change your main phone number, delete a card, remove a paired device.
				</Rule>
			)}
			<Rule icon={<Lock className='size-4.5 text-[#9A9A9A]' />} title='Never'>
				Change your web address, photos, files or wallet.
			</Rule>
		</section>
	);
}

function Rule({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
	return (
		<div className='flex items-start gap-3'>
			<span aria-hidden='true' className='pt-0.5'>
				{icon}
			</span>
			<div>
				<h3 className='text-[15px] font-semibold'>{title}</h3>
				<p className='text-sm text-[#B8B5AE]'>{children}</p>
			</div>
		</div>
	);
}
