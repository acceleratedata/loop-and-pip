import { countdown, releaseLabel } from './releases.js'
import { catalogAt, shelfFor, HOME_SIZE, places } from './library.js'

const find = selector => document.querySelector(selector)
const grid = find('.episodes')
const choices = find('.choices')
const card = find('#card')
const player = find('#player')
const parents = find('#parents')
const family = find('.family')
const screen = find('#screen')
const heading = find('#title')
const direct = find('#direct')
const close = find('#close')
const duration = () => choices.querySelector(':checked').value
const filters = find('#filters')
const upcoming = find('.next')
const discover = find('#discover')
const schedule = find('#schedule')
const home = find('#home')
const all = find('#all')
const previous = find('#prev')
const more = find('#more')

let episodes = []
let browsing = false
let topic = 'all'
let page = 0
let now = Date.now
let timer
let playing

family.addEventListener('click', () => parents.showModal())
parents.querySelector('.dismiss').addEventListener('click', () => parents.close())
family.hidden = false

function poster(episode, newest) {
  const view = card.content.firstElementChild.cloneNode(true)
  const minutes = duration()
  const label = episode.title + ' · ' + minutes + ' minutes'
  view.dataset.slug = episode.slug
  view.querySelector('img').src = 'art/' + episode.slug + '.webp'
  view.querySelector('.name').textContent = episode.title
  view.querySelector('.run').textContent = minutes + ' min'
  view.querySelector('.new').hidden = !newest
  view.href = 'https://youtu.be/' + episode.id
  view.setAttribute('aria-label', 'Play ' + label)
  view.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button) return
    event.preventDefault()
    view.focus({ preventScroll: true })
    playing = episode.slug
    play(episode.id, label, view.href)
  })
  return view
}

function showSchedule(pending) {
  schedule.hidden = !pending.length
  schedule.querySelector('ul').replaceChildren(...pending.map(item => {
    const row = document.createElement('li')
    const name = document.createElement('span')
    const when = document.createElement('span')
    name.textContent = item.title
    when.textContent = item.at ? releaseLabel(item.at) : 'Coming soon'
    row.append(name, when)
    return row
  }))
}

function showNext(item) {
  clearTimeout(timer)
  upcoming.hidden = !item || browsing
  if (!item) return
  const date = upcoming.querySelector('time')
  const badge = upcoming.querySelector('.countdown')
  upcoming.querySelector('img').src = 'art/' + item.slug + '.webp'
  upcoming.querySelector('h3').textContent = item.title
  badge.hidden = date.hidden = !item.at
  if (!item.at) return
  date.dateTime = item.releaseAt
  date.textContent = releaseLabel(item.at)
  const remaining = badge.querySelector('.remaining')
  // The first scheduled item drives both views. Only rebuild at an unlock.
  function tick() {
    const left = item.at - now()
    if (left <= 0) return draw()
    const text = countdown(left)
    if (remaining.textContent !== text) remaining.textContent = text
    timer = setTimeout(tick, Math.min(left, left <= 86400000 ? 1000 : 60000))
  }
  tick()
}

upcoming.addEventListener('click', () => {
  upcoming.classList.remove('nudge')
  void upcoming.offsetWidth
  upcoming.classList.add('nudge')
})

