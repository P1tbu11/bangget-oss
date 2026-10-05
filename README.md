# bangget

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
  <img src="assets/logo-light.svg" alt="bangget" width="336">
</picture>

paste. bangget. done.

Download videos from YouTube, X/Twitter, Instagram, Threads, TikTok and
1,800+ other sites — right from your terminal. Paste a url, pick a
resolution (or audio-only mp3), done. No popups, no fake download buttons,
no sketchy redirects.

bangget is a derivative of [yoinks](https://github.com/pablostanley/yoinks)
by Pablo Stanley. The MIT license and the original copyright notice stay in
[LICENSE](LICENSE).

## Install

From this checkout:

```sh
npm install
npm run build
npm link
```

Requires Node 18+. Everything else (yt-dlp, ffmpeg) is fetched or bundled
automatically. This package is not published to npm.

## Usage

```sh
$ bangget https://youtu.be/dQw4w9WgXcQ    # straight to the format picker
$ bangget                                 # prompts for a url
$ bangget --theme light                   # force the light palette
```

bangget takes over the terminal (full-screen, centered — and restores your
scrollback on exit). Pick a format with ↑/↓ (or j/k, or number keys) and
hit enter. `esc` goes back, `^c` quits. Or just use the mouse — the bangget
button, the format list and the footer hints are all clickable, and
clicking the logo takes you back home. Files are saved to `~/Downloads`.
When a download finishes, bangget reveals that file in Finder (macOS),
Explorer (Windows), or the file manager (Linux). The path is printed again
when you quit.

The default `auto` theme uses your terminal's own foreground and background,
so it follows light and dark terminal themes without guessing. Press `^t` or
click the theme control in the footer to cycle through `auto`, `light`, and
`dark` for the current session. Use `--theme auto`, `--theme light`, or
`--theme dark` to choose the starting theme for one launch.

## How it works

- Powered by [yt-dlp](https://github.com/yt-dlp/yt-dlp). On first run,
  bangget downloads the standalone yt-dlp binary to `~/.bangget/bin` —
  no Python required. If you already have yt-dlp installed, it uses yours.
- ffmpeg (needed for merging high-res streams and mp3 extraction) is found
  on your PATH, with `ffmpeg-static` as a bundled fallback.
- Recent urls are stored in `~/.config/bangget/history.json`.
- The UI is [Ink](https://github.com/vadimdemedes/ink) — React for the
  terminal.

## Development

```sh
npm install
npm run build        # bundle to dist/ with tsup
npm run dev          # rebuild on change
node dist/cli.js <url>
npm test
npm run typecheck
```

To try it as a global command without publishing: `npm link`, then run
`bangget` anywhere.

## Roadmap

- [ ] `--best` / `--mp3` flags to skip the picker (scriptable mode)
- [ ] `-o <dir>` to choose the output folder
- [ ] Playlist / thread-with-multiple-videos support
- [ ] Clipboard detection: launch bare and auto-suggest the url you copied
- [ ] Self-update for the bundled yt-dlp binary (`yt-dlp -U`)

## A note on fair use

bangget is a personal-archiving tool. Downloading content may violate a
platform's terms of service — only download what you have the right to
keep, and be excellent to creators.

## License

[MIT](LICENSE). Copyright (c) 2026 Pablo Stanley.
