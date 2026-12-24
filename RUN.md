# 映页 · 本地运行

使用 Node.js 24、npm、FFmpeg、FFprobe 和中文字体。FFmpeg 需支持 libx264 与 AAC。Linux 请使用非 root 用户，并确保系统允许 Chromium 沙箱运行。应用根目录是工作目录。

```sh
npm ci
npx playwright install chromium --only-shell
cp -n .env.example .env
```

在 .env 中设置独立随机的 ADMIN_PASSWORD，长度至少 12 位。仅在受信任的本机使用测试白名单。不要将 .env、SQLite、运行目录、测试成片或真实手机号提交到仓库。

```sh
npm run build
npm test
npm start
```

默认示例配置在 http://127.0.0.1:3210 提供用户端，管理台在 /admin。单进程运行，不要用多个进程共享同一任务库。

1. 用管理员密码登录，在系统配置填写完整 HTTPS Chat Completions 接口地址、支持多图输入的模型名称和密钥。提交的公开页面文字、截图及抽取的成片画面将发给该模型。模型需要能按要求返回 JSON。未配置时不会生成虚构作品。
2. 在手机号管理中添加授权号码，默认两次。手机号是名单准入凭据，知道号码的人都能使用其额度和访问它的任务。仅适合可信的小范围体验。
3. 回首页输入有权使用的大陆产品网址，验证手机号后点击开始解析。选定一个预览并确认，生成后检查三项下载。若再次制作，需重新解析。模型分析和复核各自可能重试，消耗模型额度。
4. 后台的生成记录可核对网页原文、页面地址、品牌色和创意。访问失败和审核拦截均不消耗次数。等待选择的任务会持续保留，可在同一号码重新验证后继续。

## 存储与发布

- DATA_DIR 下 app.sqlite 和 .settings-key 需要配套备份和恢复。密钥文件仅供服务账号读取。管理台首次保存后，数据库内的配置优先于初始环境变量。任务文件保存在相应子目录，成片不自动过期，需关注磁盘空间。
- 模型接口只接受 HTTPS 公网地址。ALLOW_LOCAL_MODEL 只在本地测试进程内使用，上线不要启用。若启动时配置了 SEED_PHONE，服务会在该手机号不存在时重新添加它。
- 后续部署沿用同一套构建步骤和非特权服务账号。用 systemd 设置 WorkingDirectory 为项目根目录，ExecStart 为 Node 24 的绝对路径加上 --env-file=.env dist/src/server.js。启用 Restart=on-failure，保证浏览器缓存归该账号所有，安装中文字体。应用仅监听回环地址。
- HTTPS 反代设置 TRUST_PROXY=1、COOKIE_SECURE=1。Nginx 保留原 Host，使用真实连接地址覆盖 X-Forwarded-For，传递 X-Forwarded-Proto，允许 Range 请求，避免把 API 查询参数写入访问日志。正式服务使用全新的数据库与管理员密码，不上传本机测试数据。
- 地区判断使用 @ip-location-db/geo-whois-asn-country-mmdb 离线库，含 Number Resource Organization (nro.net) 统计数据，按 CC BY 4.0 使用。需定期更新。IP 归属及网页自报的备案标记不能证明真实经营主体，无法替代人工核验。
