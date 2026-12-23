import { voyage } from './voyage.js'
import { icon } from './home/icons.js'
// The path and foreground mask use the illustration's native coordinates.
const width = 1672, height = 941
const stops = [
  ['flight', 204, 293], ['echo', 521, 293], ['marble', 846, 293],
  ['colors', 1156, 293], ['bridge', 1478, 293], ['water', 1450, 743],
  ['post', 1109, 743], ['raft', 809, 743], ['wind', 495, 743], ['island', 162, 743],
]
const bend = [[1554, 321], [1591, 362], [1581, 399], [1523, 464], [1532, 568], [1480, 679]]
const key = 'mishmash.pawn'
export function rememberIsland(batch, id) {
  try {
    if (id) sessionStorage.setItem(key, batch + '/' + id)
    else sessionStorage.removeItem(key)
  } catch { /* The map also works without storage. */ }
}

export function beaconLinkLabel(phase) {
  if (phase === 'sleeping') return `${icon('amulet')}<span>Pip volá! <small>Signál počká.</small></span>`
  return `${icon('lighthouse')}<span>Domov · ${phase === 'home' ? 'Maják svítí' : 'Tři záblesky'}</span>`
}

export function beaconLink() {
  return `<a class="beacon-link" href="#beacon">${beaconLinkLabel('sleeping')}</a>`
}

export function expeditionLinkLabel(rewards = [], job = null) {
  const raftIcon = `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15h18l-3 4H6Zm8 0V3l8 8h-8M3 21q2 2 5 0 4 2 8 0 3 2 5 0"/></svg>`
  const count = rewards.length
  const sub = job ? 'Tik kreslí' : count === 0 ? 'Ostrovy čekají' : count === 1 ? '1 odměna nalezena' : `${count} odměny nalezeny`
  return `${raftIcon}<span>Expedice · <small>${sub}</small></span>`
}

export function expeditionLink() {
  return `<a class="expedition-link" href="#expedition">${expeditionLinkLabel()}</a>`
}

