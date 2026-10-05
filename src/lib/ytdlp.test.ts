import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {choiceForMode, choiceForQuality, cookieArgs, explainLoginError, planYtDlp, updateYtDlp, type DownloadChoice} from './ytdlp.js'

test('--best picks the first video and --mp3 picks audio', () => {
  const choices: DownloadChoice[] = [
    {label: '1080p · mp4', kind: 'video', args: ['-f', '1080']},
    {label: '720p · mp4', kind: 'video', args: ['-f', '720']},
    {label: 'audio only · mp3', kind: 'audio', args: ['-x']},
  ]
  assert.equal(choiceForMode(choices, 'best').label, '1080p · mp4')
  assert.equal(choiceForMode(choices, 'mp3').kind, 'audio')
  assert.throws(() => choiceForMode([{label: 'audio', kind: 'audio', args: []}], 'best'), /没有视频/)
})

test('a saved resolution stays within that height when the video has it', () => {
  const choices: DownloadChoice[] = [
    {label: '1080p · mp4', kind: 'video', height: 1080, args: []},
    {label: '720p · mp4', kind: 'video', height: 720, args: []},
    {label: '仅音频 · mp3', kind: 'audio', args: []},
  ]
  assert.equal(choiceForQuality(choices, '1080').height, 1080)
  assert.equal(choiceForQuality(choices, '720').height, 720)
  assert.equal(choiceForQuality(choices, 'best').label, '1080p · mp4')
  assert.equal(choiceForQuality(choices, 'mp3').kind, 'audio')
})

test('a saved resolution falls back to the closest available video', () => {
  const onlyTall: DownloadChoice[] = [{label: '1080p · mp4', kind: 'video', height: 1080, args: []}]
  assert.equal(choiceForQuality(onlyTall, '720').height, 1080)
  const onlyShort: DownloadChoice[] = [{label: '720p · mp4', kind: 'video', height: 720, args: []}]
  assert.equal(choiceForQuality(onlyShort, '1080').height, 720)
  assert.throws(() => choiceForQuality([{label: 'audio', kind: 'audio', args: []}], '720'), /没有视频/)
})

test('browser login is opt-in and the bot check is explained in Chinese', () => {
  assert.deepEqual(cookieArgs('off'), [])
  assert.deepEqual(cookieArgs(), [])
  assert.deepEqual(cookieArgs('chrome'), ['--cookies-from-browser', 'chrome'])
  const raw = "eQPVwv09_Vc: Sign in to confirm you're not a bot. Use --cookies-from-browser"
  assert.match(explainLoginError(raw), /Ctrl\+O/)
  assert.match(explainLoginError(raw, 'safari'), /Safari/)
  assert.match(explainLoginError(raw, 'chrome'), /退出/)
  assert.equal(explainLoginError('无法解析视频信息。'), '无法解析视频信息。')
})

test('leaves a system yt-dlp alone and only plans an update for the bundled copy', () => {
  assert.equal(planYtDlp(true, true), 'system')
  assert.equal(planYtDlp(true, false), 'system')
  assert.equal(planYtDlp(false, true), 'update-bundled')
  assert.equal(planYtDlp(false, false), 'download')
})

test('updater invokes yt-dlp -U and reports failure without throwing', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bangget-ytdlp-'))
  const log = path.join(dir, 'args.txt')
  const binary = path.join(dir, 'yt-dlp')
  fs.writeFileSync(binary, `#!/bin/sh\nprintf '%s\\n' "$1" > '${log}'\nexit 0\n`)
  fs.chmodSync(binary, 0o755)
  try {
    assert.equal(await updateYtDlp(binary), true)
    assert.equal(fs.readFileSync(log, 'utf8').trim(), '-U')

    const broken = path.join(dir, 'broken')
    fs.writeFileSync(broken, '#!/bin/sh\nexit 1\n')
    fs.chmodSync(broken, 0o755)
    assert.equal(await updateYtDlp(broken), false)
    assert.equal(spawnSync(broken, ['-U']).status, 1)
  } finally {
    fs.rmSync(dir, {recursive: true, force: true})
  }
})
