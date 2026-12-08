// Plannix - backend tanpa dependensi (Node.js >= 16). Jalankan: node server.js
const http = require('http'), fs = require('fs'), path = require('path');
const DB = path.join(__dirname, 'data.json'), PUB = path.join(__dirname, 'public'), PORT = process.env.PORT || 3000;
const STATUS = ['todo', 'doing', 'done', 'blocked'];

const seed = () => ({ n: 6, tasks: [
  { id: 't1', title: 'Setup struktur proyek', assignee: 'Alice', days: 2, status: 'todo', deps: [] },
  { id: 't2', title: 'Implementasi database', assignee: 'Bob', days: 3, status: 'todo', deps: ['t1'] },
  { id: 't3', title: 'Implementasi backend API', assignee: 'Charlie', days: 5, status: 'todo', deps: ['t2'] },
  { id: 't4', title: 'Implementasi frontend', assignee: 'Diana', days: 4, status: 'todo', deps: ['t2'] },
  { id: 't5', title: 'Testing & deployment', assignee: 'Eve', days: 3, status: 'todo', deps: ['t3', 't4'] }] });
let db; try { db = JSON.parse(fs.readFileSync(DB)); } catch { db = seed(); }
const save = () => fs.writeFileSync(DB, JSON.stringify(db, null, 1));
const find = id => db.tasks.find(t => t.id === id);
const ready = t => t.deps.every(d => find(d).status === 'done');
const fail = (c, m) => { throw { c, m }; };
const reaches = (a, b) => a === b || find(a).deps.some(d => reaches(d, b)); // a bergantung (transitif) pada b?

// Jalur kritis (CPM): topological sort (Kahn) + forward/backward pass
function state() {
  const succ = {}, ind = {}, info = {}; let end = 0;
  db.tasks.forEach(t => { succ[t.id] = []; ind[t.id] = t.deps.length; });
  db.tasks.forEach(t => t.deps.forEach(d => succ[d].push(t.id)));
  const q = db.tasks.filter(t => !ind[t.id]).map(t => t.id), ord = [];
  while (q.length) { const i = q.shift(); ord.push(i); succ[i].forEach(s => --ind[s] || q.push(s)); }
  ord.forEach(i => { const t = find(i), es = Math.max(0, ...t.deps.map(d => info[d].ef)); info[i] = { es, ef: es + t.days }; end = Math.max(end, info[i].ef); });
  [...ord].reverse().forEach(i => { const lf = Math.min(end, ...succ[i].map(s => info[s].ls)); info[i].ls = lf - find(i).days; info[i].slack = info[i].ls - info[i].es; info[i].critical = !info[i].slack; });
  const done = db.tasks.filter(t => t.status === 'done').length;
  return { end, done, tasks: db.tasks.map(t => ({ ...t, canStart: ready(t), ...info[t.id] })) };
}

const routes = [
  ['GET', /^\/api\/state$/, () => ({})],
  ['POST', /^\/api\/tasks$/, (m, b) => {
    const title = String(b.title || '').trim().slice(0, 80), days = parseInt(b.days, 10);
    if (!title) fail(400, 'Judul tugas wajib diisi.');
    if (!(days >= 1 && days <= 60)) fail(400, 'Estimasi harus 1-60 hari.');
    db.tasks.push({ id: 't' + db.n++, title, assignee: String(b.assignee || '').trim().slice(0, 40) || 'Belum ditugaskan', days, status: 'todo', deps: [] });
    return { selected: db.tasks[db.tasks.length - 1].id };
  }],
  ['PATCH', /^\/api\/tasks\/(\w+)$/, (m, b) => {
    const t = find(m[1]) || fail(404, 'Tugas tidak ditemukan.');
    const title = b.title === undefined ? undefined : String(b.title).trim().slice(0, 80);
    const days = b.days === undefined ? undefined : parseInt(b.days, 10);
    if (title !== undefined && !title) fail(400, 'Judul tugas wajib diisi.');
    if (days !== undefined && !(days >= 1 && days <= 60)) fail(400, 'Estimasi harus 1-60 hari.');
    if (b.status !== undefined && !STATUS.includes(b.status)) fail(400, 'Status tidak valid.');
    if (b.status !== undefined && (b.status === 'doing' || b.status === 'done') && !ready(t))
      fail(409, 'Selesaikan dulu: ' + t.deps.map(find).filter(d => d.status !== 'done').map(d => d.title).join(', '));
    if (title !== undefined) t.title = title;
    if (days !== undefined) t.days = days;
    if (b.assignee !== undefined) t.assignee = String(b.assignee).trim().slice(0, 40) || 'Belum ditugaskan';
    if (b.status === undefined) return;
    t.status = b.status;
    if (b.status !== 'done') return;
    const unlocked = db.tasks.filter(x => x.status === 'todo' && x.deps.includes(t.id) && ready(x)).map(x => x.title);
    return { unlocked };
  }],
  ['DELETE', /^\/api\/tasks\/(\w+)$/, m => {
    find(m[1]) || fail(404, 'Tugas tidak ditemukan.');
    db.tasks = db.tasks.filter(t => t.id !== m[1]);
    db.tasks.forEach(t => (t.deps = t.deps.filter(d => d !== m[1])));
  }],
  ['POST', /^\/api\/deps$/, (m, b) => {
    const t = find(b.task), d = find(b.dependsOn);
    if (!t || !d) fail(404, 'Tugas tidak ditemukan.');
    if (t.deps.includes(d.id)) fail(409, 'Dependensi sudah ada.');
    if (reaches(d.id, t.id)) fail(409, `Ditolak: membuat lingkaran "${t.title}" → ... → "${d.title}" → "${t.title}".`);
    t.deps.push(d.id);
  }],
  ['DELETE', /^\/api\/deps$/, (m, b) => { const t = find(b.task) || fail(404, 'Tugas tidak ditemukan.'); t.deps = t.deps.filter(d => d !== b.dependsOn); }],
];

http.createServer((req, res) => {
  const url = req.url.split('?')[0]; let raw = '';
  req.on('data', c => (raw += c));
  req.on('end', () => {
    const send = (c, o) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (url.startsWith('/api/')) {
      const r = routes.find(r => r[0] === req.method && r[1].test(url));
      if (!r) return send(404, { error: 'Rute tidak ditemukan.' });
      try {
        const extra = r[2](url.match(r[1]), raw ? JSON.parse(raw) : {}) || {};
        if (req.method !== 'GET') save();
        return send(200, { ...extra, state: state() });
      } catch (e) { return send(e.c || 400, { error: e.m || 'Permintaan tidak valid.' }); }
    }
    const f = path.join(PUB, url === '/' ? 'index.html' : url);
    if (!f.startsWith(PUB) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
}).listen(PORT, () => console.log('Plannix berjalan di http://localhost:' + PORT));