export function world(root, games, levels, solved, batch, signal, launch) {
  const sites = stops.map(([id, x, y]) => {
    const [, title, goal] = games.find(game => game[0] === id)
    const wins = levels.filter(n => solved.has(id + n)).length
    return { id, title, goal, x, y, wins, next: levels.find(n => !solved.has(id + n)) }
  })
  let current = 0
  try { current = Math.max(0, sites.findIndex(s => sessionStorage.getItem(key) === batch + '/' + s.id)) } catch {}
  const point = ({x, y}) => [x, y]
  const arrow = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>'
  root.innerHTML = `<section class="archipelago" aria-label="Mapa výprav">
    <div class="sea" tabindex="-1"><div class="islands">
      <img class="terrain" src="games/archipelago.webp" alt="" draggable="false">
      <div class="mill"></div>
      <div class="beacon"></div>
      ${[[3,44],[21,47],[41,49],[57,46],[76,47],[95,95],[15,96],[46,97]].map(([x,y], i) =>
        `<i class="glint" style="left:${x}%;top:${y}%;animation-delay:-${i * 1.7}s"></i>`).join('')}
      ${sites.map(({id,title,x,y,wins}, i) => `<button class="stop" type="button" data-game="${id}"
        style="left:${100*x/width}%;top:${100*y/height}%"
        aria-label="${title}, splněno ${wins} z ${levels.length}">
        <span class="tile">${wins === levels.length ? '✓' : i+1}</span>
        <span class="sign">${title}<small>${wins}/${levels.length}</small></span></button>`).join('')}
      <div class="pawn"><img src="games/mimo.webp" alt="Mimo" draggable="false"></div>
    </div></div>
    ${beaconLink()}
    ${expeditionLink()}
    <div class="harbour">
      <button class="prev" aria-label="Předchozí ostrov">${arrow}</button>
      <div class="destination" aria-live="polite"><strong></strong><span></span></div>
      <button class="next" aria-label="Další ostrov">${arrow}</button>
      <a id="depart"><svg width="16" height="18" viewBox="0 0 16 18"><path fill="currentColor" d="M1 1Q1 0 3 1L15 8Q16 9 15 10L3 17Q1 18 1 17Z"/></svg><span></span></a>
    </div>
  </section>`
  const get = selector => root.querySelector(selector)
  const sea = get('.sea'), board = get('.islands'), pawn = get('.pawn')
  const buttons = [...root.querySelectorAll('.stop')]
  const depart = get('#depart')
  document.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    if(atSea) stepIsland(event.key==='ArrowLeft' ? -1 : 1)
    else move(target + (event.key === 'ArrowLeft' ? -1 : 1))
  }, {signal})
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let frame, target = current, position = point(sites[current])
  let sail
  try {
    if (window.WebGL2RenderingContext) {
      sail = voyage(sea,sites,buttons,current,signal,openSea,batch)
    }
  } catch (error) {
    console.warn('Používám ilustrovanou mapu',error)
    sea.classList.remove('sailing')
    sea.querySelectorAll('canvas,.bearings,.sail-hint,.sea-find,.sea-discovery').forEach(el => el.remove())
  }
  function draw([x, y], lift = 0) {
    if (sail) return
    position = [x, y]
    pawn.style.left = 100*x/width + '%'
    pawn.style.top = 100*y/height + '%'
    pawn.style.setProperty('--lift', -lift + '%')
    pawn.classList.toggle('behind', y > 490 && y < 686 && x > 1460)
    sea.scrollLeft = board.offsetWidth * x/width - sea.clientWidth/2
  }
  let entering = false, cruising=false, atSea=false
  function openSea(moving, nearest) {
    entering=false
    atSea=true
    cruising=moving
    if(!moving) target=nearest
    buttons.forEach(b=>b.setAttribute('aria-current',false))
    get('.destination strong').textContent='Volná plavba'
    get('.destination span').textContent=moving ? 'Hledej zlaté jiskry na vodě' : 'Nejblíž je '+sites[target].title
    get('.prev').disabled=get('.next').disabled=false
    depart.removeAttribute('href')
    depart.removeAttribute('aria-label')
    depart.setAttribute('role','button')
    depart.tabIndex=0
    depart.querySelector('span').textContent=moving ? 'Zastavit' : 'K nejbližšímu molu'
  }
  function select(index) {
    current = target = index
    const site = sites[index]
    draw(point(site))
    buttons.forEach((b, i) => b.setAttribute('aria-current', i === index))
    get('.destination strong').textContent = site.title
    get('.destination span').textContent = site.goal
    depart.href = '#' + site.id
    depart.setAttribute('aria-label', site.title + (site.next ? ', hrát úlohu ' + site.next : ', hrát znovu'))
    depart.querySelector('span').textContent = site.next ? 'Hrát · ' + site.next : 'Hrát znovu'
    get('.prev').disabled = index === 0
    get('.next').disabled = index === sites.length - 1
    board.classList.remove('moving')
    rememberIsland(batch, site.id)
    if (entering && !signal.aborted) launch(site.id)
  }
  // Hop once per crossing. The longer eastern trail winds behind the garden.
  function move(index, enter = false) {
    if (entering || index < 0 || index >= sites.length) return
    if(atSea){
      atSea=cruising=false
      depart.removeAttribute('role')
      depart.removeAttribute('tabindex')
    }
    entering = enter
    if (enter || sail) {
      get('.destination strong').textContent = sites[index].title
      get('.destination span').textContent = 'Mimo míří na ostrov'
    }
    if (sail) {
      target = index
      depart.removeAttribute('href')
      depart.removeAttribute('aria-label')
      depart.querySelector('span').textContent = 'Na cestě…'
      buttons[current].setAttribute('aria-current', false)
      get('.prev').disabled = get('.next').disabled = true
      sail.travel(index, () => select(index),enter)
      return
    }
    if (index === current || reduced.matches) {
      cancelAnimationFrame(frame)
      select(index)
      return
    }
    target = index
    if (board.classList.contains('moving')) return
    board.classList.add('moving')
    depart.removeAttribute('href')
    depart.removeAttribute('aria-label')
    depart.querySelector('span').textContent = 'Na cestě…'
    buttons[current].setAttribute('aria-current', false)
    get('.prev').disabled = get('.next').disabled = true
    function step() {
      const next = current + Math.sign(target - current)
      const curve = Math.min(next,current) === 4 ? (next > current ? bend : [...bend].reverse()) : []
      const path = [point(sites[current]), ...curve, point(sites[next])]
      const duration = (curve.length ? 390 : 175) + 145 / Math.abs(target-current)
      const start = performance.now()
      pawn.classList.toggle('west', path.at(-1)[0] < path[0][0])
      function animate(now) {
        const t = Math.max(0, Math.min(1, (now-start)/duration))
        const u = t * (path.length - 1)
        const i = Math.min(Math.floor(u), path.length - 2)
        draw(path[i].map((v,j) => v + (path[i+1][j]-v)*(u-i)), Math.abs(Math.sin(Math.PI*t*(curve.length ? 2 : 1)))*24)
        if (t < 1) frame = requestAnimationFrame(animate)
        else {
          current = next
          if (current === target) select(current)
          else step()
        }
      }
      frame = requestAnimationFrame(animate)
    }
    step()
  }
  buttons.forEach((b, i) => { b.onclick = e => move(i, !!e.target.closest('.sign,.tile') || e.detail === 0) })
  depart.onkeydown = e => {
    if(atSea && (e.key==='Enter'||e.key===' ')) { e.preventDefault(); depart.click() }
  }
  depart.onclick = e => {
    if(atSea){
      e.preventDefault()
      if(cruising) sail.stop()
      else move(target)
      return
    }
    if (!depart.hasAttribute('href') || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    move(current,true)
  }
  function stepIsland(delta) {
    move(atSea ? (target+delta+sites.length)%sites.length : current+delta)
  }
  get('.prev').onclick = () => stepIsland(-1)
  get('.next').onclick = () => stepIsland(1)
  const resize = new ResizeObserver(() => draw(position))
  resize.observe(sea)
  resize.observe(board)
  signal.addEventListener('abort', () => { resize.disconnect(); cancelAnimationFrame(frame) }, {once:true})
  select(current)
}

