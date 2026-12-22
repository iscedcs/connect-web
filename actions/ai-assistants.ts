'use server';

import { revalidatePath } from 'next/cache';
import {
	AiApiError,
	decideApproval,
	disconnectFromLyncon,
	getWaitingApprovals,
	setAiEnabled,
	type HeldAction,
} from '@/lib/services/ai-assistants';

type Result = { success: true } | { success: false; error: string };

const PAGE = '/settings/ai-assistants';
const isId = (value: string) =>
	/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

async function run(work: () => Promise<unknown>): Promise<Result> {
	try {
		await work();
		revalidatePath(PAGE);
		return { success: true };
	} catch (error) {
		return {
			success: false,
			error: error instanceof AiApiError ? error.message : 'Something went wrong. Try again.',
		};
	}
}

/** Checked every few seconds while the page is open, so a new request appears by itself. */
export async function waitingApprovals(): Promise<HeldAction[] | null> {
	try {
		return await getWaitingApprovals();
	} catch {
		return null;
	}
}

export async function decide(id: string, approve: boolean): Promise<Result> {
	if (!isId(id)) return { success: false, error: 'Something went wrong. Reload the page.' };
	return run(() => decideApproval(id, approve === true));
}

export async function disconnectApp(id: string): Promise<Result> {
	if (!isId(id)) return { success: false, error: 'Something went wrong. Reload the page.' };
	return run(() => disconnectFromLyncon(id));
}

export async function setAssistantsOn(on: boolean): Promise<Result> {
	return run(() => setAiEnabled(on === true));
}
