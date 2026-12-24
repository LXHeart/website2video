# ZCode · 题目分析

2026-12-24 · UTC+8。原始发言保留当时的判断。隐私及操作记录处理方式见索引。

## 11:21:20 · 用户

    帮我分析这个项目

## 11:21:36 · 操作 · Read · completed

    README.md

## 11:21:37 · 操作 · Read · completed

    AGENTS.md

## 11:21:37 · 操作 · Bash · completed

    List project root contents

## 11:21:46 · 操作 · Read · completed

    NOTES.md

## 11:21:46 · 操作 · Read · completed

    .gitignore

## 11:21:47 · 操作 · Bash · completed

    Compare rule files and list the assets folder

## 11:22:00 · 操作 · Read · completed

    README.md

## 11:22:04 · 操作 · Bash · completed

    Show format and duration of each music track

## 11:22:04 · 操作 · Bash · completed

    Check which build, media and container tools are installed

## 11:25:42 · 助手

    目前已确认这是一个“只有题目、还没有代码”的起步状态。我再核对几项会直接影响技术选型的本机能力（编码器、无头浏览器），然后给出完整分析。

## 11:26:05 · 操作 · Bash · completed

    Check video encoders, headless browsers, Python libraries and whether model API keys are configured

## 11:26:05 · 操作 · Bash · completed

    Check Docker status, busy local ports, git state and saved memory

## 11:27:53 · 操作 · Bash · completed

    Check GitHub login, installed cloud CLIs and configured SSH hosts

## 11:27:54 · 助手

    **结论**：这个文件夹目前只是面试题的“题目包”，还没有任何实现。里面是任务说明、给 AI 的规则文件和 3 段配乐，没有代码，也不是 Git 仓库。要交付的是一个部署在远端、公开可访问的 Web 应用：输入网址，生成 20–30 秒的发布视频，在浏览器里预览并下载。

    ## 必须交付的东西

    | 产物 | 规格 |
    |---|---|
    | `video.mp4` | 1920×1080，20–30 秒，H.264，带音轨 |
    | `poster.png` | 代表视频的一张静帧，1920×1080 |
    | `caption.txt` | 配套的社交文案，几句话 |

    [README.md]([项目根目录]/README.md) 里的硬性约束：

    - **部署**：完整流程（含视频生成和文件下载）跑在远端，不依赖你的电脑，提交后要保持可访问。
    - **实测**：面试方会用两个你没见过的网址测试，每次生成须在 10 分钟内完成。
    - **定做感**：视频要用上该站的产品、文案和视觉，不能是换个站名的通用模板。
    - **提交材料**：应用地址和测试步骤、带提交历史的源码（他们会读历史）、[NOTES.md]([项目根目录]/NOTES.md)（现在是空模板）、全程 AI 协作的完整会话记录（摘要不算）。

    **一条规则**：不能用任何现成的“网站/产品 → 发布视频”工具，包括项目、模板、技能、插件、托管服务。只能用通用工具（无头浏览器、ffmpeg、模型 API）自己搭；拿不准的问面试官。

    ## 评分看什么

    - **产品感**：是否抓住产品、受众和核心价值，故事选得对不对。
    - **品味**：画面和文案是否连贯、精致、适合这个产品。
    - **工程**：无人干预能否端到端跑通，代码是否易懂易改。
    - **判断与验证**：如何取舍质量、时间和成本，如何检查真实输出并据此改进。

    ## 现状与本机环境

    **配乐**（44.1kHz / 16-bit 立体声）：

    | 文件 | 时长 | 按 4/4 拍换算 |
    |---|---|---|
    | `upbeat-120bpm.wav` | 24.00 秒 | 12 小节 |
    | `driving-128bpm.wav` | 24.37 秒 | 13 小节 |
    | `chill-96bpm.wav` | 25.00 秒 | 10 小节 |

    三段都不超过 25 秒，视频超过这个长度就得循环配乐。让视频长度等于所选配乐的整小节数，剪起来会更顺；小节数是我按时长和文件名里的 BPM 算的，没有试听确认。

    **本机**（M1 Pro，8 核，16GB）：

    - **可用**：Node 22、pnpm、ffmpeg 8.1（含 libx264 和 aac）、Chrome、已缓存的 Playwright Chromium、git、gh（已登录 GitHub）。
    - **未就绪**：Docker 守护进程没在运行（我只做了查询，没有启动）；Python 侧没有装 playwright、PIL 等库。
    - **未发现**：shell 环境变量里没有常见模型服务商的 API key（只核对了变量名：OpenRouter、OpenAI、Anthropic、Gemini、Kie、MiniMax 等）。你的技能列表里有 mmx-cli（MiniMax），我没有核对它是否已配置。
    - **部署线索**：没有装任何云平台 CLI，只有 kubectl；SSH 配置里有一台远程主机，是否能当部署目标需要你确认。

    ## 主要风险

    1. **没见过的网址什么情况都有**：反爬拦截、重 JS 页面、加载慢、内容稀少、非英文。需要严格超时和降级路径，任务无论如何都要以三个文件收尾。
    2. **“定做感”是拉开差距的地方**：要真正提取该站的标题、卖点、品牌色、字体、logo、首屏截图，再让模型写只属于它的故事。
    3. **文件合格不等于能播**：需要 yuv420p 像素格式、faststart、AAC 音轨；部署镜像缺中文字体时，中文站会渲染成方块字。
    4. **过程记录本身是交付物**：要尽早 `git init` 并边做边提交，边做边写 NOTES.md，从现在起每个 AI 会话（包括这次）都要完整保留。
    5. **时间紧**：题目预期约 1.5 小时，范围要收得住。

    ## 建议的做法

    我建议用**程序化渲染**，而不是 AI 视频生成模型：耗时约 1–2 分钟、成本几乎为零，在陌生网站上表现稳定，并且用的是该站真实的视觉素材。

    1. **抓取**：无头 Chromium 打开网页并限时，提取文案、品牌色、字体、logo 和首屏截图；被拦截时退回到普通 HTTP 请求加 meta 标签。
    2. **理解与脚本**：一次模型调用，输出结构化结果：定位、受众、3–4 个分镜、语气（据此选配乐）、文案；语言跟随网站。
    3. **渲染**：用 HTML/CSS/SVG 做分镜，时间轴可精确跳帧；Playwright 逐帧截图，交给 ffmpeg 合成画面和配乐。
    4. **海报**：取一帧有代表性的画面存为 PNG。
    5. **应用**：单个 Node 服务，提交后显示进度，再提供预览和三个下载按钮；渲染吃 CPU，并发设为 1。
    6. **部署**：一个 Docker 镜像（Node、Chromium、ffmpeg、含中文的字体），跑在一台小主机上。
    7. **自检**：每个任务完成前用 ffprobe 断言规格，不达标不算完成。

    ## 需要你决定

    1. **部署到哪**：你有哪台机器或哪个云账号可用？需要公网可访问并保持在线。
    2. **模型 API**：用哪家的 key？
    3. **渲染路线**：按我建议的程序化渲染，还是你想用 AI 视频模型？
    4. **开始时间**：现在开始吗，实际可用时间是多少？

    你确认后，第一步是 `git init` 并提交当前题目包。