// A preference only. Exploring must not create a story save or a pilot event.
const invitationKey = 'mishmash.pip.seen'
let seen
export function rememberInvitation(batch) {
  seen = batch
  try {
    if (batch == null) localStorage.removeItem(invitationKey)
    else localStorage.setItem(invitationKey, String(batch))
  } catch {}
}

export function invite(root, batch, cards, signal) {
  try { if (localStorage.getItem(invitationKey) === String(batch)) return } catch {}
  if (seen === batch) return
  const panel = document.createElement('div')
  panel.className = 'pip-call'
  panel.innerHTML = `
    <button class="pip-listen" type="button" aria-label="Poslechnout Pipa">
      <span class="pip-jewel" aria-hidden="true">
        <img src="games/mimo.webp" alt="">
        <svg viewBox="-80 -80 160 160" fill="none">
          <defs>
            <linearGradient id="brass" x2=".3" y2="1">
              <stop stop-color="#fffaca"/><stop offset=".5" stop-color="#ffbf41"/><stop offset="1" stop-color="#c36525"/>
            </linearGradient>
            <radialGradient id="lagoon" cy=".35" r=".65">
              <stop stop-color="#dffff0"/><stop offset=".6" stop-color="#58fadd"/><stop offset="1" stop-color="#047990"/>
            </radialGradient>
          </defs>
          <g stroke="#adfff4" stroke-width="1.5" opacity=".8">
            <circle r="56"/><circle r="65" opacity=".65"/><circle r="74" opacity=".35"/>
          </g>
          <circle r="46" fill="url(#brass)" stroke="#623420" stroke-width="2"/>
          <circle r="39" fill="url(#lagoon)" stroke="#89401e" stroke-width="2"/>
          <path d="M0-51 7-43 0-35-7-43Z M0 51 7 43 0 35-7 43Z" fill="#fff8bd"/>
          <g fill="#093852">
            <ellipse rx="17" ry="19"/><path d="M-5-17 1-29 5-17M-14 1Q-32-7-30 12Q-21 14-14 6M14 1Q32-7 30 12Q21 14 14 6"/>
          </g>
          <g fill="#fff6ac"><circle cx="-6" cy="-4" r="2.5"/><circle cx="6" cy="-4" r="2.5"/><path d="M-4 3H4L0 8Z"/></g>
          <g transform="translate(24 22) rotate(-25)" stroke="#12364b" stroke-width="2.5" stroke-linejoin="round">
            <path fill="#fffbed" d="M0 22V2a4 4 0 0 1 8 0v12q3-5 8 0 5-3 8 2 7-1 7 6v7l-6 13H6L-9 24Q-11 16-4 19Z"/>
          </g>
        </svg>
      </span>
      <strong>Poslechnout Pipa</strong>
    </button>
    <button class="pip-explore" type="button">Prozkoumat mapu</button>`
  root.prepend(panel)
  panel.querySelector('.pip-listen').onclick = () => { location.hash = 'beacon' }
  function dismiss() {
    rememberInvitation(batch)
    panel.remove()
  }
  function explore() {
    dismiss()
    if (cards) document.querySelector('#map').click()
    else root.querySelector('.sea').focus({ preventScroll: true })
  }
  panel.querySelector('.pip-explore').onclick = explore
  // Sailing or choosing an island directly is also a choice to explore.
  if (!cards) root.addEventListener('pointerdown', event => {
    if (panel.isConnected && !panel.contains(event.target) && !event.target.closest('.beacon-link')) dismiss()
  }, { signal })
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.isConnected) explore()
  }, { signal })
}
