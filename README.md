# bangget

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
  <img src="assets/logo-light.svg" alt="bangget" width="336">
</picture>

贴上链接，帮你 get。

在终端里粘贴链接，把视频下载到本机。支持 YouTube、Bilibili、X、Instagram、Threads、TikTok，以及 yt-dlp 支持的其他站点。

- 按 `Ctrl+O` 打开设置，修改保存位置、清晰度、登录用的浏览器和主题。这些会记住，下次打开仍然生效。
- 清晰度可以每次再选，也可以固定为最高、1080p、720p，或只要音频。
- 站点要求登录时，可以使用本机 Safari、Chrome、Edge 或 Firefox 里已经登录的状态。默认关闭。登录信息只留在这台电脑上。
- 文件默认存到 `~/Downloads`。目录不存在时，开始下载时才创建。
- 下载完成后，macOS 在访达里定位文件，Windows 用资源管理器，Linux 打开所在文件夹。

`-o`、`--best`、`--mp3`、`--theme`、`--browser` 只影响这一次，不要填进链接框。

## Install

需要 Node.js 22 或更高版本。

```sh
npm install -g bangget
```

yt-dlp 和 ffmpeg 不用事先安装。系统里已经有 yt-dlp 时，用系统那份，不会自动升级。没有的话，第一次下载时放到 `~/.bangget/bin`。

从源码运行：

```sh
npm install
npm run build
npm link
```

## Usage

```sh
$ bangget https://youtu.be/dQw4w9WgXcQ    # 直接进入清晰度选择
$ bangget -o ~/Movies https://www.bilibili.com/video/BV1xx
$ bangget --best https://youtu.be/dQw4w9WgXcQ
$ bangget --mp3 https://youtu.be/dQw4w9WgXcQ
$ bangget                                 # 打开后再贴链接
$ bangget --theme light                   # 这次用浅色
```

`bangget -h` 会打印完整说明并退出。下载结束后，终端里会再印一次文件路径。

默认主题 `auto` 使用终端自己的前景色和背景色。按 `^t`，或点击底部的主题，可以在 `auto`、`light`、`dark` 之间切换。`--theme` 只决定这一次启动用哪一个。

## How it works

- 下载由 [yt-dlp](https://github.com/yt-dlp/yt-dlp) 完成。第一次运行时，
  bangget 会把独立的 yt-dlp 放到 `~/.bangget/bin`，不需要 Python。
  这份内置程序会在启动时执行 `yt-dlp -U`。如果系统里已经有 yt-dlp，
  bangget 直接用系统那份，不会自动升级。
- 合并高清晰度画面和音频、以及提取 mp3 时需要 ffmpeg。优先用系统里的 ffmpeg，没有则用随包带上的 `ffmpeg-static`。
- 最近用过的链接记在 `~/.config/bangget/history.json`。
- 界面用 [Ink](https://github.com/vadimdemedes/ink) 写，也就是终端里的 React。

## Development

```sh
npm install
npm run build        # bundle to dist/ with tsup
npm run dev          # rebuild on change
node dist/cli.js <url>
npm test
npm run typecheck
```

本地想直接当成全局命令：`npm link`，然后在任意目录运行 `bangget`。

## Roadmap

- [x] `--best` / `--mp3` flags to skip the picker
- [x] `-o <dir>` to choose the output folder
- [x] Bilibili shown by name (`bilibili.com`, `b23.tv`, `bilibili.tv`)
- [x] Self-update for the bundled yt-dlp binary (`yt-dlp -U` on startup)
- [x] Clipboard detection: launch bare and press Tab to paste a copied url
- [ ] Playlist / thread-with-multiple-videos support

## A note on fair use

只下载你有权保存的内容。各平台的服务条款可能限制下载。

## License

[MIT](LICENSE)。Copyright (c) 2026 Pablo Stanley。

本项目基于 [yoinks](https://github.com/pablostanley/yoinks) 开发。
