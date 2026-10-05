import {spawn} from 'node:child_process'
import path from 'node:path'

export type RevealSpec = {command: string; args: string[]}

/** How to show a finished download. macOS selects the file; other desktops open its folder. */
export function revealSpec(platform: NodeJS.Platform, filepath: string): RevealSpec | undefined {
  if (platform === 'darwin') return {command: 'open', args: ['-R', filepath]}
  if (platform === 'win32') return {command: 'explorer', args: [`/select,${filepath}`]}
  if (platform === 'linux') return {command: 'xdg-open', args: [path.dirname(filepath)]}
  return undefined
}

export function revealLabel(platform: NodeJS.Platform): string {
  if (platform === 'darwin') return 'opened in Finder:'
  if (platform === 'win32') return 'opened in Explorer:'
  return 'opened the folder:'
}

/** Ask the OS file manager to show this file. False when this platform has no opener. */
export function revealInFolder(filepath: string): boolean {
  const spec = revealSpec(process.platform, filepath)
  if (!spec) return false
  try {
    const child = spawn(spec.command, spec.args, {stdio: 'ignore', detached: true})
    child.on('error', () => {})
    child.unref()
    return true
  } catch {
    return false
  }
}
