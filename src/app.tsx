import React, {useCallback, useEffect, useRef, useState} from 'react'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {Box, Text, useApp, useInput, useStdout} from 'ink'
import SelectInput, {type IndicatorProps, type ItemProps} from 'ink-select-input'
import Spinner from 'ink-spinner'
import {FramedInput} from './components/framed-input.js'
import {FullScreen} from './components/fullscreen.js'
import {Logo} from './components/logo.js'
import {Panel} from './components/panel.js'
import {ProgressBar} from './components/progress-bar.js'
import {Shortcuts} from './components/shortcuts.js'
import {TextInput} from './components/text-input.js'
import {clickTargetAt, findFrameRow, frameRowSpan, type ClickTarget} from './lib/click-map.js'
import {formatBytes, formatDuration, formatEta, formatSpeed, shortenPath, truncate, wrapText} from './lib/format.js'
import {errorHints, homeHints, settingsShortcut} from './lib/guide.js'
import {addToHistory, loadHistory} from './lib/history.js'
import {SITE_LINE, detectPlatform, isProbablyUrl, type Platform} from './lib/platforms.js'
import {homePath, updateSettings, type BrowserLogin, type Quality} from './lib/settings.js'
import {revealInFolder, revealLabel} from './lib/reveal.js'
import {useMouseClick} from './lib/use-mouse-click.js'
import {SettingsPanel} from './components/settings-panel.js'
import {nextThemeMode, ThemeProvider, type ThemeMode, useTheme} from './theme.js'
import {
  buildChoices,
  choiceForQuality,
  download,
  ensureYtDlp,
  findFfmpeg,
  probe,
  type DownloadChoice,
  type DownloadProgress,
  type VideoInfo,
} from './lib/ytdlp.js'

const OUT_DIR = path.join(os.homedir(), 'Downloads')
const ACTION = 'bangget'
const DONE_LABEL = '↵ 再来一条'
const TAGLINE = '贴上链接，帮你 get'

const choiceLabel = (choice: DownloadChoice) => `${choice.kind === 'audio' ? '♪ ' : '▶ '}${choice.label}`

function ChoiceIndicator({isSelected}: IndicatorProps) {
  const theme = useTheme()
  return (
    <Box marginRight={1}>
      <Text color={theme.primary}>{isSelected ? '❯' : ' '}</Text>
    </Box>
  )
}

function ChoiceItem({isSelected, label}: ItemProps) {
  const theme = useTheme()
  return (
    <Text color={theme.primary} bold={isSelected}>
      {label}
    </Text>
  )
}

// explicit blank lines — empty <Box height={1}/> spacers can collapse, and
// ink boxes default to flexShrink=1, so spacers are the first thing yoga
// crushes when content overflows the terminal
const Gap = ({lines = 1}: {lines?: number}) => (
  <Box flexDirection="column" flexShrink={0}>
    {Array.from({length: lines}, (_, i) => (
      <Text key={i}> </Text>
    ))}
  </Box>
)

// fixed-width slots — the centered line must not change width as values tick,
// otherwise the whole layout shifts on every progress update
function partLabel(progress: DownloadProgress): string {
  // explains the bar resetting between files (video, then audio)
  return progress.totalParts > 1 ? `第 ${progress.part + 1}/${progress.totalParts} 段  ` : ''
}

function downloadMeta(progress: DownloadProgress): string {
  const speed = progress.speed ? formatSpeed(progress.speed) : ''
  const eta = progress.eta ? `剩余 ${formatEta(progress.eta)}` : ''
  return `${partLabel(progress)}${speed.padStart(10)}  ${eta.padEnd(12)}`
}

function indeterminateMeta(progress: DownloadProgress): string {
  const bytes = formatBytes(progress.downloadedBytes)
  const speed = progress.speed ? formatSpeed(progress.speed) : ''
  return `${partLabel(progress)}${bytes.padStart(8)}  ${speed.padEnd(10)}`
}

export type Outcome = {filepath?: string}

