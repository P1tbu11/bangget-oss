import assert from 'node:assert/strict'
import test from 'node:test'
import {errorHints, homeHints, settingsShortcut} from './guide.js'

test('the home footer opens settings with ctrl+o', () => {
  assert.deepEqual(homeHints(false), [
    ['↵', 'bangget'],
    ['^o', '设置'],
    ['^c', '退出'],
  ])
  assert.deepEqual(homeHints(true), [
    ['↵', 'bangget'],
    ['↑', '历史'],
    ['^o', '设置'],
    ['^c', '退出'],
  ])
})

test('the error screen also offers ctrl+o, because its message tells you to open settings', () => {
  assert.deepEqual(errorHints(), [
    ['↵', '重试'],
    ['^o', '设置'],
    ['^c', '退出'],
  ])
  assert.equal(settingsShortcut('input'), true)
  assert.equal(settingsShortcut('error'), true)
  assert.equal(settingsShortcut('downloading'), false)
})
