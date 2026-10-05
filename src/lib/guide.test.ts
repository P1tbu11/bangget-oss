import assert from 'node:assert/strict'
import test from 'node:test'
import {homeHints} from './guide.js'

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
