# bangget

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
  <img src="assets/logo-light.svg" alt="bangget" width="336">
</picture>

贴上链接，帮你 get。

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
$ bangget -o ~/Movies https://www.bilibili.com/video/BV1xx
$ bangget --best https://youtu.be/dQw4w9WgXcQ
$ bangget --mp3 https://youtu.be/dQw4w9WgXcQ
$ bangget                                 # prompts for a url
$ bangget --theme light                   # force the light palette
```

文件默认存到 `~/Downloads`。按 `Ctrl+O` 打开设置，可以直接改保存位置、清晰度（每次选择、最高、1080p、720p、只要音频）、登录用的浏览器和主题，并记住。登录状态只在本机读取。`-o`、`--best`、`--mp3`、`--theme`、`--browser` 只影响这一次，不要填进链接框。`bangget -h` 会打印完整说明并退出。
下载完成后，macOS 会在访达里定位到文件，Windows 用资源管理器，Linux 打开所在文件夹。退出时终端里再印一次路径。

The default `auto` theme uses your terminal's own foreground and background,
so it follows light and dark terminal themes without guessing. Press `^t` or
click the theme control in the footer to cycle through `auto`, `light`, and
`dark` for the current session. Use `--theme auto`, `--theme light`, or
`--theme dark` to choose the starting theme for one launch.

## How it works

- 下载由 [yt-dlp](https://github.com/yt-dlp/yt-dlp) 完成。第一次运行时，
  bangget 会把独立的 yt-dlp 放到 `~/.bangget/bin`，不需要 Python。
  这份内置程序会在启动时执行 `yt-dlp -U`。如果系统里已经有 yt-dlp，
  bangget 直接用系统那份，不会自动升级。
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

- [x] `--best` / `--mp3` flags to skip the picker
- [x] `-o <dir>` to choose the output folder
- [x] Bilibili shown by name (`bilibili.com`, `b23.tv`, `bilibili.tv`)
- [x] Self-update for the bundled yt-dlp binary (`yt-dlp -U` on startup)
- [x] Clipboard detection: launch bare and press Tab to paste a copied url
- [ ] Playlist / thread-with-multiple-videos support

## A note on fair use

bangget is a personal-archiving tool. Downloading content may violate a
platform's terms of service — only download what you have the right to
keep, and be excellent to creators.

## License

[MIT](LICENSE). Copyright (c) 2026 Pablo Stanley.
