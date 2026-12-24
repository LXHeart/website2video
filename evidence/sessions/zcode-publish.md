# ZCode · 初次发布

2026-12-24 · UTC+8。原始发言保留当时的判断。隐私及操作记录处理方式见索引。

## 13:13:17 · 用户

    这个项目已经做完了，帮我提交到github，公开，协议用mitnc-1.0，不要提交敏感信息

## 13:13:18 · 助手

    先盘点仓库现状、远端和 GitHub 登录状态，再做敏感信息排查。

## 13:14:28 · 操作 · Bash · completed

    List project files, remotes, branches and commit count

## 13:14:28 · 操作 · Bash · completed

    Check GitHub CLI login, git identity and available secret scanners

## 13:14:28 · 操作 · Bash · completed

    List every file tracked by git

## 13:14:42 · 操作 · Read · completed

    .gitignore

## 13:14:42 · 操作 · Read · completed

    .env.example

## 13:14:43 · 操作 · Read · completed

    README.md

## 13:14:43 · 操作 · Read · completed

    package.json

## 13:14:43 · 操作 · Read · completed

    NOTES.md

## 13:14:44 · 操作 · Read · completed

    RUN.md

## 13:14:44 · 助手

    仓库没有配置远端，共 12 个提交、41 个文件。接下来做敏感信息排查：提交历史里的作者信息、曾出现过的文件、`.env` 里的真实值是否进入过历史、以及常见密钥/手机号/邮箱/IP 模式。

## 13:17:13 · 操作 · Bash · completed

    Show commit authors, messages, and every file add/delete in history

## 13:17:13 · 操作 · Bash · completed

    Check ignored files, file sizes, license mentions, and whether a GitHub repo already exists

## 13:17:13 · 操作 · Bash · completed

    Check whether each real .env value appears anywhere in git history without printing the values

## 13:17:13 · 操作 · Bash · completed

    Scan all git history for token formats, phone numbers, emails and IP addresses

## 13:17:16 · 助手

    第一条 `.env` 检查的结果无效：当前 shell 是 zsh，未加引号的 `$revs` 不会按行拆分，`git grep` 实际报错退出，被我误判成“未找到”。模式扫描也因此失败。现在改成防呆写法（区分 找到 / 未找到 / 出错）重跑。

## 13:20:00 · 操作 · Bash · completed

    Recheck each real .env value against every blob that a push would publish

## 13:20:00 · 操作 · Bash · completed

    Rescan all git history for tokens, phone numbers, emails, IPs, URLs and opaque strings

## 13:20:00 · 操作 · WebSearch · completed

    "MIT-NC" "1.0" license text non-commercial "Permission is hereby granted"

## 13:20:37 · 助手

    两个进展：

    1. **许可证**：`MITNC-1.0` 是一个确切存在的许可证标识——「MIT + NO CLAUDE License (MITNC-1.0)」，不是“MIT 非商用”。我去找它的原始出处核对全文。
    2. **`.env` 检查第二次仍无效**：循环里用了变量名 `path`，在 zsh 里它会覆盖 `$PATH`，导致 68×6 次读取全部失败（`read errors: 408`）。改名重跑，并加一个阳性对照来证明扫描本身能命中。

## 13:20:37 · 助手

    模式扫描这次有效：历史里没有密钥格式、没有邮箱文件内容，手机号只有测试占位号 `[隐去]/1`，URL 都是 example 域名。但 `.env` 值比对又失败了——`read` 用了 `path` 变量名，zsh 里它会覆盖 `$PATH`，导致 408 次读取全部出错，且临时目录没清掉。改用 bash 重跑并加阳性对照，同时清理残留目录。

    另外搜索结果显示 `MITNC-1.0` 可能是一个具体的许可证标识，我去核实原文。

## 13:22:54 · 操作 · webReader · completed

    https://github.com/CodingLikeCoking/MIT-No-Proprietary-AI

## 13:25:34 · 操作 · Bash · completed

    Remove the leftover temp folder, then recheck real .env values against all published blobs with a control

## 13:25:34 · 操作 · WebSearch · completed

    "MITNC-1.0" license "NO CLAUDE" MIT

## 13:25:34 · 操作 · Bash · completed

    Recheck .env values against all published blobs with a positive control

