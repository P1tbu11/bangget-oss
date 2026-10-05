import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {isBrowser, type BrowserLogin} from './settings.js'
import {isThemeMode, type ThemeMode} from '../theme.js'

export type DownloadFormat = 'best' | 'mp3'

export type CliArgs = {
  help: boolean
  version: boolean
  initialUrl?: string
  themeMode?: ThemeMode
  outDir?: string
  format?: DownloadFormat
  browser?: BrowserLogin
  error?: string
}

export function parseArgs(args: string[]): CliArgs {
  const result: CliArgs = {help: false, version: false}
  const positional: string[] = []

  for (let index = 0; index < args.length; index++) {
    const arg = args[index]!
    if (arg === '-h' || arg === '--help') {
      result.help = true
    } else if (arg === '-v' || arg === '--version') {
      result.version = true
    } else if (arg === '--theme') {
      const value = args[++index]
      if (!value) return {...result, error: '--theme 需要一个值：auto、light 或 dark'}
      if (!isThemeMode(value)) return {...result, error: `未知主题“${value}”，请用 auto、light 或 dark`}
      result.themeMode = value
    } else if (arg.startsWith('--theme=')) {
      const value = arg.slice('--theme='.length)
      if (!isThemeMode(value)) return {...result, error: `未知主题“${value}”，请用 auto、light 或 dark`}
      result.themeMode = value
    } else if (arg === '-o' || arg === '--output') {
      const value = args[++index]
      if (!value || value.startsWith('-')) return {...result, error: '-o 需要一个目录'}
      result.outDir = value
    } else if (arg.startsWith('--output=')) {
      const value = arg.slice('--output='.length)
      if (!value) return {...result, error: '-o 需要一个目录'}
      result.outDir = value
    } else if (arg === '--browser') {
      const value = args[++index]
      if (!value) return {...result, error: '--browser 需要一个值：off、safari、chrome、edge 或 firefox'}
      if (!isBrowser(value)) return {...result, error: `未知浏览器“${value}”，请用 off、safari、chrome、edge 或 firefox`}
      result.browser = value
    } else if (arg.startsWith('--browser=')) {
      const value = arg.slice('--browser='.length)
      if (!isBrowser(value)) return {...result, error: `未知浏览器“${value}”，请用 off、safari、chrome、edge 或 firefox`}
      result.browser = value
    } else if (arg === '--best') {
      if (result.format === 'mp3') return {...result, error: '--best 和 --mp3 只能选一个'}
      result.format = 'best'
    } else if (arg === '--mp3') {
      if (result.format === 'best') return {...result, error: '--best 和 --mp3 只能选一个'}
      result.format = 'mp3'
    } else if (arg.startsWith('-')) {
      return {...result, error: `未知选项“${arg}”`}
    } else {
      positional.push(arg)
    }
  }

  if (positional.length > 1) return {...result, error: '一次只能给一个链接'}
  result.initialUrl = positional[0]
  return result
}

/** Default is ~/Downloads. A leading ~ is expanded. Existing files are rejected; missing directories are allowed. */
export function resolveOutDir(input?: string): string {
  const raw = input?.trim()
  const expanded =
    !raw ? path.join(os.homedir(), 'Downloads')
    : raw === '~' || raw.startsWith('~/') ? path.join(os.homedir(), raw.slice(raw === '~' ? 1 : 2))
    : raw
  const resolved = path.resolve(expanded)
  if (fs.existsSync(resolved) && !fs.statSync(resolved).isDirectory()) {
    throw new Error(`不是目录：${resolved}`)
  }
  return resolved
}