type Phase =
  | {name: 'input'; warning?: string}
  | {name: 'probing'; status: string}
  | {name: 'picking'}
  | {
      name: 'downloading'
      choice: DownloadChoice
      progress?: DownloadProgress
      processing: boolean
      refreshing?: boolean
    }
  | {name: 'done'; filepath: string; revealed: boolean}
  | {name: 'error'; message: string}

const HINTS: Record<Phase['name'], Array<[string, string]>> = {
  input: [
    ['↵', 'bangget'],
    ['^c', '退出'],
  ],
  probing: [
    ['esc', '取消'],
    ['^c', '退出'],
  ],
  picking: [
    ['↑↓', '选择'],
    ['↵', 'bangget'],
    ['esc', '返回'],
    ['^c', '退出'],
  ],
  downloading: [
    ['esc', '取消'],
    ['^c', '退出'],
  ],
  done: [['^c', '退出']],
  error: errorHints(),
}

type AppProps = {
  initialUrl?: string
  clipboardUrl?: string
  initialThemeMode?: ThemeMode
  outDir?: string
  quality?: Quality
  browser?: BrowserLogin
  onOutcome: (outcome: Outcome) => void
}

export function App({initialThemeMode = 'auto', ...props}: AppProps) {
  const [themeMode, setThemeMode] = useState(initialThemeMode)
  const applyTheme = useCallback((mode: ThemeMode) => {
    setThemeMode(mode)
    updateSettings({theme: mode})
  }, [])
  const cycleTheme = useCallback(() => {
    setThemeMode(mode => {
      const next = nextThemeMode(mode)
      updateSettings({theme: next})
      return next
    })
  }, [])

  return (
    <ThemeProvider mode={themeMode}>
      <AppContent {...props} applyTheme={applyTheme} cycleTheme={cycleTheme} />
    </ThemeProvider>
  )
}

