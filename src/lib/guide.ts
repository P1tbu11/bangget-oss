/** Home-screen footer. Theme is appended by the app. */
export function homeHints(hasHistory: boolean): Array<[string, string]> {
  const hints: Array<[string, string]> = [['↵', 'bangget']]
  if (hasHistory) hints.push(['↑', '历史'])
  hints.push(['^o', '设置'], ['^c', '退出'])
  return hints
}
