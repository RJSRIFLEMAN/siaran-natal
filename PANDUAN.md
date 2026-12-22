# Uji lokal (tanpa Supabase)
Terminal 1: `cd display && npm install && npm run dev`
Terminal 2: `cd controller && npm install && npm run dev`
Buka http://localhost:5173/ dan http://localhost:5173/display/ di browser yang sama.

# Supabase
1. Buat proyek di supabase.com.
2. SQL Editor: tempel `supabase/schema.sql`, Run (sekali saja).
3. Project Settings > API: salin Project URL dan anon key.
4. Sehari sebelum dan sebelum ibadah, pastikan proyek tidak Paused.

# Vercel (dua proyek dari satu repo)
- Root Directory: `controller` (proyek 1) dan `display` (proyek 2)
- Framework: Vite, Build: `npm run build`, Output: `dist`
- Skrip `dev` dan `build` memakai mode Vite `example`, jadi `.env.example` di masing-masing folder aplikasi dibaca otomatis; variabel Vercel tidak wajib.
- `VITE_*` akan masuk ke JavaScript publik. Gunakan hanya anon/publishable key, jangan pernah `service_role`.
- Setelah perubahan di-push, deploy ulang kedua proyek Vercel.
- Jangan commit `node_modules`; Vercel memasang dependensi dari `package-lock.json`.
- Jika build masih gagal setelah perubahan ini, redeploy dengan cache build dibersihkan.

# OBS
- Sources > + > Browser: URL display, 1920 x 1080, matikan "Shutdown source when not visible".
- Docks > Custom Browser Docks: URL controller.
- Room default: gunakan `natal-utama` pada kedua URL. Room lain: tambahkan `?room=natal2026` pada KEDUA URL.
