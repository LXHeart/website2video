# 验收材料与 AI 协作记录

[返回交付说明](../NOTES.md) · [打开映页](https://video.cchelper.xyz/) · [本地运行与部署](../RUN.md)

## WPS 成片核验

2026 年 12 月 24 日，本机实际生成的第三个创意《到底哪份是终稿？》。下图从下载核对过的原始 MP4 抽取，依次为第 82、204、326、448、570、692 帧，帧号从 0 开始。每行从左向右阅读。

![从多份终稿到同一文档协作，再到找回历史版本的六个镜头](wps-frames.jpg)

传播文案原文如下。

> 终稿、终稿修改版、最终确认版……到底该看哪一份？用 WPS Office，团队实时编辑同一份云文档，还能恢复历史版本、追溯协作记录。

| 本机原始文件 | 字节 | SHA-256 |
|---|---:|---|
| video.mp4 | 4,682,997 | `74e9a238411bbb97ef689784538ee572ef359f30cee9d4f152fc11658edb3b1f` |
| poster.png | 736,958 | `680cce75d7b96891824454f654cc0ad5089aea3268d273ae2aab8c2a76b24c8f` |
| caption.txt | 177 | `49b77daf21a5db25be8bfa052501deda26303b2436628587a787f5534d96ea44` |

三项文件由登录后的结果页交付。哈希仅用于识别这一次生成的产物，每次重新生成的内容会变化。公开仓库只展示缩略图。复查自己的下载时，可以在下载目录执行以下命令。

```sh
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames,duration,sample_rate,channels -of compact video.mp4
ffprobe -v error -show_entries stream=codec_name,width,height -of compact poster.png
ffmpeg -hide_banner -i video.mp4 -vn -af volumedetect -f null -
cat caption.txt
```

## 会话索引

按各会话首次出现的时间排列。点击文件可看逐条发言和操作。时区为 UTC+8。

| 首次时间 | 记录 | 涉及工作 |
|---|---|---|
| 11:21 | [ZCode 题目分析](sessions/zcode-brief.md) | 初始材料、限制与工具 |
| 11:35 | [Codex 主会话](sessions/codex-main.md) | 需求、线框、取舍、实现、模型接入、白名单和后续复测 |
| 11:43 | [Codex 动画实验](sessions/codex-motion.md) | 试验 HTML 动画和配乐 |
| 12:28 | [Codex 后端](sessions/codex-api.md) | SQLite、接口、额度、测试 |
| 12:28 | [Codex 前端](sessions/codex-web.md) | 用户端、管理台、浏览器验证 |
| 13:13 | [ZCode 首次发布](sessions/zcode-publish.md) | 许可证、提交前检查和 GitHub 发布 |
| 13:14 | [MiniMax 主会话](sessions/minimax-main.md) | 部署委托、进度及故障反馈 |
| 13:15 | [MiniMax 部署与诊断](sessions/minimax-deploy.md) | 服务、域名、运行验证、故障复现 |

### 记录口径

从本机可核对的 Codex、ZCode 和 MiniMax 项目会话生成可读版。保留用户请求、助手公开回复、协作指令、操作顺序和当时的判断，包括失败和修正。重复继承的上文只在主会话列出。前后端会话中发出的消息可在各自的发送记录查看。MiniMax 操作的时间取所在消息的时间。

代码操作保留命令或操作说明。部署、诊断和导出操作以可读描述呈现。未附原始终端回显、图片附件、内部上下文及无关会话。手机号、登录信息、服务器标识、本机路径、其他服务和敏感操作细节作了遮盖。原始对话中关于本地阶段的结论保留原样，最新核验见 [NOTES.md](../NOTES.md)。
