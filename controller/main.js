import { connect, defaults, esc, room, THEMES } from './sync.js'
const app = document.getElementById('app'), dlg = document.getElementById('dlg')
const COL = ['#F5C76B', '#F29B7E', '#6AA6E8', '#9b4a86']
let S, sel, status = 'Menghubungkan', timer, timerKey = '', armed, drag
const api = connect(s => { S = s; if (!s.slides.some(x => x.id === sel)) sel = s.slides[0]?.id; autoHide(); render() }, s => { status = s; render() }, true)
const idx = id => S.slides.findIndex(x => x.id === id)
const order = l => l.map((x, i) => ({ ...x, sort_order: i }))
const save = l => api.saveSlides(order(l))
const patch = p => api.saveRoom({ ...p, transition_version: Math.max(Date.now(), S.room.transition_version + 1) })
const show = (id = sel) => id && (sel = id, patch({ active_slide_id: id, is_visible: true }))
const hide = () => patch({ is_visible: false })
const move = d => { const x = S.slides[Math.max(0, Math.min(S.slides.length - 1, idx(sel) + d))]; if (x) { sel = x.id; render(); app.querySelector('.li.sel')?.scrollIntoView({ block: 'nearest' }) } }
function autoHide() {
  const r = S.room, k = r.is_visible && r.auto_hide_seconds ? r.active_slide_id + ':' + r.auto_hide_seconds : ''
  if (k === timerKey) return
  timerKey = k; clearTimeout(timer)
  if (k) timer = setTimeout(hide, r.auto_hide_seconds * 1000)
}
const btn = (a, label, cls = '') => `<button data-a="${a}" class="${cls}">${label}</button>`
function render() {
  if (!S) return
  const r = S.room, live = r.is_visible && S.slides[idx(r.active_slide_id)], next = S.slides[idx(live ? live.id : sel) + 1], cur = S.slides[idx(sel)]
  app.innerHTML = `<header><div class="row"><b class="grow">Christmas Broadcast Control</b>${btn('settings', 'Pengaturan')}</div>
<small>${status}, room ${esc(room)}</small>
<div class="row"><button class="${live ? 'on' : ''}">${live ? 'ON AIR' : 'STANDBY'}</button><span class="grow">${esc(live?.title || 'Grafis disembunyikan')}</span></div>
<div id="bar"></div><small>Terpilih: ${esc(cur?.title)}${cur?.subtitle ? ', ' + esc(cur.subtitle) : ''}</small>
<div class="row">${btn('prev', 'PREV')}${btn('show', 'SHOW / UPDATE', 'on grow')}${btn('hide', 'HIDE', 'grow')}${btn('nextsel', 'NEXT')}</div>
<div class="row">${btn('left', 'Kiri Bawah', 'grow ' + (r.global_position === 'left' ? 'sel' : ''))}${btn('center', 'Tengah Bawah', 'grow ' + (r.global_position === 'center' ? 'sel' : ''))}
<select id="auto" aria-label="Auto-hide">${[0, 5, 8, 10, 15].map(v => `<option value="${v}" ${v === r.auto_hide_seconds ? 'selected' : ''}>Auto ${v ? v + 'd' : 'OFF'}</option>`).join('')}</select></div>
<div class="row">${btn('add', '+ Tambah Custom', 'grow')}</div></header>` +
    S.slides.map((x, i) => `<div class="li ${x.id === sel ? 'sel' : ''} ${x === live ? 'live' : ''}" draggable="true" data-id="${x.id}" style="border-left-color:${COL[THEMES.indexOf(x.theme)]}"><b>${i + 1}</b><div style="flex:1;min-width:0">${esc(x.title)} <small>${x.slide_type === 'full' ? 'FULL' : 'LT'}${x.position_override !== 'global' ? ', ' + x.position_override : ''}${x === live ? ', ON AIR' : x === next ? ', NEXT' : ''}<br>${esc(x.subtitle)}</small>
<div class="row">${btn('play', '▶')}${btn('edit', 'Edit')}${btn('dup', 'Duplikat')}${btn('up', '↑')}${btn('down', '↓')}${btn('del', armed === x.id ? 'Yakin?' : 'Hapus')}</div></div></div>`).join('')
  if (live && r.auto_hide_seconds) document.getElementById('bar').animate([{ width: '100%' }, { width: '0%' }], r.auto_hide_seconds * 1000).currentTime = Math.max(0, Date.now() - r.transition_version)
}
const opts = (list, v) => list.map(([a, b]) => `<option value="${a}" ${a === v ? 'selected' : ''}>${b}</option>`).join('')
function form(x) {
  dlg.innerHTML = `<form method="dialog"><input name="title" required placeholder="Judul utama" value="${esc(x?.title)}"><input name="subtitle" placeholder="Subjudul / ayat / pembicara" value="${esc(x?.subtitle)}">
<select name="slide_type">${opts([['lower_third', 'Lower Third'], ['full', 'Full Screen']], x?.slide_type)}</select>
<select name="position_override">${opts([['global', 'Ikuti Global'], ['left', 'Pojok Kiri Bawah'], ['center', 'Tengah Bawah']], x?.position_override)}</select>
<select name="theme">${opts(THEMES.map(t => [t, t]), x?.theme)}</select>
${x ? '' : `<select name="where">${opts([['end', 'Di paling akhir'], ['start', 'Di awal'], ['before', 'Sebelum slide terpilih'], ['after', 'Setelah slide terpilih'], ['nth', 'Di urutan ke-N']], 'end')}</select><input name="nth" type="number" min="1" placeholder="N (untuk urutan ke-N)">`}
<div class="row"><button>Simpan</button><button value="x" formnovalidate>Batal</button></div></form>`
  dlg.querySelector('form').onsubmit = e => {
    if (e.submitter.value === 'x') return
    const { where, nth, ...v } = Object.fromEntries(new FormData(e.target)), l = [...S.slides]
    if (x) l[idx(x.id)] = { ...x, ...v }
    else {
      const i = idx(sel), at = { end: l.length, start: 0, before: Math.max(i, 0), after: i + 1, nth: (+nth || l.length + 1) - 1 }[where]
      sel = crypto.randomUUID(); l.splice(at, 0, { ...v, id: sel, room_id: room, is_custom: true })
    }
    save(l)
  }
  dlg.showModal()
}
function settings() {
  const r = S.room
  dlg.innerHTML = `<form method="dialog"><label>Room ID<input id="rid" value="${esc(room)}"></label><label><input type="checkbox" id="br" ${r.show_branding ? 'checked' : ''}> Tampilkan branding</label><input id="bt" value="${esc(r.branding_text)}">
<div class="row"><button type="button" id="ex">Export JSON</button></div><label>Import JSON<input type="file" id="im" accept=".json"></label>
<div class="row"><button type="button" id="rs">Reset 19 Default</button></div><div class="row"><button id="ok">Simpan</button><button>Tutup</button></div></form>`
  const $ = s => dlg.querySelector(s)
  $('#ok').onclick = () => {
    const id = $('#rid').value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '')
    patch({ show_branding: $('#br').checked, branding_text: $('#bt').value })
    if (id && id !== room) setTimeout(() => location.search = '?room=' + id, 500)
  }
  $('#ex').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S.slides, null, 2)])); a.download = `rundown-${room}.json`; a.click() }
  $('#im').onchange = async e => {
    try {
      const l = JSON.parse(await e.target.files[0].text())
      const clean = l.map(x => {
        if (!x.title || !THEMES.includes(x.theme)) throw 0
        return { id: crypto.randomUUID(), room_id: room, title: String(x.title), subtitle: String(x.subtitle || ''), theme: x.theme, slide_type: x.slide_type === 'full' ? 'full' : 'lower_third', position_override: ['left', 'center'].includes(x.position_override) ? x.position_override : 'global', is_custom: !!x.is_custom }
      })
      await hide(); await save(clean); dlg.close()
    } catch { e.target.value = ''; e.target.parentNode.firstChild.textContent = 'Import gagal, periksa file atau koneksi ' }
  }
  $('#rs').onclick = async e => { if (e.target.textContent !== 'Klik lagi untuk reset') return e.target.textContent = 'Klik lagi untuk reset'; await hide(); await save(defaults()); dlg.close() }
  dlg.showModal()
}
app.addEventListener('click', e => {
  const a = e.target.closest('[data-a]')?.dataset.a, id = e.target.closest('[data-id]')?.dataset.id
  if (!a) { if (id && sel !== id) { sel = id; render() } return }
  e.target.blur()
  const l = [...S.slides], i = idx(id)
  if (a === 'del') { if (armed !== id) { armed = id; render(); setTimeout(() => { armed = null; render() }, 3000) } else { if (S.room.active_slide_id === id) hide(); l.splice(i, 1); save(l) } return }
  if (a === 'up' || a === 'down') { const j = i + (a === 'up' ? -1 : 1); if (l[j]) { [l[i], l[j]] = [l[j], l[i]]; save(l) } return }
  if (a === 'dup') { l.splice(i + 1, 0, { ...l[i], id: crypto.randomUUID(), is_custom: true }); return save(l) }
  ;({ prev: () => move(-1), nextsel: () => move(1), show: () => show(), play: () => show(id), hide, edit: () => form(l[i]), add: () => form(), settings, left: () => patch({ global_position: 'left' }), center: () => patch({ global_position: 'center' }) })[a]?.()
})
let lastId, lastT = 0
app.addEventListener('click', e => { const id = e.target.closest('[data-id]')?.dataset.id; if (!id || e.target.closest('button')) return; if (id === lastId && e.timeStamp - lastT < 400) show(id); lastId = id; lastT = e.timeStamp }, true)
app.addEventListener('change', e => e.target.id === 'auto' && patch({ auto_hide_seconds: +e.target.value }))
app.addEventListener('dragstart', e => { drag = e.target.dataset.id; e.dataTransfer.setData('text', drag) })
app.addEventListener('dragover', e => e.preventDefault())
app.addEventListener('drop', e => {
  e.preventDefault()
  const id = e.target.closest('[data-id]')?.dataset.id
  if (!id || !drag || id === drag) return
  const l = [...S.slides], to = idx(id), [x] = l.splice(idx(drag), 1)
  l.splice(to, 0, x); drag = null; save(l)
})
addEventListener('keydown', e => {
  if (!S || dlg.open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return
  const f = { ArrowUp: () => move(-1), ArrowLeft: () => move(-1), ArrowDown: () => move(1), ArrowRight: () => move(1), Enter: () => show(), ' ': () => show(), Escape: hide }[e.key]
  if (f) { e.preventDefault(); if (!e.repeat) f() }
})
