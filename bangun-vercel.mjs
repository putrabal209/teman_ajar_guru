// Dijalankan otomatis oleh Vercel: menyalin situs ke public/ dan mengisi konfig.json dari Environment Variables.
// Kunci yang ditulis ke konfig.json adalah kunci publik (publishable/anon). Kunci rahasia ditolak.
import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
const E = process.env, KELUAR = 'public';
const LEWATI = new Set([KELUAR, 'node_modules', 'source-backup', 'deployment', 'supabase', 'bangun-vercel.mjs', 'vercel.json', 'package.json', 'package-lock.json', '_headers']);
const gagal = m => { console.error('\nGAGAL: ' + m + '\n'); process.exit(1); };
const pilih = (...n) => n.map(k => (E[k] || '').trim()).find(Boolean) || '';

let url = pilih('SUPABASE_URL', 'NEXT_PUBLIC_SUPABASE_URL', 'VITE_SUPABASE_URL').replace(/\/+$/, '').replace(/\/rest\/v1$/, '');
let kunci = pilih('SUPABASE_PUBLISHABLE_KEY', 'SUPABASE_ANON_KEY', 'NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'NEXT_PUBLIC_SUPABASE_ANON_KEY');
if (!url && !kunci) { const k = JSON.parse(await readFile('konfig.json', 'utf8').catch(() => '{}')); url = k.supabaseUrl || ''; kunci = k.supabaseKey || ''; }
if (!!url !== !!kunci) gagal('SUPABASE_URL dan SUPABASE_PUBLISHABLE_KEY harus diisi keduanya.');
if (url && !/^https:\/\/[^\s/]+$/.test(url)) gagal('SUPABASE_URL harus seperti https://xxxx.supabase.co');
if (/^sb_secret_/.test(kunci)) gagal('Yang dimasukkan adalah kunci rahasia (sb_secret_). Pakai kunci publishable, lalu ganti kunci rahasia itu di Supabase.');
if (kunci.split('.').length === 3) { let r; try { r = JSON.parse(Buffer.from(kunci.split('.')[1], 'base64url')).role; } catch { gagal('Kunci tidak dapat dibaca.'); } if (r !== 'anon') gagal(`Kunci berperan "${r}" tidak boleh dipakai di browser. Pakai kunci publishable atau anon.`); }
else if (kunci && !/^sb_publishable_/.test(kunci)) gagal('Kunci tidak dikenal. Harus diawali sb_publishable_ .');

await rm(KELUAR, { recursive: true, force: true }); await mkdir(KELUAR);
for (const n of await readdir('.')) if (!LEWATI.has(n) && !n.endsWith('.md') && !(n.startsWith('.') && n !== '.nojekyll')) await cp(n, `${KELUAR}/${n}`, { recursive: true });
await writeFile(`${KELUAR}/konfig.json`, JSON.stringify({ supabaseUrl: url, supabaseKey: kunci }));
console.log(url ? `Katalog online terhubung ke ${url}` : 'Supabase belum diisi: portal berjalan tanpa katalog online.');
