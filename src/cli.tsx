import React from 'react'
import {createRequire} from 'node:module'
import {render} from 'ink'
import {App, type Outcome} from './app.js'
import {captureFrames} from './lib/click-map.js'
import {parseArgs, resolveOutDir} from './lib/args.js'
import {loadSettings} from './lib/settings.js'
import {readClipboard} from './lib/clipboard.js'
import {isProbablyUrl} from './lib/platforms.js'

// read at runtime from the shipped package.json so npm version bumps
// can't drift from a hardcoded constant
const VERSION: string = createRequire(import.meta.url)('../package.json').version

const HELP = `
  bangget — 贴上链接，帮你 get。

  用法
    $ bangget [链接]

  例子
    $ bangget https://youtu.be/dQw4w9WgXcQ
    $ bangget -o ~/Movies https://youtu.be/dQw4w9WgXcQ
    $ bangget --mp3 https://youtu.be/dQw4w9WgXcQ
    $ bangget                （打开后再贴链接）

  选项
    -o, --output <目录>  保存位置（默认 ~/Downloads）
    --best               直接下最高清晰度
    --mp3                只下音频
    --theme <模式>       这次用 auto、light 或 dark
    --browser <浏览器>   这次用 off、safari、chrome、edge 或 firefox 的登录状态
    -h, --help           看这份说明
    -v, --version        版本

  打开后按 Ctrl+O 进入设置，可改保存位置、清晰度、登录用的浏览器和主题，下次仍生效。
  登录状态只在本机读取，不会上传。上面的 -o、--best、--mp3、--theme、--browser 只影响这一次。
  下完后会在访达或文件管理器里定位到文件。
  系统里已有 yt-dlp 时，bangget 直接用它，不会自动升级。
  否则使用 ~/.bangget/bin 里的那份，并在启动时更新。
  由 yt-dlp 支持：YouTube、哔哩哔哩、X、Instagram、Threads、TikTok 等 1800+ 站点。
`

const args = parseArgs(process.argv.slice(2))

if (args.error) {
  console.error(`bangget: ${args.error}\n用法见 bangget --help`)
  process.exit(1)
}

if (args.help) {
  console.log(HELP)
  process.exit(0)
}

if (args.version) {
  console.log(VERSION)
  process.exit(0)
}

const saved = loadSettings()

let outDir: string
try {
  outDir = resolveOutDir(args.outDir ?? saved.outDir)
} catch (error) {
  if (args.outDir) {
    console.error(`bangget: ${error instanceof Error ? error.message : String(error)}`)
    process.exit(1)
  }
  // a saved folder that disappeared should not block startup
  outDir = resolveOutDir()
}

const initialUrl = args.initialUrl
const initialThemeMode = args.themeMode ?? saved.theme ?? 'auto'
const quality = args.format ?? saved.quality
const browser = args.browser ?? saved.browser ?? 'off'

const isTTY = Boolean(process.stdout.isTTY)

// no url given — offer the clipboard url (⇥ to paste) when it already holds one
let clipboardUrl: string | undefined
if (!initialUrl && isTTY) {
  const clipped = readClipboard().trim()
  // reject multi-line clipboard content — new URL() silently strips newlines
  if (clipped && !/\s/.test(clipped) && isProbablyUrl(clipped)) clipboardUrl = clipped
}
const enterAltScreen = () => process.stdout.write('\x1b[?1049h\x1b[H')
// also switch mouse tracking off — a crash can skip React effect cleanup
const leaveAltScreen = () => process.stdout.write('\x1b[?1006l\x1b[?1000l\x1b[?1049l')

if (isTTY) {
  enterAltScreen()
  process.on('exit', leaveAltScreen)
  // restore the terminal BEFORE a crash prints, or the stack trace is
  // wiped along with the alternate screen and the app looks like it
  // silently quit
  for (const event of ['uncaughtException', 'unhandledRejection'] as const) {
    process.on(event, (error: unknown) => {
      leaveAltScreen()
      console.error(error)
      process.exit(1)
    })
  }
}

let outcome: Outcome = {}
const {waitUntilExit} = render(
  <App
    initialUrl={initialUrl}
    clipboardUrl={clipboardUrl}
    initialThemeMode={initialThemeMode}
    outDir={outDir}
    quality={quality}
    browser={browser}
    onOutcome={result => (outcome = result)}
  />,
  // keep a copy of every frame so clicks can be hit-tested against it
  {stdout: captureFrames(process.stdout)},
)

await waitUntilExit()

if (isTTY) leaveAltScreen()
if (outcome.filepath) {
  console.log(`✓ 下好了 → ${outcome.filepath}`)
}
