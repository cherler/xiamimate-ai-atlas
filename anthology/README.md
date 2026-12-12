# AI 诸神 · 纸鹤东飞

[选题和验收](验收.md)　·　[卡图授权](卡图授权说明.md)　·　[三联画数据](chapters.json)

[在线卡册](https://cherler.github.io/xiamimate-ai-atlas/) 的主展台用六组三联画讲一段旅程。点全册可搜 30 张牌，包括原册的十二张。每张可翻面看能力与用法，保存卡图或核对出处。新卡以 2026-12-13 的产品主线为准，初代巨像保留原来选用的历史版本。研究预览的开放范围以厂商说明为准。

## 发布到 GitHub Pages

`npm run build:static` 读取 `book.mjs` 中的目录、网页模板和 `prints/` 中定稿的 60 张带署名印刷图，输出到 `out/`。更新插画、型号或卡背时，请先按下文生成并复核离线成品，再将对应的 `cards/*.jpg` 更新到 `prints/`。线上构建直接发布定稿，避免字体环境改变卡面。合入主分支后，原有工作流自动检查并部署。只有访客主动点选「问问这张卡」时，网页才会把所选模型的公开资料传给问答面板。直接打开本地文件时隐藏此入口。

## 本地构建与检查

在仓库根目录使用 Node.js 22 以上环境，安装锁文件依赖。构建会使用项目的 Playwright、sharp 和本机 Chrome。已安装 Playwright Chromium 时，可设置环境变量 `PANTHEON_CHROMIUM=1` 切换到该浏览器。

```sh
node anthology/build.mjs
node anthology/poster.mjs
node anthology/preview.mjs
node anthology/test.mjs
node anthology/test-signature.mjs
```

默认写入 `dist/anthology/`，也可把输出目录作为各命令的第一个参数。直接打开 `index.html` 可离线浏览。轻量版 `web.html` 需要相邻的 `cards/` 目录。许可文件与作品一起保留，外部资料需联网。原画 PNG 单独交付，构建只依赖 `art/` 内的 WebP 与原册印刷图。验证脚本如果发现输出目录的 `originals/`，也会对其中原画做验证。

## 署名与商用

图片导出过程将「cherler（虾米伙伴）」嵌进画面纹理，同时写入作者和授权说明。卡图、海报及独立预览均在写出时校验标记。用输出目录的 `水印检测.html` 离线批量检测，或运行 `node anthology/signature.mjs 图片路径`。这是一种可公开检测的署名，不能单独证明作者身份，也不能强制阻止商用。请保留原始创作记录和发布文件。请勿将不同尺寸或截图未检出标记视作获得授权。

本项目软件与文档按 [PolyForm Noncommercial 1.0.0](../LICENSE) 对外提供，源码公开，限非商业使用。第三方内容按各自条款处理。