function AppContent({
  initialUrl,
  clipboardUrl,
  outDir: initialOutDir = OUT_DIR,
  quality: initialQuality = 'ask',
  browser: initialBrowser = 'off',
  onOutcome,
  applyTheme,
  cycleTheme,
}: {
  initialUrl?: string
  clipboardUrl?: string
  outDir?: string
  quality?: Quality
  browser?: BrowserLogin
  onOutcome: (outcome: Outcome) => void
  applyTheme: (mode: ThemeMode) => void
  cycleTheme: () => void
}) {
  const theme = useTheme()
  const {exit} = useApp()
  const {stdout} = useStdout()
  const [url, setUrl] = useState(initialUrl ?? '')
  const [urlInput, setUrlInput] = useState('')
  const [history, setHistory] = useState(loadHistory)
  const [platform, setPlatform] = useState<Platform>()
  const [info, setInfo] = useState<VideoInfo>()
  const [choices, setChoices] = useState<DownloadChoice[]>([])
  const ytdlpRef = useRef('')
  const highlightRef = useRef(0) // choice under the cursor, for the ↵ hint click
  const infoJsonRef = useRef<string | undefined>(undefined)
  const abortRef = useRef<AbortController | undefined>(undefined)
  const [phase, setPhase] = useState<Phase>(initialUrl ? {name: 'probing', status: '准备中…'} : {name: 'input'})
  const [outDir, setOutDir] = useState(initialOutDir)
  const [quality, setQuality] = useState<Quality>(initialQuality)
  const [browser, setBrowser] = useState<BrowserLogin>(initialBrowser)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settingsEditing, setSettingsEditing] = useState(false)
  const settingsEditingRef = useRef(false)
  const settingsActionRef = useRef<() => void>(() => {})
  const settingsCancelRef = useRef<() => void>(() => {})
  const settingsClickRef = useRef<Record<string, () => void>>({})
  const outDirRef = useRef(initialOutDir)
  const qualityRef = useRef<Quality>(initialQuality)
  const browserRef = useRef<BrowserLogin>(initialBrowser)
  outDirRef.current = outDir
  qualityRef.current = quality
  browserRef.current = browser

  const columns = stdout?.columns && stdout.columns > 0 ? stdout.columns : 80
  const boxWidth = Math.max(14, Math.min(64, columns - 6))
  const contentWidth = Math.max(10, Math.min(columns - 4, 78))

  const startDownload = useCallback((choice: DownloadChoice, pageUrl: string) => {
    const controller = new AbortController()
    abortRef.current = controller
    setPhase({name: 'downloading', choice, processing: false})
    void (async () => {
      const handlers = {
        onProgress: (progress: DownloadProgress) =>
          setPhase(prev => (prev.name === 'downloading' ? {...prev, progress, processing: false} : prev)),
        onProcessing: () =>
          setPhase(prev => (prev.name === 'downloading' ? {...prev, processing: true} : prev)),
      }
      try {
        const ffmpegLocation = await findFfmpeg()
        const dir = outDirRef.current
        await fs.mkdir(dir, {recursive: true})
        const base = {ytdlp: ytdlpRef.current, ffmpegLocation, url: pageUrl, choice, outDir: dir, browser: browserRef.current}
        let filepath: string
        try {
          // reuse the probe's metadata — starts immediately instead of re-extracting
          filepath = await download({...base, infoJsonPath: infoJsonRef.current}, handlers, controller.signal)
        } catch (error) {
          if (controller.signal.aborted) throw error
          // media urls in the cached info can expire — retry with a fresh extraction
          setPhase(prev =>
            prev.name === 'downloading' ? {...prev, progress: undefined, refreshing: true} : prev,
          )
          filepath = await download(base, handlers, controller.signal)
        }
        onOutcome({filepath})
        setHistory(addToHistory(pageUrl))
        setPhase({name: 'done', filepath, revealed: revealInFolder(filepath)})
      } catch (error) {
        if (controller.signal.aborted) return
        setPhase({name: 'error', message: error instanceof Error ? error.message : String(error)})
      }
    })()
  }, [onOutcome])

  const startProbe = useCallback(async (targetUrl: string) => {
    const controller = new AbortController()
    abortRef.current = controller
    setPlatform(detectPlatform(targetUrl))
    setPhase({name: 'probing', status: '准备中…'})
    try {
      const ytdlp =
        ytdlpRef.current ||
        (await ensureYtDlp(status => setPhase({name: 'probing', status}), controller.signal))
      ytdlpRef.current = ytdlp
      if (controller.signal.aborted) return
      setPhase({name: 'probing', status: '正在获取视频信息…'})
      const {info: videoInfo, infoJsonPath} = await probe(ytdlp, targetUrl, controller.signal, browserRef.current)
      if (controller.signal.aborted) return
      infoJsonRef.current = infoJsonPath
      setInfo(videoInfo)
      const built = buildChoices(videoInfo)
      setChoices(built)
      highlightRef.current = 0
      const selected = qualityRef.current
      if (selected !== 'ask') {
        startDownload(choiceForQuality(built, selected), targetUrl)
        return
      }
      setPhase({name: 'picking'})
    } catch (error) {
      if (controller.signal.aborted) return
      setPhase({name: 'error', message: error instanceof Error ? error.message : String(error)})
    }
  }, [startDownload])

  useEffect(() => {
    if (initialUrl) void startProbe(initialUrl)
  }, [initialUrl, startProbe])

  const resetToInput = useCallback(() => {
    setUrl('')
    setUrlInput('')
    setPlatform(undefined)
    setInfo(undefined)
    setChoices([])
    setPhase({name: 'input'})
  }, [])

  const cancelRun = useCallback(() => {
    abortRef.current?.abort()
    resetToInput()
    setUrlInput(url) // keep the link around so a cancel isn't destructive
  }, [resetToInput, url])

  // Settings only render on the home screen. From the error screen, come back
  // with the failed link still in the box so a browser change can be retried.
  const openSettings = () => {
    if (phase.name === 'error') {
      setPhase({name: 'input'})
      setUrlInput(current => current || url)
    }
    setSettingsOpen(true)
  }

  useInput(
    (input, key) => {
      if (key.ctrl && input === 't') {
        cycleTheme()
        return
      }
      if (key.ctrl && input === 'o' && settingsShortcut(phase.name)) {
        if (phase.name === 'input' && settingsOpen) closeSettings()
        else openSettings()
        return
      }
      if (key.escape && phase.name === 'input' && settingsOpen && !settingsEditingRef.current) {
        setSettingsOpen(false)
        setSettingsEditing(false)
        return
      }
      if (key.escape && (phase.name === 'picking' || phase.name === 'error' || phase.name === 'done')) resetToInput()
      if (key.escape && (phase.name === 'probing' || phase.name === 'downloading')) cancelRun()
      if (key.return && (phase.name === 'error' || phase.name === 'done')) resetToInput()
    },
    {isActive: Boolean(process.stdin.isTTY)},
  )

  const handleUrlSubmit = (value: string) => {
    const trimmed = value.trim()
    if (!isProbablyUrl(trimmed)) {
      setPhase({name: 'input', warning: '这不像链接，请贴完整网址'})
      return
    }
    setUrl(trimmed)
    setSettingsOpen(false)
    setSettingsEditing(false)
    void startProbe(trimmed)
  }

  const clipboardOffered = Boolean(clipboardUrl) && urlInput === ''
  const clipboardAccepted = Boolean(clipboardUrl) && urlInput === clipboardUrl

  const handlePick = (item: {value: number}) => {
    const choice = choices[item.value]
    if (choice) startDownload(choice, url)
  }

  const closeSettings = () => {
    setSettingsOpen(false)
    setSettingsEditing(false)
  }
  const applyOutDir = (resolved: string) => {
    setOutDir(resolved)
    const downloads = path.join(os.homedir(), 'Downloads')
    updateSettings({outDir: resolved === downloads ? null : homePath(resolved)})
  }
  const applyQuality = (next: Quality) => {
    setQuality(next)
    updateSettings({quality: next})
  }
  const applyBrowser = (next: BrowserLogin) => {
    setBrowser(next)
    updateSettings({browser: next === 'off' ? null : next})
  }

  const hints: Array<[string, string]> =
    phase.name === 'input' && settingsOpen
      ? settingsEditing
        ? [
            ['↵', '确定'],
            ['esc', '取消'],
            ['^c', '退出'],
          ]
        : [
            ['↑↓', '选择'],
            ['←→', '切换'],
            ['↵', '修改'],
            ['esc', '返回'],
            ['^c', '退出'],
            ['^t', `主题:${theme.mode}`],
          ]
      : phase.name === 'input'
        ? [...homeHints(history.length > 0), ['^t', `主题:${theme.mode}`]]
        : [...HINTS[phase.name], ['^t', `主题:${theme.mode}`]]

  // Anything a mouse user would expect to press is clickable. Targets are
  // found by their text in the rendered frame (see lib/click-map.ts), so
  // there is no layout math to keep in sync.
  const hintAction = (key: string): (() => void) | undefined => {
    if (key === '^c') return () => exit()
    if (key === '^t') return cycleTheme
    if (key === '^o') return () => (phase.name === 'input' && settingsOpen ? closeSettings() : openSettings())
    if (key === 'esc') {
      if (phase.name === 'probing' || phase.name === 'downloading') return cancelRun
      if (phase.name === 'input' && settingsOpen) {
        return () => (settingsEditingRef.current ? settingsCancelRef.current() : closeSettings())
      }
      return resetToInput
    }
    if (key === '↵') {
      if (phase.name === 'input' && settingsOpen) return () => settingsActionRef.current()
      if (phase.name === 'input') return () => handleUrlSubmit(urlInput)
      if (phase.name === 'picking') return () => handlePick({value: highlightRef.current})
      if (phase.name === 'error' || phase.name === 'done') return resetToInput
    }
    return undefined // ↑↓ / ↑ stay keyboard-only
  }
  const clickTargets: ClickTarget[] = []
  if (phase.name === 'input' && settingsOpen && !settingsEditing) {
    for (const label of ['保存位置', '清晰度', '登录', '主题']) {
      clickTargets.push({match: label, action: () => settingsClickRef.current[label]?.()})
    }
  }
  if (phase.name === 'input' && !settingsOpen) {
    // the frame button rows above/below the label are part of the button
    clickTargets.push({match: `  ${ACTION}  `, padY: 1, action: () => handleUrlSubmit(urlInput)})
  }
  if (phase.name === 'picking') {
    for (const [index, choice] of choices.entries()) {
      clickTargets.push({match: choiceLabel(choice), action: () => handlePick({value: index})})
    }
  }
  if (phase.name === 'done') {
    clickTargets.push({match: DONE_LABEL, padX: 4, padY: 1, action: resetToInput})
  }
  for (const [key, label] of hints) {
    const action = hintAction(key)
    if (action) clickTargets.push({match: `${key} ${label}`, action})
  }

  useMouseClick(
    (x, y) => {
      // the logo takes you home — it's the 3 rows one gap above the tagline
      const taglineRow = findFrameRow(TAGLINE)
      if (taglineRow > 3 && y - 1 >= taglineRow - 4 && y - 1 <= taglineRow - 2) {
        const span = frameRowSpan(y - 1)
        if (span && x >= span[0] - 1 && x <= span[1] + 1) {
          if (phase.name === 'probing' || phase.name === 'downloading') cancelRun()
          else if (phase.name !== 'input') resetToInput()
          return
        }
      }
      clickTargetAt(x, y, clickTargets)?.action()
    },
    Boolean(process.stdin.isTTY),
  )

  return (
    <FullScreen>
      <Logo />
      <Gap />
      <Text color={theme.primary}>{TAGLINE}</Text>
      <Text color={theme.gray} dimColor={theme.dimSecondary}>{SITE_LINE}</Text>
      <Gap />

      {phase.name === 'input' && settingsOpen && (
        <Box flexDirection="column" alignItems="center">
          <SettingsPanel
            width={boxWidth}
            outDir={outDir}
            quality={quality}
            browser={browser}
            themeMode={theme.mode}
            onOutDir={applyOutDir}
            onQuality={applyQuality}
            onBrowser={applyBrowser}
            onTheme={applyTheme}
            onClose={closeSettings}
            onEditingChange={setSettingsEditing}
            editingRef={settingsEditingRef}
            actionRef={settingsActionRef}
            cancelRef={settingsCancelRef}
            clickRef={settingsClickRef}
          />
        </Box>
      )}

      {phase.name === 'input' && !settingsOpen && (
        <Box flexDirection="column" alignItems="center">
          <FramedInput title="贴个链接" width={boxWidth} button={ACTION}>
            <TextInput
              value={urlInput}
              onChange={setUrlInput}
              onSubmit={handleUrlSubmit}
              placeholder="https://youtube.com/watch?v=…"
              width={boxWidth - 6}
              history={history}
              submitOnPaste={isProbablyUrl}
              onTab={() => {
                if (clipboardOffered) setUrlInput(clipboardUrl!)
              }}
            />
          </FramedInput>
          {phase.warning ? (
            <Text color={theme.gray} dimColor={theme.dimSecondary}>✗ {phase.warning}</Text>
          ) : clipboardOffered ? (
            <Text color={theme.gray} dimColor={theme.dimSecondary}>剪贴板里有链接 — ⇥ 粘贴</Text>
          ) : clipboardAccepted ? (
            <Text color={theme.gray} dimColor={theme.dimSecondary}>来自剪贴板 — ↵ 开始下载</Text>
          ) : null}
        </Box>
      )}

      {phase.name === 'probing' && (
        <Box flexDirection="column" alignItems="center">
          <FramedInput title={platform ? platform.label : '贴个链接'} width={boxWidth} button={ACTION} buttonDim>
            <Text color={theme.gray} dimColor={theme.dimSecondary}>{url.length > boxWidth - 8 ? `${url.slice(0, boxWidth - 9)}…` : url}</Text>
          </FramedInput>
        </Box>
      )}

      {phase.name === 'picking' && platform && (
        <Box width={contentWidth}>
          <Box flexDirection="column" flexGrow={1} flexBasis={0} paddingTop={1} paddingRight={3}>
            {/* wrapped by hand so continuation lines stay flush left —
                ink's wrapping keeps the break's space as a 1-cell indent */}
            {wrapText(info?.title ?? '', Math.max(10, contentWidth - 41)).map((line, index) => (
              <Text key={index} bold color={theme.primary}>
                {line}
              </Text>
            ))}
            <Gap />
            <Text color={theme.gray} dimColor={theme.dimSecondary}>
              ▸ {platform.label}
              {info?.duration ? ` · ${formatDuration(info.duration)}` : ''}
              {info?.uploader ? ` · ${info.uploader}` : ''}
            </Text>
          </Box>
          <Panel title="下载" width={38}>
            <SelectInput
              indicatorComponent={ChoiceIndicator}
              itemComponent={ChoiceItem}
              items={choices.map((choice, index) => ({
                key: String(index),
                label: choiceLabel(choice),
                value: index,
              }))}
              onSelect={handlePick}
              onHighlight={item => (highlightRef.current = item.value)}
            />
          </Panel>
        </Box>
      )}

      {phase.name === 'downloading' && (
        <Box flexDirection="column" alignItems="center">
          <Text color={theme.gray} dimColor={theme.dimSecondary}>
            {info?.title ? `${truncate(info.title, 42)} · ` : ''}
            {phase.choice.label}
          </Text>
          <Gap />
          {/* every branch is exactly three rows — bar, gap, meta — so the layout never jumps */}
          {phase.processing ? (
            <>
              <ProgressBar percent={1} />
              <Gap />
              <Text>
                <Text color={theme.primary}>
                  <Spinner type="dots" />
                </Text>
                <Text color={theme.gray} dimColor={theme.dimSecondary}> 处理中…</Text>
              </Text>
            </>
          ) : phase.progress?.totalBytes ? (
            <>
              <ProgressBar percent={phase.progress.downloadedBytes / phase.progress.totalBytes} />
              <Gap />
              <Text color={theme.gray} dimColor={theme.dimSecondary}>{downloadMeta(phase.progress)}</Text>
            </>
          ) : phase.progress ? (
            <>
              <Text>
                <Text color={theme.primary}>
                  <Spinner type="dots" />
                </Text>
                <Text color={theme.gray} dimColor={theme.dimSecondary}> 下载中…</Text>
              </Text>
              <Gap />
              <Text color={theme.gray} dimColor={theme.dimSecondary}>{indeterminateMeta(phase.progress)}</Text>
            </>
          ) : (
            <>
              <ProgressBar percent={0} />
              <Gap />
              <Text>
                <Text color={theme.primary}>
                  <Spinner type="dots" />
                </Text>
                <Text color={theme.gray} dimColor={theme.dimSecondary}>
                  {phase.refreshing ? ' 链接过期了，正在重新获取…' : ' 开始下载…'}
                </Text>
              </Text>
            </>
          )}
        </Box>
      )}

      {phase.name === 'done' && (
        <Box flexDirection="column" alignItems="center">
          <Text>
            <Text bold color={theme.primary}>✓ 下好了 </Text>
            <Text color={theme.primary}>{phase.revealed ? revealLabel(process.platform) : '文件在：'}</Text>
          </Text>
          <Text color={theme.gray} dimColor={theme.dimSecondary}>{shortenPath(phase.filepath, os.homedir(), 60)}</Text>
          <Gap />
          <Box
            borderStyle="round"
            borderColor={theme.gray}
            borderDimColor={theme.dimSecondary}
            borderBackgroundColor={theme.background}
            paddingX={3}
          >
            <Text bold color={theme.primary}>{DONE_LABEL}</Text>
          </Box>
        </Box>
      )}

      {phase.name === 'error' && (
        <Box flexDirection="column" alignItems="center" width={Math.max(10, Math.min(columns - 6, 72))}>
          <Text bold color={theme.primary}>✗ {phase.message}</Text>
        </Box>
      )}

      {hints.length > 0 ? (
        <>
          <Gap lines={2} />
          <Shortcuts
            items={hints}
            leading={
              phase.name === 'probing' ? (
                <Text>
                  <Text color={theme.primary}>
                    <Spinner type="dots" />
                  </Text>
                  <Text color={theme.gray} dimColor={theme.dimSecondary}> {phase.status}</Text>
                </Text>
              ) : undefined
            }
          />
        </>
      ) : null}
    </FullScreen>
  )
}
