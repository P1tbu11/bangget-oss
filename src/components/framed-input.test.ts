import assert from 'node:assert/strict'
import test from 'node:test'
import {displayWidth} from '../lib/format.js'

const stripAnsi = (text: string) => text.replace(/\x1b\[[0-9;]*m/g, '')

test('CJK titles are two columns, so the frame border stays one line', async () => {
  assert.equal(displayWidth('贴个链接'), 8)
  assert.equal(displayWidth('Paste a link'), 12)

  const [{default: React}, {renderToString, Text}, {FramedInput}] = await Promise.all([
    import('react'),
    import('ink'),
    import('./framed-input.js'),
  ])

  const width = 40
  const rendered = stripAnsi(
    renderToString(
      React.createElement(FramedInput, {
        title: '贴个链接',
        width,
        button: 'bangget',
        children: React.createElement(Text, null, 'https://'),
      }),
    ),
  )
  const lines = rendered.split('\n').filter(line => line.trim().length > 0)
  assert.equal(lines.length, 3)
  const [top, middle, bottom] = lines
  const span = width + displayWidth('bangget') + 4
  assert.equal(displayWidth(top ?? ''), span)
  // renderToString drops the button label's trailing spaces; the row is still span wide
  assert.equal(displayWidth(middle ?? ''), span - 2)
  assert.equal(displayWidth(bottom ?? ''), span)
  assert.match(top ?? '', /^╭─ 贴个链接 ─+▄+$/)
  assert.match(bottom ?? '', /^╰─+▀+$/)
})
