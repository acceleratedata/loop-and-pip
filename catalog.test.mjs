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
    assert.match(file.name, /^(?:\.nojekyll|[\w-]+\.(?:html|css|js|json|png|webp))$/)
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
