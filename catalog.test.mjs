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
  for (const file of readdirSync(site, {recursive: true, withFileTypes: true})) {
    if (!file.isFile()) continue
    assert.match(file.name, /^(?:\.nojekyll|[\w-]+\.(?:html|css|js|json|png|webp))$/)
  }
  for (const asset of ['art/loop-and-pip.png','art/icon.png','stories.js','style.css']) {
    assert.ok(read(asset).length)
  }
  assert.doesNotMatch(read('index.html').toString(), /<(iframe|video|audio)\b/i)
  assert.match(read('stories.js').toString(), /https:\/\/www\.youtube-nocookie\.com\/embed\//)
})