## 13:25:34 · 操作 · Bash · completed

    Review source for hardcoded credentials and environment variable usage

## 13:25:34 · 操作 · Bash · completed

    Check which email the GitHub profile exposes publicly

## 13:25:34 · 操作 · WebSearch · completed

    "MIT + NO CLAUDE" "MITNC-1.0" license github "The Shop"

## 13:26:43 · 助手

    排查这次有效了（阳性对照能命中、`read errors: 0`）：

    - **`.env` 里的真实管理员密码（24 位）不在任何会被推送的内容里**；模型密钥等字段在 `.env` 中为空。
    - 历史中没有密钥格式、没有邮箱；手机号只有测试占位号；源码里的“密钥”都是 `test-key-not-public` 这类测试字面量。
    - `.env`、`data/`（SQLite 及其中保存的模型密钥）、`dist/`、`node_modules/` 均被忽略，从未进入历史。

    许可证也查清了：`MITNC-1.0` 是一个确切存在的标识，即 **MIT + NO CLAUDE License**（官方仓库 `the-shop/mitnc`），并非“MIT 非商用”。再确认两个与改写历史有关的细节，然后有两件事需要你定。

## 13:26:43 · 助手

    排查现在有效了（阳性对照命中、0 读取错误）：`.env` 里唯一真实密钥 `ADMIN_PASSWORD` 不在任何一个将被推送的对象里；源码里只有测试用的假密钥。另外确认了 `MITNC-1.0` 的官方出处是 `the-shop/mitnc`。我去取官方原文和应用方式。

## 13:28:30 · 操作 · webReader · completed

    https://github.com/the-shop/mitnc

## 13:31:35 · 操作 · Bash · completed

    Check commit signing, extra refs and lockfile root entry before any history change

## 13:31:36 · 助手

    提交均未签名、只有 `main` 一个分支、没有 stash，改写历史不会丢签名或牵连其他引用。

    推送前有两件事需要你定。先说一个提醒：推送后，仓库里面试方提供的材料（题目说明 `README.md`、`AGENTS.md`、`CLAUDE.md`，以及 `assets/music/` 下三首配乐）也会一并公开；如果不希望其中某些内容公开，请在回答里说明。

## 13:32:32 · 操作 · AskUserQuestion · completed

    User has answered your questions: "你写的 mitnc-1.0，我理解为 MIT + NO CLAUDE License（MITNC-1.0，来自 the-shop/mitnc）。它是 MIT 式许可、允许商用，只排除 Anthropic/Claude，和“MIT 非商用”不是一回事。是这个吗？"="MITNC-1.0 (Recommended)", "12 个提交的作者邮箱是 [隐去]，它目前没有出现在你的 GitHub 公开主页上（主页公开的是 [隐去]）。仓库公开后它会随提交记录一起发布，事后很难彻底撤回。要怎么处理？"="保持原样". You can now continue with the user's answers in mind.

## 13:36:32 · 助手

    收到：许可证用 MITNC-1.0（MIT + NO CLAUDE），提交历史保持原样不改写。先从官方仓库取原文。

## 13:36:45 · 操作 · Bash · completed

    Download the official MITNC-1.0 license text into a fresh temp folder

## 13:36:49 · 操作 · Read · completed

    LICENSE

## 13:36:49 · 助手

    下载到的是官方原文（88 行纯文本，只有许可证内容）。按官方说明：复制到仓库根目录，并只替换版权行。

## 13:37:29 · 操作 · Bash · completed

    Copy the official license file into the repository root

## 13:37:33 · 操作 · Read · completed

    LICENSE

## 13:37:35 · 操作 · Edit · completed

    package.json

## 13:37:38 · 操作 · Edit · completed

    LICENSE

## 13:37:50 · 操作 · Bash · completed

    Confirm only the copyright line differs, clean up temp file, and validate package.json

## 13:37:51 · 助手

    与官方原文相比只差版权行这一处。提交并创建公开仓库。

## 13:38:04 · 操作 · Bash · completed

    Commit the license file and package.json license field

## 13:38:04 · 助手

    `git add` 被一个已存在的 `index.lock` 挡住了。先看它是正在使用的还是残留的，不直接删。

