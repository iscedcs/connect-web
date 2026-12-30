/** The signed-in person's ISCE tag. A failed call only hides the handle. */
export async function getMyTag(accessToken: string): Promise<string | null> {
	const res = await fetch(`${process.env.AUTH_API_URL}/user/me`, {
		headers: { Authorization: `Bearer ${accessToken}` },
		cache: 'no-store',
	}).catch(() => null);
	const me = res?.ok ? await res.json().catch(() => null) : null;
	return me?.data?.username ?? null;
}
