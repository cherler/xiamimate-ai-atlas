# AI 诸神 · Pantheon

> **个人非商业游玩、欣赏、收藏免费。商业使用须事先取得 cherler（虾米伙伴）的书面授权。** [卡图使用说明](anthology/卡图授权说明.md) · [水印检测](https://cherler.github.io/xiamimate-ai-atlas/verify.html)

[翻开卡册](https://cherler.github.io/xiamimate-ai-atlas/) · [整套浏览](https://cherler.github.io/xiamimate-ai-atlas/#collection)

从《纸鹤东飞》开始，跟着旅人走过六组三联画。全册收录 18 张本期新作和 12 张初代巨像，支持按模型、公司或能力查找。点卡面翻看概况、用法和来源，也可以暂停动效，保存高清正反面。网页版翻面后点「问问这张卡」才会加载问答服务。

[本期版本与出处](anthology/版本核对.md) · [制作与离线版](anthology/README.md)

软件源码公开，限非商业使用。详见 [PolyForm Noncommercial 1.0.0](LICENSE) 和[中文说明、历史版本与第三方范围](LICENSING.md)。

## 本地预览与发布

使用 Node.js 22 或更高版本。先运行 `npm ci` 和 `npm run build:static`，再运行 `python3 -m http.server 3400 --directory out` 即可从根目录预览卡册。部署到项目子路径时，设置 `NEXT_PUBLIC_BASE_PATH=/xiamimate-ai-atlas`，用于旧书签回到首页。

推送到 `main` 后，GitHub Actions 构建并部署卡册。首页和旧入口 `model-giants.html` 都使用 `anthology/` 的网页版和已定稿的带署名卡图，旧书签仍可直达各版本的正反面。运行 `npm run check:static` 核对文件和水印。安装 Playwright Chromium 后可运行 `npm run test:static-ui` 复验桌面、移动端及问答入口。

## 资料库源码

旧版资料 Atlas、数据和审阅工具留在仓库供本地查阅，不进入卡册发布包。需要本地浏览时可运行 `npm ci` 和 `npm run dev`。更多历史实现见[文档导航](docs/README.md)。

## 虾米伙伴系列

[虾米跨境](https://github.com/cherler/xiamimate-crossborder) · [AI 诸神](https://github.com/cherler/xiamimate-ai-atlas) · [投资星仪](https://github.com/cherler/xiamimate-stock-lab) · [虾米 CS 课堂](https://github.com/cherler/xiamimate-cs-lab) · [模型工坊](https://github.com/cherler/xiamimate-model-lab)

这些项目由个人持续维护。欢迎通过仓库 Issues 反馈问题、提出具体使用场景；觉得有用，也欢迎 Star 或分享。
