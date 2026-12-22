import { connect, esc } from './sync.js'
const n = (k, f) => Array.from({ length: k }, (_, i) => f(i)).join('')
const star = (p, R, r, fill) => `<polygon fill="${fill}" points="${n(p * 2, i => { const a = i * Math.PI / p, d = i % 2 ? r : R; return `${d * Math.sin(a)},${-d * Math.cos(a)} ` })}"/>`
const astro = (R, rays) => `<g stroke="var(--a)" opacity=".75">${[1, .93, .55].map(k => `<circle class="draw" pathLength="1" r="${R * k}"/>`).join('')}<g class="spin">${n(rays, i => `<path d="M0 ${R * .55}V${R * (i % 2 ? 1.15 : 1.5)}" transform="rotate(${i * 360 / rays})"/>`)}</g></g>`
const bethlehem = s => `<g class="pulse" style="filter:drop-shadow(0 0 ${s / 4}px var(--a))">${star(8, s, s * .45, 'var(--a)')}${star(4, s * .8, s * .1, '#FFF9EC')}</g>`
const flame = '<path class="pulse" fill="url(#f)" d="M0 -55C35 -10 30 35 0 40C-30 35 -35 -5 0 -55Z"/><radialGradient id="f"><stop stop-color="#FFF9EC"/><stop offset="1" stop-color="#E86F51"/></radialGradient>'
const ribbon = (y, c, w) => `<path class="draw" pathLength="1" stroke="${c}" stroke-width="${w}" opacity=".35" d="M-50 ${y}C400 ${y - 220} 700 ${y + 160} 1100 ${y - 40}S1700 ${y - 200} 1980 ${y - 80}"/>`
const cloud = (x, y) => n(7, i => { const cx = x + (i - 3) * 130, cy = y + Math.abs(i - 3) * (x < 900 ? i : 6 - i) * 14; return `<circle cx="${cx}" cy="${cy}" r="120" fill="#2D1631"/>` + [105, 80, 55].map(r => `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="#d98a86" opacity=".35"/>`).join('') })
const dust = k => n(k, () => `<i style="left:${Math.random() * 100}%;top:${Math.random() * 100}%;animation-delay:-${Math.random() * 4}s;scale:${.4 + Math.random()}"></i>`)

function build({ s, pos, brand }) {
  const el = document.createElement('div'), text = `<h1>${esc(s.title)}</h1>${s.subtitle ? `<p>${esc(s.subtitle)}</p>` : ''}${brand ? `<small>${esc(brand)}</small>` : ''}`
  if (s.slide_type === 'full') {
    el.className = `g full ${s.theme}`
    el.innerHTML = `<svg viewBox="0 0 1920 1080"><g transform="translate(960 330)">${astro(360, 32)}${bethlehem(115)}</g>${ribbon(760, '#9b4a86', 34)}${ribbon(800, '#F29B7E', 5)}${ribbon(520, '#F5C76B', 2)}${cloud(80, 1010)}${cloud(1840, 1010)}</svg>${dust(70)}<div style="position:relative">${text}</div><div class="grain"></div>`
  } else {
    el.className = `g lt ${pos} ${s.theme}`
    el.innerHTML = `<div class="pane"><div class="grain"></div></div><svg class="medal" viewBox="-90 -90 180 180">${astro(56, 16)}${s.theme === 'candle-coral' ? flame : bethlehem(34)}</svg><svg class="rib" viewBox="0 0 1000 80" preserveAspectRatio="none"><path class="draw" pathLength="1" d="M0 50C200 0 350 90 600 45S880 20 1000 40"/></svg>${dust(8)}${text}`
  }
  return el
}
let want = null, shown = null, key = '', busy = false
const wait = ms => new Promise(r => setTimeout(r, ms))
async function run() {
  if (busy) return
  busy = true
  while ((want ? JSON.stringify(want) : '') !== key) {
    if (shown) { const full = shown.classList.contains('full'); shown.classList.add('out'); await wait(full ? 1200 : 600); shown.remove(); shown = null }
    key = want ? JSON.stringify(want) : ''
    if (want) { shown = build(want); document.body.append(shown) }
  }
  busy = false
}
connect(({ room: r, slides }) => {
  const x = r.is_visible && slides.find(a => a.id === r.active_slide_id)
  want = x ? { s: { title: x.title, subtitle: x.subtitle, theme: x.theme, slide_type: x.slide_type }, pos: x.position_override === 'global' ? r.global_position : x.position_override, brand: r.show_branding ? r.branding_text : '' } : null
  run()
}, s => { const e = document.getElementById('st'); e.textContent = s; e.className = s === 'Connected' || s === 'Lokal' ? 'ok' : '' })
