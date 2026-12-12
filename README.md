# AI 诸神 · Pantheon

> **使用许可：个人与其他获准的非商业用途可使用、修改和分享；商业使用需另行授权。** [许可证](LICENSE) · [中文说明、历史版本与第三方范围](LICENSING.md)

[翻开卡册](https://cherler.github.io/xiamimate-ai-atlas/) · [整套浏览](https://cherler.github.io/xiamimate-ai-atlas/#collection)

六个模型家族，十二幅巨像。选版本看原画，点卡面翻看模型概况、用法和来源。可以暂停动效，保存正反面高清卡图。翻面后可打开「问问这张卡」，按需使用原有问答服务。

## 本地预览与发布

使用 Node.js 22 或更高版本。运行 `npm run build:static`，再运行 `python3 -m http.server 3400 --directory out` 即可从根目录预览卡册。主站部署时，设置 `NEXT_PUBLIC_BASE_PATH` 指向站点子路径，用于旧书签回到首页。

发布只包含 `public/model-giants.html`、目录中引用的原画、印刷图及所需脚本和品牌文件。保留 `model-giants.html` 及原有版本书签。运行 `npm run check:static` 核对清单。安装项目依赖和 Playwright Chromium 后可运行 `npm run test:static-ui` 验证两个屏幕尺寸下的操作。

## 资料库源码

旧版资料 Atlas、数据和审阅工具留在仓库供本地查阅，不进入卡册发布包。需要本地浏览时可运行 `npm ci` 和 `npm run dev`。更多历史实现见[文档导航](docs/README.md)。

## 虾米伙伴系列

[虾米跨境](https://github.com/cherler/xiamimate-crossborder) · [AI 诸神](https://github.com/cherler/xiamimate-ai-atlas) · [投资星仪](https://github.com/cherler/xiamimate-stock-lab) · [虾米 CS 课堂](https://github.com/cherler/xiamimate-cs-lab) · [模型工坊](https://github.com/cherler/xiamimate-model-lab)

这些项目由个人持续维护。欢迎通过仓库 Issues 反馈问题、提出具体使用场景；觉得有用，也欢迎 Star 或分享。
