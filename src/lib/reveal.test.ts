import assert from 'node:assert/strict'
import test from 'node:test'
import {revealLabel, revealSpec} from './reveal.js'

test('macOS selects the file in Finder instead of only opening the folder', () => {
  assert.deepEqual(revealSpec('darwin', '/Users/me/Downloads/clip.mp4'), {
    command: 'open',
    args: ['-R', '/Users/me/Downloads/clip.mp4'],
  })
  assert.equal(revealLabel('darwin'), 'opened in Finder:')
})

test('Windows selects the file and Linux opens the parent folder', () => {
  assert.deepEqual(revealSpec('win32', 'C:\\Users\\me\\Downloads\\clip.mp4'), {
    command: 'explorer',
    args: ['/select,C:\\Users\\me\\Downloads\\clip.mp4'],
  })
  assert.deepEqual(revealSpec('linux', '/home/me/Downloads/clip.mp4'), {
    command: 'xdg-open',
    args: ['/home/me/Downloads'],
  })
})

test('platforms without a desktop opener are skipped', () => {
  assert.equal(revealSpec('aix', '/tmp/clip.mp4'), undefined)
})
