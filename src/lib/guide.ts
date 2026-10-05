/** Home-screen footer. Theme is appended by the app. */
export function homeHints(hasHistory: boolean): Array<[string, string]> {
  const hints: Array<[string, string]> = [['↵', 'bangget']]
  if (hasHistory) hints.push(['↑', '历史'])
  hints.push(['^o', '设置'], ['^c', '退出'])
  return hints
}

/** Error screen. The login message tells the user to press Ctrl+O, so the key is listed here too. */
export function errorHints(): Array<[string, string]> {
  return [
    ['↵', '重试'],
    ['^o', '设置'],
    ['^c', '退出'],
  ]
}

/** Ctrl+O opens settings on the home screen and on the error screen that asks for it. */
export function settingsShortcut(phase: string): boolean {
  return phase === 'input' || phase === 'error'
}
