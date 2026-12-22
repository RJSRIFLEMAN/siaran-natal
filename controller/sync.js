import { createClient } from '@supabase/supabase-js'
export const room = new URLSearchParams(location.search).get('room') || 'natal-utama'
const { VITE_SUPABASE_URL: U, VITE_SUPABASE_ANON_KEY: K } = import.meta.env
const sb = U && K ? createClient(U, K) : null
export const THEMES = ['star-gold', 'candle-coral', 'sapphire-silver', 'incense-plum']
const HEN = 'Menyiapkan hati dalam hadirat-Nya'
const D = 'Warta Lisan:2|Saat Hening*3|Penyalaan Lilin Kristus:1|Lonceng:0|Votum:0|Amin - Amin - Amin:0|Salam:2|Kata Pembuka:2|Fragmen:2|Doa Epiklesis:3|Bacaan Alkitab:0:Lukas 2:1-14|KHOTBAH:0|Saat Hening*3|PENGAKUAN IMAN RASULI:2|PENYALAAN LILIN:1|Doa Syafaat:3|PENGUTUSAN:0|BERKAT:0|Saat Hening*3'
export const defaults = () => D.split('|').map((x, i) => {
  const full = x.includes('*'), [title, t, ...s] = x.split(/[:*]/)
  return { id: crypto.randomUUID(), room_id: room, sort_order: i, title, subtitle: full ? HEN : s.join(':'), slide_type: full ? 'full' : 'lower_third', position_override: 'global', theme: THEMES[t], is_custom: false }
})
const base = { room_id: room, active_slide_id: null, is_visible: false, global_position: 'left', auto_hide_seconds: 0, show_branding: false, branding_text: 'GKI Jatimurni', transition_version: 0 }
export const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)

export function connect(onState, onStatus, seed) {
  const S = { room: base, slides: [] }
  const emit = () => onState(S)
  const applyRoom = r => { if (r && r.transition_version >= S.room.transition_version) { S.room = r; emit() } }
  if (!sb) {
    const key = 'natal:' + room, bc = new BroadcastChannel(key)
    const store = () => { localStorage.setItem(key, JSON.stringify(S)); bc.postMessage(S) }
    bc.onmessage = e => { Object.assign(S, e.data); emit() }
    try { Object.assign(S, JSON.parse(localStorage.getItem(key))) } catch {}
    if (!S.slides.length && seed) { S.slides = defaults(); store() }
    setTimeout(() => { onStatus('Lokal'); emit() })
    return { async saveRoom(p) { S.room = { ...S.room, ...p }; store(); emit() }, async saveSlides(l) { S.slides = l; store(); emit() } }
  }
  const must = async q => { const { data, error } = await q; if (error) { onStatus('Offline'); console.error(error); throw error } return data }
  const load = async () => {
    let r = await must(sb.from('broadcast_rooms').select().eq('room_id', room).maybeSingle())
    if (!r && seed) {
      await must(sb.from('broadcast_rooms').upsert(base)); await must(sb.from('slides').insert(defaults())); r = base
    }
    S.slides = await must(sb.from('slides').select().eq('room_id', room).order('sort_order'))
    if (r && r.transition_version >= S.room.transition_version) S.room = r
    emit()
  }
  let t
  const later = () => { clearTimeout(t); t = setTimeout(load, 150) }
  const ch = sb.channel('room:' + room)
    .on('broadcast', { event: 'room' }, m => applyRoom(m.payload))
    .on('broadcast', { event: 'slides' }, later)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'broadcast_rooms', filter: 'room_id=eq.' + room }, m => applyRoom(m.new))
    // event DELETE tidak bisa difilter Supabase, jadi muat ulang pada setiap perubahan
    .on('postgres_changes', { event: '*', schema: 'public', table: 'slides' }, later)
    .subscribe(s => { if (s === 'SUBSCRIBED') { onStatus('Connected'); load() } else onStatus(s === 'CLOSED' ? 'Offline' : 'Reconnecting') })
  addEventListener('offline', () => onStatus('Offline'))
  addEventListener('online', () => { onStatus('Reconnecting'); load().then(() => onStatus('Connected')) })
  const send = (event, payload) => ch.send({ type: 'broadcast', event, payload })
  return {
    async saveRoom(p) { S.room = { ...S.room, ...p }; emit(); send('room', S.room); await must(sb.from('broadcast_rooms').upsert({ ...S.room, updated_at: new Date().toISOString() })) },
    async saveSlides(list) {
      const gone = S.slides.filter(a => !list.some(b => b.id === a.id)).map(a => a.id)
      S.slides = list; emit()
      if (list.length) await must(sb.from('slides').upsert(list))
      if (gone.length) await must(sb.from('slides').delete().in('id', gone))
      send('slides', {})
    }
  }
}
