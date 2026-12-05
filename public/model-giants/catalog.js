"use strict";

// Each release owns its artwork, motion and profile. The first six print IDs are
// also the filenames and bookmarks from the original edition of the album.
const giantFamilies = [
  {
    id: "deepseek", model: "DeepSeek", maker: "深度求索",
    paper: "#e4e6ce", ink: "#163a40", light: "#38676c", accent: "#a0dad8",
    releases: [
      {
        id: "deepseek", slug: "deepseek-v4-1-flash-1017", label: "V4.1 Flash", detail: "1017",
        title: "DeepSeek V4.1-Flash-1017", art: "./model-rivals/deepseek.webp", crop: "50% 45%",
        alt: "一头蓝鲸潜入书页垒成的海沟，吻部前方亮起一页金色的纸。",
        profile: "能一起读图和文字的开放权重模型。给它截图和说明书，它可以对照两者回答问题。",
        example: "把咖啡机的故障灯拍下来，让它找出手册里对应的那一段。",
        source: "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017"
      },
      {
        id: "deepseek-r1", label: "R1", title: "DeepSeek-R1", crop: "50% 33%",
        alt: "方头抹香鲸从深渊昂首上浮，金色声波在它与微小潜水器之间扩散。",
        profile: "以推理见长的开放权重文本模型，擅长数学、逻辑题和需要推敲的代码问题。",
        example: "把一道排班题和所有限制给它，请它写出安排，再逐条验算。",
        source: "https://huggingface.co/deepseek-ai/DeepSeek-R1"
      }
    ]
  },
  {
    id: "gpt", model: "GPT", maker: "OpenAI",
    paper: "#e5e7cf", ink: "#273d32", light: "#536650", accent: "#bdd7a9",
    releases: [
      {
        id: "gpt", slug: "gpt-6-2-astra", label: "6.2 Astra", title: "GPT-6.2 Astra",
        art: "./model-rivals/gpt.webp", crop: "50% 57%",
        alt: "六道象牙色环轨扣成巨手，指尖把一块方砖放进广场上的棋盘。",
        profile: "面向复杂工作的通用模型。它可以综合几份材料，按给定的模板制作表格、文档或演示稿。",
        example: "用三份项目周报和上月的幻灯片，做一份沿用原版式的月报。",
        source: "https://openai.com/index/introducing-gpt-6-2-astra-sol/"
      },
      {
        id: "gpt-4o", label: "4o", title: "GPT-4o", crop: "50% 38%",
        alt: "象牙色环管长成巨大的海螺号，港口的渔船只有它管口的一点大。",
        profile: "OpenAI 在 2024 年推出的多模态模型。它能在同一段对话里处理声音、画面和文字。",
        example: "镜头对着外语菜单，一边指着某道菜，一边用语音问它菜名的意思。",
        source: "https://openai.com/index/hello-gpt-4o/"
      }
    ]
  },
  {
    id: "gemini", model: "Gemini", maker: "Google DeepMind", nav: "Google",
    paper: "#e9e1e5", ink: "#34304e", light: "#625978", accent: "#d0bdfa",
    releases: [
      {
        id: "gemini", slug: "gemini-4-carbon", label: "4 Carbon", title: "Gemini 4 Carbon",
        art: "./model-rivals/gemini.webp", crop: "50% 38%",
        alt: "巨大的四尖玻璃星悬在广场上，光束从棱面折射到方格墙。",
        profile: "能读复杂图文资料的多模态模型。图纸、图例和表格放在一起，它可以交叉查找细节。",
        example: "把展厅平面图和展位清单给它，找出靠近入口的三个展位。",
        source: "https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-carbon-now-available/"
      },
      {
        id: "gemini-25-flash", slug: "gemini-2-5-flash", label: "2.5 Flash", title: "Gemini 2.5 Flash", crop: "50% 40%",
        alt: "一只巨大的晶体蝠鲼掠过海岸列车，翼尖拖着一道分色的光。",
        profile: "Google 在 2025 年推出的快速多模态模型，支持文字、图像、音频和视频输入，用文字回答。",
        example: "读一段烘焙录像，列出揉面、醒发和入炉的先后顺序。",
        source: "https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/gemini/2-5-flash"
      }
    ]
  },
  {
    id: "claude", model: "Claude", maker: "Anthropic",
    paper: "#f0ddbd", ink: "#4b3329", light: "#825746", accent: "#efb583",
    releases: [
      {
        id: "claude", slug: "claude-opus-5-5", label: "Opus 5.5", title: "Claude Opus 5.5",
        art: "./model-giants/art/claude-opus-55.webp", crop: "50% 47%",
        alt: "铁锈红的多臂机械日轮跨过厂房，两支尖臂合拢，接上断开的铜线。",
        profile: "适合处理大型代码项目的通用模型。它可以沿着多个文件追查错误，也能协助迁移旧系统。",
        example: "给它报错日志和项目代码，让它找出出错的调用，并写一个复现问题的测试。",
        source: "https://www.anthropic.com/claude-opus-5-5"
      },
      {
        id: "claude-35-sonnet", slug: "claude-3-5-sonnet", label: "3.5 Sonnet", title: "Claude 3.5 Sonnet", crop: "50% 41%",
        alt: "橘红色的日轮变成印刷花盘，白色纸带从轮下升起，折成一座纸上剧场。",
        profile: "Anthropic 在 2024 年推出的视觉与编程模型。它能读设计草图，也能写出可交互的网页。",
        example: "画一张按钮和书架的草图，让它把草图做成可以点击的书单页面。",
        source: "https://www.anthropic.com/news/claude-3-5-sonnet"
      }
    ]
  },
  {
    id: "kimi", model: "Kimi", maker: "月之暗面",
    paper: "#e1e5df", ink: "#213b53", light: "#405d7b", accent: "#b0cbee",
    releases: [
      {
        id: "kimi", slug: "kimi-k3-1-pro", label: "K3.1 Pro", title: "Kimi K3.1 Pro",
        art: "./model-giants/art/kimi-k31-pro.webp", crop: "50% 44%",
        alt: "象牙白的新月船坞高过月面聚落，两条吊臂在月弧内拼装蓝色飞船。",
        profile: "擅长空间推理和编程，能根据草图推断物体结构，再编写 Blender 或 CAD 脚本来建模。",
        example: "给它一张台灯草图，在 Blender 里搭出灯罩角度和支架长度都能改的模型。",
        source: "https://www.kimi.com/news/kimi-k3-1-pro"
      },
      {
        id: "kimi-k2-5", label: "K2.5", title: "Kimi K2.5", crop: "50% 38%",
        alt: "月面上空，一只蓝色镜头为眼的巨蛾展开两片银白的新月翅。",
        profile: "把视觉理解和编程结合起来的多模态模型。它可以从截图或演示录像里读出页面怎样运作。",
        example: "给它一段网页录屏，让它用代码重现菜单展开和卡片翻转的效果。",
        source: "https://www.kimi.com/en/blog/kimi-k2-5"
      }
    ]
  },
  {
    id: "qwen", model: "Qwen", maker: "阿里巴巴",
    paper: "#e7deda", ink: "#492f52", light: "#775470", accent: "#d7b2e6",
    releases: [
      {
        id: "qwen", slug: "qwen4-35b-a3b", label: "4", detail: "35B-A3B", title: "Qwen4-35B-A3B",
        art: "./model-rivals/qwen.webp", crop: "50% 43%",
        alt: "三条紫色金属折带交织成巨环，书页绕行，一张金色索引卡悬在环心。",
        profile: "通义千问的开放权重多模态模型，能一起读文字、图片和视频，也可以自行部署。",
        example: "把装家具的录像交给它，请它按顺序整理出每步用到的零件。",
        source: "https://huggingface.co/Qwen/Qwen4-35B-A3B"
      },
      {
        id: "qwen25-coder", slug: "qwen2-5-coder-32b-instruct", label: "2.5 Coder", detail: "32B Instruct",
        title: "Qwen2.5-Coder-32B-Instruct", crop: "50% 41%",
        alt: "紫色金属折带长成巨型螳螂织机，弯曲的前肢引着金色梭子穿过丝线。",
        profile: "通义千问专门面向代码的开放权重模型，能生成、解释和修补代码，支持自行部署。",
        example: "贴出一段读入空文件就报错的函数，让它修好，并补上测试用例。",
        source: "https://huggingface.co/Qwen/Qwen2.5-Coder-32B-Instruct"
      }
    ]
  }
];
