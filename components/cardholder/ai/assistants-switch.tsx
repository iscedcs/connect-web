'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { setAssistantsOn } from '@/actions/ai-assistants';
import { PANEL } from '@/components/cardholder/page-title';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';

/** One switch to stop every assistant at once, without disconnecting them. */
export function AssistantsSwitch({ initial }: { initial: boolean }) {
	const [on, setOn] = useState(initial);
	const [pending, start] = useTransition();

	function change(next: boolean) {
		setOn(next);
		start(async () => {
			const result = await setAssistantsOn(next);
			if (!result.success) {
				setOn(!next);
				toast.error(result.error);
			}
		});
	}

	return (
		<section id='assistants-switch' className={cn(PANEL, 'flex scroll-mt-24 items-center gap-3.5 p-5')}>
			<div className='flex-1'>
				<h2 className='font-semibold'>{on ? 'Assistants are on' : 'Assistants are off'}</h2>
				<p className='text-sm text-[#9A9A9A]'>
					{on ? 'Turn off to stop them all at once.' : 'They can’t see or change your cards until you turn this on.'}
				</p>
			</div>
			<Switch
				checked={on}
				onCheckedChange={change}
				disabled={pending}
				aria-label='Let assistants work on my cards'
				className='relative h-6.5 w-11 after:absolute after:-inset-2.5 data-[state=checked]:bg-cp-primary [&>span]:size-5 [&>span]:data-[state=checked]:translate-x-5 [&>span]:data-[state=unchecked]:translate-x-0.5'
			/>
		</section>
	);
}
