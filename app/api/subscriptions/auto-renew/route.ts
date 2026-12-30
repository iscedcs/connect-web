/**
 * PATCH /api/subscriptions/auto-renew  { enabled: boolean }
 * Turns automatic renewal on or off for the signed-in user.
 */
import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { setAutoRenew } from '@/lib/services/subscription';

export async function PATCH(request: Request) {
	const accessToken = (await cookies()).get('accessToken')?.value;
	if (!accessToken) {
		return NextResponse.json({ success: false, message: 'Not authenticated' }, { status: 401 });
	}

	const body = await request.json().catch(() => null);
	if (typeof body?.enabled !== 'boolean') {
		return NextResponse.json({ success: false, message: 'enabled is required' }, { status: 400 });
	}

	const result = await setAutoRenew(accessToken, body.enabled);
	return NextResponse.json(result, { status: result.status });
}
