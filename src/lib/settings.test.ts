import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {homePath, loadSettings, qualityLabel, saveSettings, stepQuality, updateSettings} from './settings.js'

test('quality cycles through picker, resolution, and audio', () => {
  assert.equal(qualityLabel('ask'), '每次选择')
  assert.equal(qualityLabel('best'), '最高清晰度')
  assert.equal(qualityLabel('1080'), '1080p')
  assert.equal(qualityLabel('720'), '720p')
  assert.equal(qualityLabel('mp3'), '只要音频')
  assert.equal(stepQuality('ask', 1), 'best')
  assert.equal(stepQuality('mp3', 1), 'ask')
  assert.equal(stepQuality('ask', -1), 'mp3')
})

test('settings remember the folder, quality, and theme', () => {
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bangget-settings-')), 'settings.json')
  assert.deepEqual(loadSettings(file), {quality: 'ask'})

  saveSettings({outDir: '~/Movies', quality: '1080', theme: 'dark'}, file)
  assert.deepEqual(loadSettings(file), {outDir: '~/Movies', quality: '1080', theme: 'dark'})

  fs.writeFileSync(file, '{"quality":"nope","theme":"sepia","outDir":"  "}\n')
  assert.deepEqual(loadSettings(file), {quality: 'ask'})

  assert.deepEqual(updateSettings({quality: 'mp3'}, file), {quality: 'mp3'})
  assert.deepEqual(updateSettings({outDir: '~/Desktop'}, file).outDir, '~/Desktop')
  assert.equal(updateSettings({outDir: null}, file).outDir, undefined)
  assert.equal(loadSettings(file).quality, 'mp3')
})

test('home paths keep the tilde and leave other disks alone', () => {
  const home = path.join(path.sep, 'Users', 'bang')
  assert.equal(homePath(path.join(home, 'Downloads'), home), `~${path.sep}Downloads`)
  assert.equal(homePath(path.join(path.sep, 'tmp', 'dl'), home), path.join(path.sep, 'tmp', 'dl'))
})
