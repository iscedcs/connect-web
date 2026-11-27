import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { BASE_URLS } from '@/lib/const'

/**
 * Server-only: streams a file from connect-nest `/api/cp/<path>` using the
 * session cookie. The JSON proxy can't carry files, so this follows its rules
 * (see app/api/cp/CLAUDE.md): fixed upstream, only Authorization and
 * x-workspace-id forwarded, never cached. `path` must be built by the caller
 * from constants and validated ids, never taken whole from the client.
 */
export async function streamCpFile(req: NextRequest, path: string) {
  const token = (await cookies()).get('accessToken')?.value
  if (!token) return NextResponse.json({ message: 'Not signed in' }, { status: 401 })

  const base = (
    process.env.CONNECT_API_URL ||
    process.env.NEXT_PUBLIC_CONNECT_API_URL ||
    BASE_URLS.CONNECT_API ||
    ''
  ).replace(/\/$/, '')
  const root = base.endsWith('/api/cp')
    ? base
    : base.endsWith('/api')
      ? `${base}/cp`
      : `${base}/api/cp`

  const headers: Record<string, string> = { Authorization: `Bearer ${token}` }
  const workspaceId = req.headers.get('x-workspace-id')
  if (workspaceId) headers['x-workspace-id'] = workspaceId

  try {
    // A redirect would send the token somewhere else, so refuse it.
    const upstream = await fetch(`${root}/${path}`, {
      headers,
      cache: 'no-store',
      redirect: 'error',
    })
    if (!upstream.ok) {
      const body = await upstream.json().catch(() => ({}))
      return NextResponse.json(body, { status: upstream.status })
    }
    const out = new Headers({ 'cache-control': 'no-store' })
    for (const name of ['content-type', 'content-disposition']) {
      const value = upstream.headers.get(name)
      if (value) out.set(name, value)
    }
    return new NextResponse(upstream.body, { status: 200, headers: out })
  } catch (error) {
    console.error('[CP file proxy]', path, error instanceof Error ? error.message : error)
    return NextResponse.json({ message: 'Could not fetch the file' }, { status: 502 })
  }
}
