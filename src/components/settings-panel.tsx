import React, {useState} from 'react'
import {Box, Text, useInput} from 'ink'
import {TextInput} from './text-input.js'
import {Panel} from './panel.js'
import {displayWidth, truncate} from '../lib/format.js'
import {resolveOutDir} from '../lib/args.js'
import {browserLabel, homePath, qualityLabel, stepBrowser, stepQuality, type BrowserLogin, type Quality} from '../lib/settings.js'
import {stepTheme, type ThemeMode, useTheme} from '../theme.js'

const ROWS = ['path', 'quality', 'browser', 'theme'] as const
type Row = (typeof ROWS)[number]

const LABEL: Record<Row, string> = {
  path: '保存位置',
  quality: '清晰度',
  browser: '登录',
  theme: '主题',
}

/** Pad to the widest label so the values line up. 保存位置 is 8 columns. */
function padLabel(label: string): string {
  return label + ' '.repeat(Math.max(0, 8 - displayWidth(label)))
}

export function SettingsPanel({
  width,
  outDir,
  quality,
  browser,
  themeMode,
  onOutDir,
  onQuality,
  onBrowser,
  onTheme,
  onClose,
  onEditingChange,
  editingRef,
  actionRef,
  cancelRef,
  clickRef,
}: {
  width: number
  outDir: string
  quality: Quality
  browser: BrowserLogin
  themeMode: ThemeMode
  onOutDir: (resolved: string) => void
  onQuality: (quality: Quality) => void
  onBrowser: (browser: BrowserLogin) => void
  onTheme: (mode: ThemeMode) => void
  onClose: () => void
  onEditingChange: (editing: boolean) => void
  editingRef: {current: boolean}
  actionRef: {current: () => void}
  cancelRef: {current: () => void}
  clickRef: {current: Record<string, () => void>}
}) {
  const theme = useTheme()
  const [row, setRow] = useState(0)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const valueWidth = Math.max(8, width - 18)

  const beginEdit = () => {
    setDraft(homePath(outDir))
    setError('')
    setEditing(true)
    onEditingChange(true)
  }

  const endEdit = () => {
    setEditing(false)
    setError('')
    onEditingChange(false)
  }

  const commit = (raw: string) => {
    try {
      onOutDir(resolveOutDir(raw))
      endEdit()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : String(caught))
    }
  }

  const activate = (index: number, direction: 1 | -1 = 1, fromArrow = false) => {
    const current = ROWS[index] ?? 'path'
    if (current === 'path') {
      if (!fromArrow) beginEdit()
      return
    }
    if (current === 'quality') onQuality(stepQuality(quality, direction))
    if (current === 'browser') onBrowser(stepBrowser(browser, direction))
    if (current === 'theme') onTheme(stepTheme(themeMode, direction))
  }

  editingRef.current = editing
  actionRef.current = () => (editing ? commit(draft) : activate(row))
  cancelRef.current = endEdit
  clickRef.current = {
    保存位置: () => {
      setRow(0)
      beginEdit()
    },
    清晰度: () => {
      setRow(1)
      onQuality(stepQuality(quality, 1))
    },
    登录: () => {
      setRow(2)
      onBrowser(stepBrowser(browser, 1))
    },
    主题: () => {
      setRow(3)
      onTheme(stepTheme(themeMode, 1))
    },
  }

  useInput(
    (_input, key) => {
      if (key.escape) {
        onClose()
        return
      }
      if (key.upArrow) setRow(index => Math.max(0, index - 1))
      if (key.downArrow) setRow(index => Math.min(ROWS.length - 1, index + 1))
      if (key.leftArrow) activate(row, -1, true)
      if (key.rightArrow) activate(row, 1, true)
      if (key.return) activate(row, 1)
    },
    {isActive: !editing},
  )

  const valueFor = (name: Row): string => {
    if (name === 'path') return homePath(outDir)
    if (name === 'quality') return qualityLabel(quality)
    if (name === 'browser') return browserLabel(browser)
    return themeMode
  }

  return (
    <Panel title="设置" width={width}>
      {ROWS.map((name, index) => {
        const selected = index === row
        const color = selected ? theme.primary : theme.gray
        return (
          <Box key={name}>
            <Text color={color}>{selected ? '❯' : ' '} </Text>
            <Text color={color} bold={selected}>{`${padLabel(LABEL[name])}  `}</Text>
            {editing && selected && name === 'path' ? (
              <TextInput
                value={draft}
                onChange={setDraft}
                onSubmit={commit}
                onEscape={endEdit}
                placeholder="~/Downloads"
                width={valueWidth}
              />
            ) : (
              <Text color={color}>{truncate(valueFor(name), valueWidth)}</Text>
            )}
          </Box>
        )
      })}
      {error ? <Text color={theme.gray} dimColor={theme.dimSecondary}>✗ {error}</Text> : null}
    </Panel>
  )
}
