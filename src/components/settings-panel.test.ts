import assert from 'node:assert/strict'
import test from 'node:test'
import {displayWidth} from '../lib/format.js'

const stripAnsi = (text: string) => text.replace(/\x1b\[[0-9;]*m/g, '')

test('settings page lists the folder and quality on one frame', async () => {
  const [{default: React}, {renderToString}, {SettingsPanel}, {ThemeProvider}] = await Promise.all([
    import('react'),
    import('ink'),
    import('./settings-panel.js'),
    import('../theme.js'),
  ])

  const width = 40
  const rendered = stripAnsi(
    renderToString(
      React.createElement(
        ThemeProvider,
        {
          mode: 'auto',
          children: React.createElement(SettingsPanel, {
            width,
            outDir: '/Users/bang/Downloads',
            quality: 'ask',
            browser: 'off',
            themeMode: 'auto',
            onOutDir: () => {},
            onQuality: () => {},
            onBrowser: () => {},
            onTheme: () => {},
            onClose: () => {},
            onEditingChange: () => {},
            editingRef: {current: false},
            actionRef: {current: () => {}},
            cancelRef: {current: () => {}},
            clickRef: {current: {}},
          }),
        },
      ),
    ),
  )
  const top = rendered.split('\n').find(line => line.includes('╭'))
  assert.equal(displayWidth(top ?? ''), width)
  assert.match(rendered, /保存位置/)
  assert.match(rendered, /每次选择/)
  assert.match(rendered, /清晰度/)
  assert.match(rendered, /登录/)
  assert.match(rendered, /不使用/)
  assert.match(rendered, /主题/)
})
