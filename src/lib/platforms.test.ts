import assert from 'node:assert/strict'
import test from 'node:test'
import {SITE_LINE, detectPlatform} from './platforms.js'

test('the home line names Bilibili without turning into a directory', () => {
  assert.match(SITE_LINE, /bilibili/)
  assert.equal(SITE_LINE.split('·').length, 7)
})

test('names Bilibili pages and short links instead of showing the hostname', () => {
  assert.equal(detectPlatform('https://www.bilibili.com/video/BV1xx411c7mD').label, 'Bilibili')
  assert.equal(detectPlatform('https://b23.tv/abc123').label, 'Bilibili')
  assert.equal(detectPlatform('https://www.bilibili.tv/en/video/123').label, 'Bilibili')
  assert.equal(detectPlatform('https://www.youtube.com/watch?v=dQw4w9WgXcQ').label, 'YouTube')
  assert.equal(detectPlatform('https://v.douyin.com/abc').label, 'v.douyin.com')
})
