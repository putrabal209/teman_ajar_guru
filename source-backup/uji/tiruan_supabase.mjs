// Peniru Supabase untuk uji: PostgreSQL ASLI (RLS, pemicu, izin sungguhan) + lapisan HTTP/WebSocket kecil yang meniru PostgREST, Auth, Storage, Realtime.
import http from 'node:http'; import crypto from 'node:crypto'; import { createRequire } from 'node:module';
const rq = createRequire(new URL('../npm/x.js', import.meta.url)), pg = rq('pg'), { WebSocketServer } = rq('ws');
pg.types.setTypeParser(1184, s => s.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')); pg.types.setTypeParser(20, Number); /* seperti PostgREST: mikrodetik dipertahankan */
const PORT = +process.argv[2] || 8130, pool = new pg.Pool({ host: '/tmp/pgta', port: 5499, user: 'postgres', database: 'ta', max: 10 }), RAHASIA = 'uji', b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), isiBerkas = new Map(), Q = s => '"' + s.replace(/"/g, '""') + '"';
const jwt = c => { const h = b64({ alg: 'HS256', typ: 'JWT' }) + '.' + b64(c); return h + '.' + crypto.createHmac('sha256', RAHASIA).update(h).digest('base64url'); };
const baca = t => { try { const [a, b, s] = t.split('.'); if (crypto.createHmac('sha256', RAHASIA).update(a + '.' + b).digest('base64url') !== s) return null; return JSON.parse(Buffer.from(b, 'base64url')); } catch { return null; } };
const sebagai = async (req, fn) => { const t = (req.headers.authorization || '').replace('Bearer ', ''), k = baca(t), c = await pool.connect(); try { await c.query('begin'); await c.query("select set_config('request.jwt.claims',$1,true)", [JSON.stringify(k || { role: 'anon' })]); await c.query('set local role ' + (k ? 'authenticated' : 'anon')); const r = await fn(c, k); await c.query('commit'); return r; } catch (e) { await c.query('rollback'); throw e; } finally { c.release(); } };
let mati = false;
const srv = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x'), H = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*,authorization,apikey,content-type,prefer,x-client-info,x-upsert,accept-profile,content-profile,x-supabase-api-version,x-retry-count,cache-control', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }, kirim = (s, b) => { res.writeHead(s, { ...H, 'content-type': 'application/json' }); res.end(b === undefined ? '' : JSON.stringify(b)); };
  if (req.method === 'OPTIONS') { res.writeHead(200, H); return res.end(); }
  if (u.pathname === '/_mati') { mati = u.searchParams.get('v') === '1'; return kirim(200, mati); } if (mati) return req.socket.destroy();
  const bag = []; for await (const x of req) bag.push(x); const body = Buffer.concat(bag);
  try {
    let m;
    if (u.pathname === '/auth/v1/token') { const b = JSON.parse(body), r = await pool.query('select id,email,sandi from auth.users where email=$1', [b.email]); if (!r.rows[0] || r.rows[0].sandi !== b.password) return kirim(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }); const x = Math.floor(Date.now() / 1000) + 3600, U = { id: r.rows[0].id, aud: 'authenticated', role: 'authenticated', email: b.email, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() }; return kirim(200, { access_token: jwt({ sub: U.id, role: 'authenticated', email: b.email, exp: x }), token_type: 'bearer', expires_in: 3600, expires_at: x, refresh_token: 'r', user: U }); }
    if (u.pathname === '/auth/v1/logout') { res.writeHead(204, H); return res.end(); }
    if (u.pathname === '/auth/v1/user' && req.method === 'PUT') { const k = baca((req.headers.authorization || '').slice(7)); if (!k) return kirim(401, { msg: 'JWT' }); await pool.query('update auth.users set sandi=$1 where id=$2', [JSON.parse(body).password, k.sub]); return kirim(200, { id: k.sub, email: k.email }); }
    if (m = u.pathname.match(/^\/rest\/v1\/rpc\/(\w+)$/)) return kirim(200, await sebagai(req, async c => (await c.query(`select public.${Q(m[1])}() v`)).rows[0].v));
    if (m = u.pathname.match(/^\/rest\/v1\/(\w+)$/)) {
      const T = 'public.' + Q(m[1]), P = u.searchParams, val = [], w = [], sel = (P.get('select') || '*').split(',').map(x => x === '*' ? '*' : Q(x)).join(',');
      for (const [k, v] of P) if (!['select', 'order', 'limit', 'offset', 'columns', 'on_conflict'].includes(k)) { const [, o, x] = v.match(/^(eq|neq)\.(.*)$/s); val.push(x); w.push(`${Q(k)} ${o === 'eq' ? '=' : '<>'} $${val.length}`); }
      const W = w.length ? ' where ' + w.join(' and ') : ''; let sql;
      if (req.method === 'GET') sql = `select ${sel} from ${T}${W}${P.get('order') ? ' order by ' + P.get('order').split(',').map(x => { const [c, d] = x.split('.'); return Q(c) + (d === 'desc' ? ' desc' : ''); }).join(',') : ''}${P.get('limit') ? ' limit ' + +P.get('limit') : ''}${P.get('offset') ? ' offset ' + +P.get('offset') : ''}`;
      const ret = P.has('select') ? ' returning ' + sel : '';
      if (req.method === 'POST') { const o = [].concat(JSON.parse(body)), k = Object.keys(o[0]); sql = `insert into ${T}(${k.map(Q)}) values ${o.map(r => '(' + k.map(c => { val.push(r[c]); return '$' + val.length; }) + ')')}${ret}`; }
      if (req.method === 'PATCH') { const o = JSON.parse(body); sql = `update ${T} set ${Object.keys(o).map(c => { val.push(o[c]); return Q(c) + '=$' + val.length; })}${W}${ret}`; }
      if (req.method === 'DELETE') sql = `delete from ${T}${W}${ret}`;
      const r = await sebagai(req, c => c.query(sql, val)); if (/pgrst\.object/.test(req.headers.accept || '')) return r.rows.length === 1 ? kirim(200, r.rows[0]) : kirim(406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned' }); return kirim(req.method === 'POST' ? 201 : 200, r.rows);
    }
    if (m = u.pathname.match(/^\/storage\/v1\/object\/(?:authenticated\/|public\/)?([\w-]+)(?:\/(.+))?$/)) {
      const [, B, n0] = m, n = n0 && decodeURIComponent(n0);
      if (req.method === 'POST' || req.method === 'PUT') { let f = body, tipe = req.headers['content-type'] || ''; if (tipe.startsWith('multipart')) { const d = await new Response(body, { headers: { 'content-type': tipe } }).formData(), x = [...d.values()].find(v => typeof v !== 'string'); f = Buffer.from(await x.arrayBuffer()); tipe = x.type; }
        const b = (await pool.query('select * from storage.buckets where id=$1', [B])).rows[0]; if (f.length > b.file_size_limit) return kirim(400, { statusCode: '413', error: 'Payload too large', message: 'The object exceeded the maximum allowed size' }); if (!b.allowed_mime_types.includes(tipe)) return kirim(400, { statusCode: '415', error: 'invalid_mime_type', message: `mime type ${tipe} is not supported` });
        await sebagai(req, c => c.query('insert into storage.objects(bucket_id,name) values($1,$2)' + (req.headers['x-upsert'] === 'true' ? ' on conflict(bucket_id,name) do update set updated_at=now()' : ''), [B, n])); isiBerkas.set(B + '/' + n, f); return kirim(200, { Key: B + '/' + n, Id: 'x' }); }
      if (req.method === 'GET') { const r = await sebagai(req, c => c.query('select 1 from storage.objects where bucket_id=$1 and name=$2', [B, n])); if (!r.rowCount) return kirim(400, { statusCode: '404', error: 'not_found', message: 'Object not found' }); res.writeHead(200, { ...H, 'content-type': 'application/zip' }); return res.end(isiBerkas.get(B + '/' + n)); }
      if (req.method === 'DELETE') { const p = JSON.parse(body).prefixes, r = await sebagai(req, c => c.query('delete from storage.objects where bucket_id=$1 and name=any($2) returning name', [B, p])); r.rows.forEach(x => isiBerkas.delete(B + '/' + x.name)); return kirim(200, r.rows); }
    }
    kirim(404, { message: 'tidak ada: ' + req.method + ' ' + req.url });
  } catch (e) { kirim(e.code === '42501' ? 403 : e.code?.startsWith('23') ? 409 : 400, { code: e.code, message: e.message, details: e.detail || null, hint: null }); }
});
const wss = new WebSocketServer({ server: srv }), ikut = new Set();
wss.on('connection', w => { w.on('message', d => { const p = JSON.parse(d), v2 = Array.isArray(p), [jr, ref, topic, event, payload] = v2 ? p : [p.join_ref, p.ref, p.topic, p.event, p.payload], k = (e, pl, r = null) => w.send(JSON.stringify(v2 ? [jr, r, topic, e, pl] : { join_ref: jr, ref: r, topic, event: e, payload: pl }));
  if (event === 'phx_join') { const l = (payload.config?.postgres_changes || []).map((x, i) => ({ id: i + 1, ...x })); k('phx_reply', { status: 'ok', response: { postgres_changes: l } }, ref); k('system', { status: 'ok', extension: 'postgres_changes', message: 'Subscribed to PostgreSQL', channel: 'katalog' }); const f = rec => k('postgres_changes', { ids: l.map(x => x.id), data: { type: 'UPDATE', schema: 'public', table: 'catalog_state', commit_timestamp: new Date().toISOString(), columns: [{ name: 'id', type: 'int2' }, { name: 'version', type: 'int8' }], record: rec, old_record: { id: 1 }, errors: null } }); ikut.add(f); w.on('close', () => ikut.delete(f)); }
  else k('phx_reply', { status: 'ok', response: {} }, ref); }); });
const L = new pg.Client({ host: '/tmp/pgta', port: 5499, user: 'postgres', database: 'ta' }); await L.connect(); await L.query('listen katalog'); L.on('notification', n => ikut.forEach(f => f({ id: 1, version: +n.payload })));
srv.listen(PORT, () => console.log('siap'));
