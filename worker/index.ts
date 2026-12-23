export interface Env { DB: D1Database; FILES: R2Bucket; APP_ENV: string }

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url)
    if (request.method === 'GET' && url.pathname === '/api/health') {
      return json({ ok: true, app: 'fetchvet', environment: env.APP_ENV })
    }

    // Clinical endpoints are deliberately disabled until verified authentication,
    // role-based authorization, audit logging, and request validation are in place.
    if (url.pathname.startsWith('/api/')) {
      return json({ error: 'Clinical API is not enabled in this build.' }, 503)
    }

    return json({ error: 'Not found' }, 404)
  },
}
