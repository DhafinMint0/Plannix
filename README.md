# Plannix
Task Manager, Daily Planner, Schedule, dan Productivity Tracker.

Manajemen tugas kelompok dengan graf dependensi, jalur kritis (CPM), dan papan status.

Jalankan: `node server.js` lalu buka http://localhost:3000 (butuh Node.js 16+, tanpa npm install).

API: GET /api/state, POST /api/tasks, PATCH|DELETE /api/tasks/:id, POST|DELETE /api/deps. Data tersimpan di data.json.

| Materi | Di versi web |
|---|---|
| Interfaces | Kontrak REST API antara frontend dan backend |
| Design patterns | Observer: respons PATCH memuat tugas yang baru terbuka, ditampilkan sebagai notifikasi |
| Lifecycle | Status todo/doing/done/blocked, divalidasi server (tidak bisa mulai bila dependensi belum selesai) |
| Graf | Adjacency via deps, DFS pencegah siklus, Kahn topological sort, CPM forward/backward pass |
