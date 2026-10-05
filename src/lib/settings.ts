import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {isThemeMode, type ThemeMode} from '../theme.js'

/** `ask` opens the picker. The rest skip it and pick a row after probing. */
export const QUALITIES = ['ask', 'best', '1080', '720', 'mp3'] as const
export type Quality = (typeof QUALITIES)[number]

export type Settings = {
  /** Unset means ~/Downloads. Stored as the user typed it, with ~ kept. */
  outDir?: string
  quality: Quality
  theme?: ThemeMode
}

const defaultFile = () => path.join(os.homedir(), '.config', 'bangget', 'settings.json')

export function qualityLabel(quality: Quality): string {
  switch (quality) {
    case 'ask':
      return '每次选择'
    case 'best':
      return '最高清晰度'
    case '1080':
      return '1080p'
    case '720':
      return '720p'
    case 'mp3':
      return '只要音频'
  }
}

export function stepQuality(quality: Quality, direction: 1 | -1): Quality {
  const index = QUALITIES.indexOf(quality)
  return QUALITIES[(index + direction + QUALITIES.length) % QUALITIES.length]!
}

export function isQuality(value: unknown): value is Quality {
  return typeof value === 'string' && (QUALITIES as readonly string[]).includes(value)
}

/** `~/Downloads` form, without truncating. */
export function homePath(filepath: string, home = os.homedir()): string {
  if (filepath === home || filepath.startsWith(home + path.sep)) return `~${filepath.slice(home.length)}`
  return filepath
}

export function loadSettings(file = defaultFile()): Settings {
  try {
    const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'))
    if (!parsed || typeof parsed !== 'object') return {quality: 'ask'}
    const record = parsed as Record<string, unknown>
    const settings: Settings = {quality: isQuality(record.quality) ? record.quality : 'ask'}
    if (typeof record.outDir === 'string' && record.outDir.trim()) settings.outDir = record.outDir
    if (isThemeMode(record.theme)) settings.theme = record.theme
    return settings
  } catch {
    return {quality: 'ask'}
  }
}

export function saveSettings(settings: Settings, file = defaultFile()): void {
  const payload: Settings = {quality: settings.quality}
  if (settings.outDir) payload.outDir = settings.outDir
  if (settings.theme) payload.theme = settings.theme
  try {
    fs.mkdirSync(path.dirname(file), {recursive: true})
    fs.writeFileSync(file, `${JSON.stringify(payload, null, 2)}\n`)
  } catch {
    // a preference write must not take down a download
  }
}

/** Merge a change into the saved file. `null` clears that field. */
export function updateSettings(
  patch: {outDir?: string | null; quality?: Quality; theme?: ThemeMode | null},
  file = defaultFile(),
): Settings {
  const current = loadSettings(file)
  const next: Settings = {quality: patch.quality ?? current.quality}
  const outDir = patch.outDir === null ? undefined : (patch.outDir ?? current.outDir)
  const theme = patch.theme === null ? undefined : (patch.theme ?? current.theme)
  if (outDir) next.outDir = outDir
  if (theme) next.theme = theme
  saveSettings(next, file)
  return next
}
