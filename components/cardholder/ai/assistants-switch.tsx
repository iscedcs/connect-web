'use client';

import { useState, useTransition } from 'react';
import { toast } from 'sonner';
import { setAssistantsOn } from '@/actions/ai-assistants';
import { Switch } from '@/components/ui/switch';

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
		<div className='flex items-center justify-between gap-4 rounded-[20px] border border-white/10 bg-[#131313] p-4'>
			<div>
				<p className='text-sm font-medium'>Let assistants work on my cards</p>
				<p className='text-xs text-[#9A9A9A]'>
					Switch off to stop every assistant right away. They stay connected and work again when you switch on.
				</p>
			</div>
			<Switch checked={on} onCheckedChange={change} disabled={pending} aria-label='Let assistants work on my cards' />
		</div>
	);
}