## 13:38:17 · 操作 · Bash · completed

    Inspect the git lock file and any running git processes

## 13:38:17 · 助手

    这个锁文件是 13:14 留下的 0 字节空文件，已存在 24 分钟，没有任何进程打开它，也没有 git 进程在跑，索引本身读取正常——是一个被中断的 git 进程留下的残留锁。确认后清掉它再提交。

## 13:39:24 · 操作 · Bash · completed

    Remove the stale lock file, then commit the license changes

## 13:39:25 · 助手

    已提交为 `8f1269d`。现在创建公开仓库并推送。

## 13:39:44 · 操作 · Bash · completed

    Create the public GitHub repository and push the main branch

## 13:39:55 · 助手

    推送成功。从 GitHub 一侧核对结果，不只看本地状态。

## 13:40:14 · 操作 · Bash · completed

    Verify the published repository from GitHub's side

## 13:40:19 · 助手

    远端核对全部一致。最后把这次踩到的 shell 坑和你做的邮箱决定记下来，避免以后的会话重犯或再问一遍。

## 13:42:13 · 操作 · Bash · completed

    List existing memory files for this project

## 13:42:27 · 操作 · Write · completed

    bash-tool-runs-zsh.md

## 13:42:27 · 操作 · Write · completed

    keep-commit-email-in-public-repo.md

## 13:42:27 · 助手

    已发布：**https://github.com/LXHeart/website2video**（公开，`main` 分支，13 个提交，本地与远端 HEAD 一致），没有发现敏感信息。

    ## 许可证
    - `LICENSE`：MIT + NO CLAUDE License（MITNC-1.0），原文取自官方仓库 the-shop/mitnc，与原文相比只改了版权行，现为 `Copyright (c) 2026 LXHeart`。
    - `package.json` 加了 `"license": "SEE LICENSE IN LICENSE"`，这是官方推荐的 npm 写法。
    - GitHub 侧栏会显示为 “Other”，因为它不识别这个自定义许可证，属正常现象。

    ## 敏感信息排查
    - **真实密码**：`.env` 里唯一有值的密钥（管理员密码）不在任何已推送的内容里。
    - **密钥和邮箱**：历史中没有密钥格式，也没有邮箱。
    - **手机号**：只有测试占位号 `[隐去]` 和 `[隐去]`。
    - **源码里的“密钥”**：都是 `test-key-not-public` 这类测试字面量。
    - **忽略项**：`.env`、`data/`（SQLite 和保存的模型密钥）、`dist/`、`node_modules/` 从未进入历史，远端根目录也核对过。
    - **GitHub Secret scanning**：0 条告警。

    模式扫描覆盖原有 12 个提交的全部文件版本；新增的许可证提交只有 `LICENSE` 和 `package.json` 的一行。

    ## 需要你知道的
    1. **提交邮箱**：按你的选择原样保留，`[隐去]` 现已随 13 个提交公开。
    2. **面试方材料**：题目说明 `README.md`、`AGENTS.md`、`CLAUDE.md` 和 `assets/music/` 的三首配乐也一并公开了。许可证声明的是你的代码，这些材料的权利仍归面试方。
    3. **残留锁文件**：提交时遇到一个 13:14 留下的 0 字节 `index.lock`，没有进程占用，我确认后删除了。
    4. **仓库首页**：显示的仍是面试题目原文，没有项目介绍，需要的话可以另写一份。

    ## 本次未做的
    - 没有运行构建和测试，因为改动只有许可证文本和一行元数据。
    - 没有启动任何服务或容器，临时文件已全部清理。

    Sources:
    - [the-shop/mitnc（MITNC-1.0 官方仓库）](https://github.com/the-shop/mitnc)
    - [CodingLikeCoking/MIT-No-Proprietary-AI（附原始 MITNC-1.0 全文，用于交叉核对）](https://github.com/CodingLikeCoking/MIT-No-Proprietary-AI)
    - [MLQ.ai：Developers publish 'MIT + No Claude' license](https://mlq.ai/news/developers-publish-mit-no-claude-license-after-anthropic-research-block)
    - [Hacker News 讨论](https://news.ycombinator.com/item?id=[标识隐去])
