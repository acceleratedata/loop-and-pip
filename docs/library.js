import { availability } from './releases.js'

export const HOME_SIZE = 4
export const PAGE_SIZE = 8
export const TOPICS = ['ducks', 'trucks', 'water', 'shapes']

// These six stories also have matching places in the game.
export const places = new Map([
  ['pond', 'the splash slide'],
  ['rail', 'the shape train'],
  ['bridge', 'the lift bridge'],
  ['wash', 'the truck wash'],
  ['farm', 'Tilly at the barn'],
  ['breeze', 'Puff at the beach']
])

const originalTopics = new Map([
  ['pond', ['ducks', 'water']],
  ['rail', ['ducks', 'shapes']],
  ['bridge', ['water', 'ducks']],
  ['wash', ['trucks', 'water']],
  ['farm', ['trucks', 'ducks']],
  ['breeze', ['ducks', 'water']]
])

export function catalogAt(episodes, minutes, now) {
  const open = []
  const pending = []
  for (const episode of episodes) {
    const edition = availability(episode, minutes, now)
    const topics = episode.topics ?? originalTopics.get(episode.slug) ?? []
    const item = { ...episode, topics, ...edition }
    if (edition.state === 'open') open.push(item)
    else pending.push(item)
  }
  open.sort((a, b) => Date.parse(b.releaseAt) - Date.parse(a.releaseAt))
  // Missing uploads and dates must never mask the next scheduled release.
  pending.sort((a, b) => (a.at ?? Infinity) - (b.at ?? Infinity))
  return { open, pending }
}

export function shelfFor(open, browsing, topic, page) {
  const topics = TOPICS.filter(key => open.some(item => item.topics.includes(key)))
  if (!browsing || !topics.includes(topic)) topic = 'all'
  const matches = topic === 'all' ? open : open.filter(item => item.topics.includes(topic))
  const size = browsing ? PAGE_SIZE : HOME_SIZE
  const pages = Math.ceil(matches.length / size)
  const index = browsing ? Math.max(0, Math.min(page, pages - 1)) : 0
  const visible = matches.slice(index * size, (index + 1) * size)
  return { topics, topic, index, pages, visible, total: matches.length }
}
