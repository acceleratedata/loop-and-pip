const grid = document.querySelector('.episodes')
const choices = document.querySelector('.choices')
const card = document.querySelector('#card')
const player = document.querySelector('dialog')
const screen = document.querySelector('#screen')
const heading = document.querySelector('#title')
const direct = document.querySelector('#direct')
const close = document.querySelector('#close')
const duration = () => choices.querySelector(':checked').value

// A missing edition is never replaced with a different length.
function draw(episodes) {
  const minutes = duration()
  const cards = document.createDocumentFragment()
  let available = 0
  for (const [index, episode] of episodes.entries()) {
    const view = card.content.firstElementChild.cloneNode(true)
    const poster = view.querySelector('img')
    poster.src = 'art/' + episode.slug + '.webp'
    if (index >= 6) poster.loading = 'lazy'
    view.querySelector('.name').textContent = episode.title
    const id = episode.videos[minutes]
    const label = episode.title + ' · ' + minutes + ' minutes'
    if (id) {
      available++
      view.href = 'https://youtu.be/' + id
      view.setAttribute('aria-label', 'Play ' + label)
      view.setAttribute('aria-haspopup', 'dialog')
      view.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || event.button) return
        event.preventDefault()
        view.focus({ preventScroll: true })
        play(id, label, view.href)
      })
    } else {
      view.querySelector('.soon').hidden = false
      view.setAttribute('role', 'group')
      view.setAttribute('aria-label', label + ' · Coming soon')
    }
    cards.append(view)
  }
  grid.replaceChildren(cards)
  grid.setAttribute('aria-busy', 'false')
  document.querySelector('#summary').textContent =
    available + ' stories available at ' + minutes + ' minutes.'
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
  const response = await fetch('./episodes.json', { cache: 'no-cache' })
  if (!response.ok) throw Error('Could not load stories')
  const episodes = await response.json()
  if (!Array.isArray(episodes) || !episodes.length || episodes.some(episode =>
    !/^[a-z0-9-]+$/.test(episode.slug) || !episode.title ||
    !['5', '10'].every(key => episode.videos[key] === null ||
      (typeof episode.videos[key] === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(episode.videos[key])))
  )) throw Error('Check the episode list')
  choices.addEventListener('change', () => draw(episodes))
  draw(episodes)
}
load().catch(() => {
  grid.setAttribute('aria-busy', 'false')
  const notice = document.querySelector('#notice')
  notice.textContent = 'The stories couldn’t load. Check your connection and refresh this page.'
  notice.hidden = false
})