function draw() {
  if (!episodes.length) return
  const focused = document.activeElement?.dataset.slug
  const { open, pending } = catalogAt(episodes, duration(), now())
  const shelf = shelfFor(open, browsing, topic, page)
  topic = shelf.topic
  page = shelf.index
  document.body.classList.toggle('browsing', browsing)
  find('.hero').hidden = browsing
  home.hidden = !browsing
  all.hidden = browsing || open.length <= HOME_SIZE
  find('#heading span').textContent = browsing ? 'All stories' : 'Watch stories'
  filters.hidden = !browsing || !shelf.topics.length
  for (const button of filters.children) {
    const key = button.dataset.topic
    button.hidden = key !== 'all' && !shelf.topics.includes(key)
    button.setAttribute('aria-pressed', key === topic)
  }
  find('.pages').hidden = !browsing || shelf.pages <= 1
  previous.disabled = page === 0
  more.disabled = page + 1 >= shelf.pages
  const position = (page + 1) + ' of ' + shelf.pages
  find('#position').textContent = position
  find('.shelf').classList.toggle('first', !browsing && open.length === 1)
  grid.dataset.count = shelf.visible.length
  grid.replaceChildren(...shelf.visible.map(item => poster(item, !browsing && item === open[0])))
  grid.setAttribute('aria-busy', 'false')
  find('#notice').hidden = !!open.length
  find('#notice').textContent = 'No ' + duration() + '-minute stories yet.'
  find('#summary').textContent = shelf.total + (shelf.total === 1 ? ' story' : ' stories') +
    ' available at ' + duration() + ' minutes.' + (browsing && shelf.pages > 1 ? ' Page ' + position : '')
  if (focused) {
    const target = [...grid.children].find(link => link.dataset.slug === focused)
    const fallback = target || grid.firstElementChild
    fallback?.focus({ preventScroll: true })
  }
  showSchedule(pending)
  showNext(pending[0])
}

function changeView(library) {
  browsing = library
  page = 0
  topic = 'all'
  discover.hidden = true
  draw()
  window.scrollTo(0, 0)
  const target = browsing ? home : all.hidden ? choices.querySelector(':checked') : all
  target.focus({ preventScroll: true })
}

all.addEventListener('click', () => {
  history.pushState({ library: true }, '')
  changeView(true)
})
home.addEventListener('click', () => {
  if (history.state?.library) history.back()
  else changeView(false)
})
filters.addEventListener('click', event => {
  const button = event.target.closest('button')
  if (!button) return
  topic = button.dataset.topic
  page = 0
  discover.hidden = true
  draw()
})
function turn(delta) {
  page += delta
  discover.hidden = true
  draw()
  window.scrollTo(0, 0)
  grid.firstElementChild?.focus({ preventScroll: true })
}
previous.addEventListener('click', () => turn(-1))
more.addEventListener('click', () => turn(1))
choices.addEventListener('change', () => {
  page = 0
  discover.hidden = true
  draw()
})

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
  history.pushState({ story: true, library: browsing }, '')
}

function stop() {
  screen.replaceChildren()
  direct.removeAttribute('href')
  player.close()
  // A voluntary game link, never an automatic redirect or another player.
  const place = places.get(playing)
  discover.hidden = !place
  if (place) {
    discover.querySelector('img').src = 'art/places/' + playing + '.webp'
    discover.querySelector('strong').textContent = 'Find ' + place + ' on the island!'
  }
  // A release can replace the original link while its video is open.
  const current = [...grid.children].find(item => item.dataset.slug === playing)
  const target = current || grid.firstElementChild || choices.querySelector(':checked')
  target.focus({ preventScroll: true })
  playing = undefined
}
function leave() {
  if (history.state?.story) history.back()
  else stop()
}
close.addEventListener('click', leave)
player.addEventListener('cancel', event => {
  event.preventDefault()
  leave()
})
window.addEventListener('popstate', event => {
  if (player.open) stop()
  const library = !!event.state?.library
  if (browsing !== library) changeView(library)
})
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
  episodes = await response.json()
  if (!Array.isArray(episodes) || !episodes.length || episodes.some(episode =>
    !/^[a-z0-9-]+$/.test(episode.slug) || !episode.title ||
    (episode.topics !== undefined && !Array.isArray(episode.topics)) ||
    !['5', '10'].every(key => episode.videos[key] === null ||
      (typeof episode.videos[key] === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(episode.videos[key])))
  )) throw Error('Check the episode list')
  choices.hidden = false
  browsing = !!history.state?.library
  draw()
  window.addEventListener('pageshow', event => { if (event.persisted) draw() })
}
load().catch(() => {
  grid.setAttribute('aria-busy', 'false')
  const notice = document.querySelector('#notice')
  notice.textContent = 'The stories couldn’t load. Check your connection and refresh this page.'
  notice.hidden = false
})
