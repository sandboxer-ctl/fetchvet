export interface Env { DB: D1Database; FILES: R2Bucket; APP_ENV: string }
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
export default { async fetch(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url)
  if (url.pathname === '/api/health') return json({ ok: true, app: 'fetchvet', environment: env.APP_ENV })
  if (url.pathname === '/api/visits' && request.method === 'GET') {
    const rows = await env.DB.prepare('SELECT id, patient_name, species, client_name, status, urgency, created_at FROM visits ORDER BY created_at DESC LIMIT 100').all()
    return json({ visits: rows.results })
  }
  if (url.pathname === '/api/visits' && request.method === 'POST') {
    const body = await request.json<Record<string, unknown>>()
    const required = ['patient_name', 'species', 'client_name']
    if (required.some(key => typeof body[key] !== 'string' || !(body[key] as string).trim())) return json({ error: 'patient_name, species, and client_name are required' }, 400)
    const id = crypto.randomUUID()
    await env.DB.prepare('INSERT INTO visits (id, patient_name, species, client_name, status, urgency) VALUES (?, ?, ?, ?, ?, ?)').bind(id, body.patient_name, body.species, body.client_name, 'Waiting', 'Not assessed').run()
    return json({ id }, 201)
  }
  return json({ error: 'Not found' }, 404)
} }
