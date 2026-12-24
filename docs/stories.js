import { availability, countdown, releaseLabel } from './releases.js'

const grid = document.querySelector('.episodes')
const choices = document.querySelector('.choices')
const card = document.querySelector('#card')
const player = document.querySelector('#player')
const parents = document.querySelector('#parents')
const family = document.querySelector('.family')
const screen = document.querySelector('#screen')
const heading = document.querySelector('#title')
const direct = document.querySelector('#direct')
const close = document.querySelector('#close')
const duration = () => choices.querySelector(':checked').value

family.addEventListener('click', () => parents.showModal())
parents.querySelector('.dismiss').addEventListener('click', () => parents.close())
family.hidden = false

let now = Date.now
let timer

function enable(view, id, label) {
  view.removeAttribute('role')
  view.querySelector('.countdown').hidden = true
  view.querySelector('time').hidden = true
  view.href = 'https://youtu.be/' + id
  view.setAttribute('aria-label', 'Play ' + label)
  view.setAttribute('aria-haspopup', 'dialog')
  view.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button) return
    event.preventDefault()
    view.focus({ preventScroll: true })
    play(id, label, view.href)
  })
}

// A child taps a locked story too. Let the lock wiggle, so the tap is answered.
function nudge(event) {
  const view = event.currentTarget
  if (view.hasAttribute('href')) return
  view.classList.remove('nudge')
  void view.offsetWidth
  view.classList.add('nudge')
}

// Update only the counters. Keep focus and any open player intact at release.
function draw(episodes) {
  clearTimeout(timer)
  const minutes = duration()
  const cards = document.createDocumentFragment()
  const pending = new Set()
  const start = now()
  for (const [index, episode] of episodes.entries()) {
    const view = card.content.firstElementChild.cloneNode(true)
    const poster = view.querySelector('img')
    poster.src = 'art/' + episode.slug + '.webp'
    if (index >= 6) poster.loading = 'lazy'
    view.querySelector('.name').textContent = episode.title
    const label = episode.title + ' · ' + minutes + ' minutes'
    const edition = availability(episode, minutes, start)
    if (edition.state === 'open') {
      enable(view, edition.id, label)
    } else if (edition.state === 'locked') {
      const date = view.querySelector('time')
      date.dateTime = episode.releaseAt
      date.textContent = releaseLabel(edition.at)
      date.hidden = false
      view.addEventListener('click', nudge)
      view.setAttribute('role', 'group')
      view.setAttribute('aria-label', label + ' · Locked until ' + date.textContent)
      view.querySelector('.countdown').hidden = false
      pending.add({view, label, episode, at: edition.at, remaining: view.querySelector('.remaining')})
    } else {
      view.querySelector('.soon').hidden = false
      view.setAttribute('role', 'group')
      view.setAttribute('aria-label', label + ' · Coming soon')
    }
    cards.append(view)
  }
  grid.replaceChildren(cards)
  grid.setAttribute('aria-busy', 'false')
  function announce() {
    const n = grid.querySelectorAll('a[href]').length
    document.querySelector('#summary').textContent =
      n + (n === 1 ? ' story' : ' stories') + ' available at ' + minutes + ' minutes.'
  }
  function tick() {
    const current = now()
    let delay = 60000
    for (const item of pending) {
      const left = item.at - current
      if (left <= 0) {
        enable(item.view, item.episode.videos[minutes], item.label)
        pending.delete(item)
        announce()
      } else {
        const text = countdown(left)
        if (item.remaining.textContent !== text) item.remaining.textContent = text
        delay = Math.min(delay, left, left <= 86400000 ? 1000 : 60000)
      }
    }
    if (pending.size) timer = setTimeout(tick, delay)
  }
  announce()
  tick()
}

// No remote thumbnails, YouTube scripts or player connections on the shelf.
function play(id, label, url) {
  const frame = document.createElement('iframe')
  frame.title = label
  frame.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'
  frame.allowFullscreen = true
  frame.referrerPolicy = 'strict-origin-when-cross-origin'
  frame.src = 'https://www.youtube-nocookie.com/embed/' + id +
    '?autoplay=1&playsinline=1&rel=0'
  heading.textContent = label
  direct.href = url
  player.showModal()
  screen.replaceChildren(frame)
  history.pushState({ story: id }, '')
}

function stop() {
  screen.replaceChildren()
  direct.removeAttribute('href')
  player.close()
}
function leave() {
  stop()
  if (history.state?.story) history.back()
}
close.addEventListener('click', leave)
player.addEventListener('cancel', event => {
  event.preventDefault()
  leave()
})
window.addEventListener('popstate', () => { if (player.open) stop() })
window.addEventListener('pagehide', () => { if (player.open) stop() })

// Arrow navigation uses the actual rows, skipping unavailable editions.
grid.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  const links = [...grid.querySelectorAll('a[href]')]
  const pos = links.indexOf(event.target)
  if (pos < 0) return
  let next
  if (event.key === 'Home') next = links[0]
  if (event.key === 'End') next = links.at(-1)
  if (event.key === 'ArrowLeft') next = links[Math.max(0, pos - 1)]
  if (event.key === 'ArrowRight') next = links[Math.min(links.length - 1, pos + 1)]
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    const here = links[pos]
    const dir = event.key === 'ArrowDown' ? 1 : -1
    const candidates = links.filter(link => dir * (link.offsetTop - here.offsetTop) > 0)
    const score = link => Math.abs(link.offsetTop - here.offsetTop) * 10000 +
      Math.abs(link.offsetLeft - here.offsetLeft)
    next = candidates.sort((a, b) => score(a) - score(b))[0] || here
  }
  if (next) {
    event.preventDefault()
    next.focus()
  }
})

async function load() {
  const response = await fetch('./episodes.json', { cache: 'no-store' })
  if (!response.ok) throw Error('Could not load stories')
  // Anchor to GitHub Pages' response clock, even if the device clock is off.
  const served = Date.parse(response.headers.get('Date'))
  const received = performance.now()
  if (Number.isFinite(served)) {
    // Pages sends a current Date even for CDN hits. Age describes cached content.
    now = () => served + (performance.now() - received)
  }
  const episodes = await response.json()
  if (!Array.isArray(episodes) || !episodes.length || episodes.some(episode =>
    !/^[a-z0-9-]+$/.test(episode.slug) || !episode.title ||
    !['5', '10'].every(key => episode.videos[key] === null ||
      (typeof episode.videos[key] === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(episode.videos[key])))
  )) throw Error('Check the episode list')
  choices.addEventListener('change', () => draw(episodes))
  draw(episodes)
  window.addEventListener('pageshow', event => { if (event.persisted) draw(episodes) })
}
load().catch(() => {
  grid.setAttribute('aria-busy', 'false')
  const notice = document.querySelector('#notice')
  notice.textContent = 'The stories couldn’t load. Check your connection and refresh this page.'
  notice.hidden = false
})
