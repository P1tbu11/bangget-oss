import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import test from 'node:test'
import {parseArgs, resolveOutDir} from './args.js'
import {isThemeMode, nextThemeMode, themeFor} from '../theme.js'

test('parses a url and a spaced theme option without confusing the value for the url', () => {
  assert.deepEqual(parseArgs(['--theme', 'light', 'https://example.com/video']), {
    help: false,
    version: false,
    themeMode: 'light',
    initialUrl: 'https://example.com/video',
  })
})

test('parses an equals-style theme option after the url', () => {
  assert.deepEqual(parseArgs(['https://example.com/video', '--theme=dark']), {
    help: false,
    version: false,
    themeMode: 'dark',
    initialUrl: 'https://example.com/video',
  })
})

test('rejects missing, invalid, and unknown options', () => {
  assert.match(parseArgs(['--theme']).error ?? '', /需要一个值/)
  assert.match(parseArgs(['--theme', 'sepia']).error ?? '', /未知主题/)
  assert.match(parseArgs(['--wat']).error ?? '', /未知选项/)
  assert.match(parseArgs(['one', 'two']).error ?? '', /一个链接/)
})

test('--best and --mp3 skip the picker and cannot be combined', () => {
  assert.equal(parseArgs(['--best', 'https://example.com/video']).format, 'best')
  assert.equal(parseArgs(['https://example.com/video', '--mp3']).format, 'mp3')
  assert.equal(parseArgs(['--mp3']).initialUrl, undefined)
  assert.match(parseArgs(['--best', '--mp3']).error ?? '', /只能选一个/)
  assert.match(parseArgs(['--mp3', '--best', 'https://example.com/video']).error ?? '', /只能选一个/)
})

test('--browser selects a local browser login for this run', () => {
  assert.equal(parseArgs(['--browser', 'safari']).browser, 'safari')
  assert.equal(parseArgs(['--browser=chrome']).browser, 'chrome')
  assert.equal(parseArgs(['--browser', 'off']).browser, 'off')
  assert.match(parseArgs(['--browser']).error ?? '', /需要一个值/)
  assert.match(parseArgs(['--browser', 'ie']).error ?? '', /未知浏览器/)
})

test('accepts an output directory before or after the url', () => {
  assert.equal(parseArgs(['-o', '/tmp/clips', 'https://example.com/video']).outDir, '/tmp/clips')
  assert.equal(parseArgs(['https://example.com/video', '--output', 'clips']).outDir, 'clips')
  assert.equal(parseArgs(['--output=~/Movies/bangget']).outDir, '~/Movies/bangget')
  assert.match(parseArgs(['-o']).error ?? '', /需要一个目录/)
  assert.match(parseArgs(['--output']).error ?? '', /需要一个目录/)
})

test('resolves the default downloads folder, home shortcuts, and rejects a file path', () => {
  assert.equal(resolveOutDir(), path.join(os.homedir(), 'Downloads'))
  assert.equal(resolveOutDir('~/Movies/bangget'), path.join(os.homedir(), 'Movies', 'bangget'))
  const missing = path.join(os.tmpdir(), `bangget-missing-${process.pid}`)
  assert.equal(resolveOutDir(missing), missing)

  const file = path.join(os.tmpdir(), `bangget-not-dir-${process.pid}`)
  fs.writeFileSync(file, 'x')
  try {
    assert.throws(() => resolveOutDir(file), /不是目录/)
  } finally {
    fs.unlinkSync(file)
  }
})

test('recognizes only supported modes and cycles through all of them', () => {
  assert.equal(isThemeMode('auto'), true)
  assert.equal(isThemeMode('light'), true)
  assert.equal(isThemeMode('dark'), true)
  assert.equal(isThemeMode('sepia'), false)
  assert.equal(nextThemeMode('auto'), 'light')
  assert.equal(nextThemeMode('light'), 'dark')
  assert.equal(nextThemeMode('dark'), 'auto')
})

test('auto delegates to terminal colors while forced modes own the full surface', () => {
  assert.deepEqual(themeFor('auto'), {
    mode: 'auto',
    primary: undefined,
    gray: undefined,
    dark: undefined,
    background: undefined,
    dimSecondary: true,
    inverseButton: true,
  })

  assert.equal(themeFor('light').background, '#ffffff')
  assert.equal(themeFor('light').primary, '#18181b')
  assert.equal(themeFor('dark').background, '#18181b')
  assert.equal(themeFor('dark').primary, '#ffffff')
})
