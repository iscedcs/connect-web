import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
	_request: NextRequest,
	{ params }: { params: Promise<{ profileId: string }> },
) {
	const { profileId } = await params;
	const cookieStore = await cookies();
	const accessToken = cookieStore.get('accessToken')?.value;

	if (!accessToken) {
		return NextResponse.json(
			{ success: false, message: 'Not authenticated' },
			{ status: 401 },
		);
	}

	const base =
		process.env.CONNECT_API_URL ||
		process.env.NEXT_PUBLIC_CONNECT_API_URL ||
		'';

	if (!base) {
		return NextResponse.json(
			{ success: false, message: 'Service unavailable' },
			{ status: 503 },
		);
	}

	try {
		const upstream = await fetch(
			`${base}/profiles/${encodeURIComponent(profileId)}/contact/export`,
			{
				headers: { Authorization: `Bearer ${accessToken}` },
				cache: 'no-store',
			},
		);

		if (!upstream.ok) {
			const body = await upstream.json().catch(() => ({
				success: false,
				message: 'Unable to export contacts',
			}));
			return NextResponse.json(body, { status: upstream.status });
		}

		const contentType =
			upstream.headers.get('content-type') || 'text/csv; charset=utf-8';
		const contentDisposition =
			upstream.headers.get('content-disposition') ||
			'attachment; filename="contacts.csv"';

		return new NextResponse(upstream.body, {
			status: 200,
			headers: {
				'content-type': contentType,
				'content-disposition': contentDisposition,
			},
		});
	} catch {
		return NextResponse.json(
			{ success: false, message: 'Unable to export contacts' },
			{ status: 502 },
		);
	}
}
