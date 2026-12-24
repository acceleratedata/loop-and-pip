import { availability, countdown, releaseLabel } from './docs/releases.js'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'

const site = new URL('docs/', import.meta.url)
const read = name => readFileSync(new URL(name, site))
const stories = JSON.parse(read('episodes.json'))
const slugs = new Set()
const videos = new Set()

test('one poster and two independent edition slots per story', () => {
  assert.ok(Array.isArray(stories) && stories.length)
  for (const {slug, title, videos: editions} of stories) {
    assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/)
    assert.ok(!slugs.has(slug), 'Duplicate story ' + slug)
    slugs.add(slug)
    assert.equal(typeof title, 'string')
    assert.ok(title.trim() && title.trim() === title)
    const poster = read('art/' + slug + '.webp')
    assert.equal(poster.toString('ascii', 8, 12), 'WEBP')
    assert.deepEqual(Object.keys(editions).sort(), ['10', '5'])
    for (const id of Object.values(editions)) {
      if (id === null) continue
      assert.match(id, /^[A-Za-z0-9_-]{11}$/, 'Invalid video ID for ' + title)
      assert.ok(!videos.has(id), 'Reused video in ' + title)
      videos.add(id)
    }
  }
  assert.ok(videos.size)
})

test('page assets are present and no movies are hosted here', () => {
  assert.equal(read('CNAME').toString().trim(), 'loopandpip.com')
  for (const file of readdirSync(site, {recursive: true, withFileTypes: true})) {
    if (!file.isFile()) continue
    if (file.name === 'CNAME') continue
    // The game under play/ also carries its models, light picture and sounds. Movies stay out everywhere.
    const game = /[\\/]docs[\\/]play(?:[\\/]|$)/.test(file.parentPath)
    assert.match(file.name, game ? /^[\w-]+\.(?:html|css|js|json|png|webp|glb|hdr|mp3)$/ : /^(?:\.nojekyll|[\w-]+\.(?:html|css|js|json|png|webp))$/)
  }
  for (const asset of ['art/loop-and-pip.png','art/icon.png','stories.js','style.css']) {
    assert.ok(read(asset).length)
  }
  assert.doesNotMatch(read('index.html').toString(), /<(iframe|video|audio)\b/i)
  assert.match(read('stories.js').toString(), /https:\/\/www\.youtube-nocookie\.com\/embed\//)
})

test('parents can read the policy without JavaScript or loading a video player', () => {
  const menu = read('index.html').toString()
  const policy = read('privacy/index.html').toString()
  assert.match(menu, /<footer>[^]*?<a href="privacy\/">[^]*?Privacy policy for parents[^]*?<\/a>/i)
  assert.match(policy, /href="\.\.\/"/)
  assert.match(policy, /href="mailto:/)
  assert.match(policy, /href="privacy.css"/)
  assert.ok(read('privacy/privacy.css').length)
  assert.doesNotMatch(policy, /<(script|iframe|video|audio|form|object|embed)\b/i)
  assert.match(policy, /default-src 'none'/)
  for (const tag of policy.matchAll(/<(?:img|link)\b[^>]*?\b(?:src|href)="([^"]+)"/gi)) {
    const asset = new URL(tag[1], new URL('privacy/', site))
    assert.ok(asset.href.startsWith(site.href) && readFileSync(asset).length)
  }
})

test('the first six YouTube Fridays open both editions at 9 AM Mountain', () => {
  const dates = ['2026-12-25','2027-01-01','2027-01-08','2027-01-15','2027-01-22','2027-01-29']
  for (const [i, date] of dates.entries()) {
    const at = Date.parse(date + 'T16:00:00Z')
    assert.equal(Date.parse(stories[i].releaseAt), at)
    assert.match(releaseLabel(at), /^Fri, .* · 9 AM MT$/)
    for (const length of ['5', '10']) {
      assert.deepEqual(availability(stories[i], length, at - 1), {state:'locked', at})
      assert.deepEqual(availability(stories[i], length, at), {state:'open', id:stories[i].videos[length]})
      assert.equal(availability(stories[i], length, at + 1).state, 'open')
    }
  }
})

test('a missing video or release cannot accidentally open an episode', () => {
  const episode = {...stories[0], videos: {...stories[0].videos, 5:null}}
  assert.equal(availability(episode, '5', Infinity).state, 'soon')
  assert.equal(availability(episode, '10', Infinity).state, 'open')
  for (const releaseAt of [null, undefined, 'bad date']) {
    assert.equal(availability({...episode, releaseAt}, '10', Infinity).state, 'soon')
  }
  for (const {releaseAt} of stories) {
    if (releaseAt === null) continue
    assert.match(releaseAt, /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:Z|[+-]\d\d:\d\d)$/)
    assert.ok(Number.isFinite(Date.parse(releaseAt)))
  }
})

test('Mountain labels handle daylight saving and countdowns end on the last second', () => {
  assert.equal(releaseLabel(Date.parse('2027-06-04T15:00:00Z')), 'Fri, Jun 4 · 9 AM MT')
  assert.equal(countdown(1), '1s')
  assert.equal(countdown(60000), '1m 0s')
  assert.equal(countdown(3600000), '1h 0m 0s')
  assert.equal(countdown(86400000), '1d 0h 0m')
})

test('the subscription link stays inside the separate parent dialog', () => {
  const menu = read('index.html').toString()
  const panel = menu.match(/<dialog id="parents"[^]*?<\/dialog>/)?.[0]
  assert.ok(panel)
  assert.match(menu, /aria-controls="parents"/)
  assert.match(panel, /href="https:\/\/www\.youtube\.com\/@LoopAndPip\?sub_confirmation=1" target="_blank" rel="noopener noreferrer"/)
  assert.match(panel, /href="privacy\/"/)
  assert.doesNotMatch(menu.replace(panel, ''), /sub_confirmation|youtube\.com\/@/)
  assert.doesNotMatch(panel, /<(iframe|script|form)\b/i)
  assert.match(read('privacy/index.html').toString(), /Subscribe on YouTube/)
})

test('the game is linked from the menu and loads only its own files', () => {
  assert.match(read('index.html').toString(), /<a class="story game" href="play\/"/)
  const page = read('play/index.html').toString()
  assert.match(page, /default-src 'self'/)
  assert.match(page, /name="robots" content="noindex/)
  for (const tag of page.matchAll(/\b(?:src|href)="([^"]+)"/g)) {
    assert.ok(!/^(?:https?:)?\/|^\/\//.test(tag[1]), 'Not a relative link: ' + tag[1])
    assert.ok(read('play/' + tag[1]).length)
  }
})
