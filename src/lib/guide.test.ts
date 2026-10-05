import assert from 'node:assert/strict'
import test from 'node:test'
import {GUIDE, GUIDE_NOTE, homeHints, isHelpShortcut} from './guide.js'

test('help shows shell commands, not flags to type into the paste box', () => {
  const text = GUIDE.map(([key, label]) => `${key} ${label}`).join(' ')
  assert.match(GUIDE_NOTE, /终端/)
  assert.match(text, /换个文件夹/)
  assert.match(text, /不用选清晰度/)
  assert.match(text, /只要音频/)
  assert.match(text, /bangget -o ~\/Movies/)
  assert.match(text, /bangget --best/)
  assert.match(text, /bangget --mp3/)
  assert.equal(GUIDE.some(([key]) => key.startsWith('-o') || key.startsWith('--')), false)
})

test('the home footer uses ? for help', () => {
  assert.deepEqual(homeHints(false), [
    ['↵', 'bangget'],
    ['?', '说明'],
    ['^c', '退出'],
  ])
  assert.deepEqual(homeHints(true), [
    ['↵', 'bangget'],
    ['↑', '历史'],
    ['?', '说明'],
    ['^c', '退出'],
  ])
})

test('? opens help only while the paste box is empty', () => {
  assert.equal(isHelpShortcut('?', true), true)
  assert.equal(isHelpShortcut('?', false), false)
  assert.equal(isHelpShortcut('h', true), false)
})
