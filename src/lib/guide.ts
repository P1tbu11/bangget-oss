/** Shell commands. They are not typed into the paste box. */
export const GUIDE_NOTE = '在终端里输入，不要填进这个框'
export const GUIDE: Array<[string, string]> = [
  ['bangget -o ~/Movies', '换个文件夹'],
  ['bangget --best', '不用选清晰度'],
  ['bangget --mp3', '只要音频'],
]

/** Home-screen footer. Theme is appended by the app. */
export function homeHints(hasHistory: boolean): Array<[string, string]> {
  const hints: Array<[string, string]> = [['↵', 'bangget']]
  if (hasHistory) hints.push(['↑', '历史'])
  hints.push(['?', '说明'], ['^c', '退出'])
  return hints
}

/** `?` opens help only on an empty paste box. A query string still types the character. */
export function isHelpShortcut(input: string, fieldEmpty: boolean): boolean {
  return fieldEmpty && input === '?'
}
