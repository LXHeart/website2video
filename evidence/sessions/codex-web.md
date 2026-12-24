# Codex · 前端协作

2026-12-24 · UTC+8。原始发言保留当时的判断。隐私及操作记录处理方式见索引。

## 12:28:32 · 助手

    我先对齐用户端和管理台的接口，再按你认可的线框图制作页面。会重点检查手机号准入、创意锁定和手机端操作。

## 12:28:32 · 操作 · send_message /root/backend

    我已开始 web/ 前端实现，麻烦尽快发送 API 约定，尤其手机号验证、会话状态、管理后台字段。

## 12:28:37 · 操作 · exec

    text(await tools.exec_command({cmd:`pwd; ls -la; cat AGENTS.md README.md`}))

## 12:29:01 · 操作 · exec

    text((await tools.exec_command({cmd:`cat src/contract.ts package.json; ls web; ls src`})).output)

## 12:29:07 · 操作 · send_message /root/backend

    确认 settings.endpoint 还是 apiUrl？ API 是否新增测试连接？后端 CSS/SVG CSP 是否允许 inline SVG 及 data: URL？我的计划图形采用 web/*.svg 和内联SVG无外部依赖。

## 12:30:17 · 操作 · exec

    text(await tools.exec_command({cmd:`mkdir -p web/public
    cat > web/public/mark.svg <<'EOF'
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44" fill="none">
      <path d="M5 8C5 3 10 1 14 3L39 17C43 19 43 25 39 27L14 41C10 43 5 41 5 36L5 29L18 22L5 15Z" fill="#6440f5"/>
      <path d="M5 8C5 3 10 1 14 3L26 10L5 22Z" fill="#9677ff"/>
      <path d="M5 36C5 41 10 43 14 41L26 34L5 22Z" fill="#39209c"/>
      <path d="M5 15L18 22 5 29Z" fill="#fcfbff"/>
    </svg>
    EOF
    cat > web/index.html <<'EOF'
    <!doctype html>
    <html lang="zh-CN">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta name="theme-color" content="#faf9ff">
      <title>映页 · 网站宣传片制作</title>
      <link rel="icon" href="/mark.svg" type="image/svg+xml">
      <script type="module" src="/main.ts"></script>
    </head>
    <body>
      <header class="topbar">
        <a class="logo" href="/"><img src="/mark.svg" alt="">映页<span>Website2Video</span></a>
        <nav>
          <button id="recent" hidden>最近作品</button>
          <button id="account" hidden></button>
          <button id="help" class="help">使用说明</button>
        </nav>
      </header>
      <main id="main" aria-busy="true"></main>
      <dialog id="modal" aria-labelledby="modal-title"></dialog>
      <div id="notice" role="status"></div>
    </body>
    </html>
    EOF
    cat > web/admin.html <<'EOF'
    <!doctype html>
    <html lang="zh-CN">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>管理后台 · 映页</title>
      <link rel="icon" href="/mark.svg" type="image/svg+xml">
      <script type="module" src="/admin.ts"></script>
    </head>
    <body>
      <main id="main" aria-busy="true"></main>
      <dialog id="modal" aria-labelledby="modal-title"></dialog>
      <div id="notice" role="status"></div>
    </body>
    </html>
    EOF
    cat > web/common.ts <<'EOF'
    import type { Analysis } from '../src/contract'
    import './common.css'

    export type Task = {
      id: string; status: 'analyzing'|'ready'|'rendering'|'done'|'failed'|'rejected'
      url: string; createdAt: string; phone: string; choice: number|null
      progress: string; error: string|null; analysis: Analysis|null
    }

    export const \$ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
    export const main = \$('#main')
    export const modal = \$<HTMLDialogElement>('#modal')
    export const esc = (s: unknown) => String(s ?? '').replaceAll('&', '&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
    export const file = (task: Task, name: string) => '/api/tasks/' + encodeURIComponent(task.id) + '/files/' + name
    export const fullDate = (date: string|null) => date ? new Date(date).toLocaleString('zh-CN', {hour12:false}) : '—'
    export const labels = {analyzing:'分析中',ready:'待选择',rendering:'生成中',done:'已完成',failed:'失败',rejected:'已拦截'}

    export class ApiError extends Error {
      constructor(message: string, readonly status: number) { super(message) }
    }
    export async function api<T>(path: string, body?: object, method = body ? 'POST' : 'GET'): Promise<T> {
      const response = await fetch('/api/' + path, {
        method, cache: 'no-store', signal: AbortSignal.timeout(20000),
        ...(body ? {headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)} : {})
      }).catch(() => { throw new ApiError('暂时无法连接服务器，请稍后再试。', 0) })
      const data = await response.json().catch(() => null)
      if (!response.ok || !data) throw new ApiError(data?.error || '操作失败，请稍后再试。', response.status)
      return data
    }

    export const message = (error: unknown) => error instanceof Error ? error.message : '操作未完成，请稍后重试。'
    let timer: number
    export function notify(text: string) {
      const node = \$('#notice')
      node.textContent = text
      clearTimeout(timer)
      timer = window.setTimeout(() => node.textContent = '', 4200)
    }
    export function showDialog(title: string, content: string, buttons = '<button class="primary" data-close>我知道了</button>') {
      modal.innerHTML = \`<div class="dialog-top"><h2 id="modal-title">\${esc(title)}</h2>
        <button data-close aria-label="关闭" class="close">×</button></div>
        <section>\${content}</section><p class="error" role="alert"></p><div class="actions">\${buttons}</div>\`
      modal.querySelectorAll('button[data-close]').forEach(item => item.addEventListener('click', () => modal.close()))
      if (!modal.open) modal.showModal()
    }
    modal.addEventListener('close', () => modal.replaceChildren())
    modal.addEventListener('click', event => {
      if (event.target !== modal) return
      const {left,top,bottom,right} = modal.[标识隐去]()
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) modal.close()
    })
    EOF
    cat > web/common.css <<'EOF'
    :root {
      color-scheme: light;
      --ink:#18172a;
      --muted:#686779;
      --purple:#643ef0;
      --line:#e6e4ef;
      --tint:#f2efff;
      color:var(--ink);
      font:15px/1.6 -apple-system, BlinkMacSystemFont, "Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
      -webkit-font-smoothing:antialiased;
      text-rendering:optimizeLegibility;
    }
    * {box-sizing:border-box}
    body, h1,h2,h3,p {margin:0}
    body {min-width:300px;background:#f8f8fc}
    button,a,input,textarea {font:inherit;color:inherit}
    button,a {cursor:pointer;text-decoration:none;-webkit-tap-highlight-color:transparent}
    button {border:0;background:none;padding:0}
    button:disabled {opacity:.52;cursor:not-allowed;box-shadow:none}
    button:not(:disabled):hover,a:hover {color:var(--purple)}
    button,a,input,textarea {transition:background-color .18s, color .18s, box-shadow .18s, border-color .18s}
    :focus-visible {outline:3px solid #906efa;outline-offset:3px}
    input,textarea {
      display:block;width:100%;min-width:0;border:1px solid #dcdbe6;background:white;
      padding:12px 14px;border-radius:10px;line-height:1.5;caret-color:var(--purple);
    }
    input:focus,textarea:focus {outline:none;box-shadow:0 0 0 3px #[标识隐去];border-color:#8062ef}
    input::placeholder,textarea::placeholder {color:#9291a3}
    input::-webkit-search-cancel-button {cursor:pointer}
    textarea {resize:vertical}
    [hidden] {display:none!important}
    img,video {max-width:100%;display:block}
    video {width:100%;aspect-ratio:16/9;background:#171622;object-fit:contain}
    .primary,.outline {
      display:inline-flex;align-items:center;justify-content:center;gap:9px;
      padding:10px 18px;border-radius:10px;font-weight:600;font-size:14px;
    }
    .primary {background:var(--purple);color:white;box-shadow:0 4px 10px #[标识隐去]}
    .primary:not(:disabled):hover {color:white;background:#5330d7;box-shadow:0 6px 16px #[标识隐去]}
    .outline {background:white;border:1px solid var(--line)}
    .outline:not(:disabled):hover {border-color:#beaefe;background:#fcfbff}
    .logo {display:flex;align-items:center;gap:9px;font-size:23px;font-weight:750;letter-spacing:-.05em}
    .logo img {width:35px;height:35px}
    .logo span {font-size:14px;color:var(--muted);letter-spacing:-.035em;font-weight:550}
    .error {color:#bf3350;font-size:14px;overflow-wrap:anywhere;margin-top:12px}
    .error:empty {display:none}
    dialog {
      width:min(450px,94%);max-height:88dvh;border:0;padding:26px;
      border-radius:20px;color:var(--ink);box-shadow:0 20px 100px #[标识隐去];
    }
    dialog::backdrop {background:#[标识隐去];backdrop-filter:blur(4px)}
    .dialog-top,.actions {display:flex;gap:12px;align-items:center;justify-content:space-between}
    .dialog-top {margin-bottom:16px}
    .dialog-top h2 {font-size:20px}
    .close {font:24px/1 Arial,sans-serif;border-radius:50%;width:34px;flex:none;height:34px;background:#f4f3fa}
    dialog section {overflow-wrap:anywhere;line-height:1.85;color:var(--muted)}
    dialog p + p {margin-top:10px}
    dialog b {color:var(--ink)}
    .actions {margin-top:24px;justify-content:flex-end}
    .actions:empty {display:none}
    #notice:not(:empty) {
      z-index:10;position:fixed;bottom:5vh;left:50%;transform:translateX(-50%);
      width:max-content;max-width:90%;border-radius:12px;padding:12px 20px;
      background:var(--ink);color:white;font-size:14px;box-shadow:0 8px 30px #[标识隐去];
    }
    @media (max-width:640px) {
      :root {font-size:14px}
      .logo {font-size:20px;gap:5px}
      .logo img {width:29px;height:29px}
      .logo span {display:none}
      input,textarea {font-size:16px}
      dialog {padding:19px}
    }
    @media (prefers-reduced-motion:reduce) {
      *,::before,::after {animation:none!important;transition:none!important}
    }
    EOF`}))

## 12:30:26 · 操作 · send_message /root/backend

    GET /api/me 若未验证预期 HTTP 401，有 active 后续用户创建新任务时覆盖旧作品确认。verify 如果手机号未开通，请直接把管理联系方式包含到 error 中。

## 12:30:35 · 助手

    前后端已对齐接口。手机号通过白名单检查后才能解析，进入创意选择时会明确提示一旦确认就不能改选。接下来我会把任务恢复、余量提示和管理台操作接上。

## 12:31:47 · 操作 · exec

    text(await tools.exec_command({cmd:`cat > web/main.ts <<'EOF'
    import { $, api, ApiError, esc, file, main, message, modal, notify, showDialog, type Task } from './common'
    import './main.css'

    type Account = {phone:string; remaining:number; total:number; used:number; contact:string; active:Task|null}
    const music = {chill:'舒缓 · 25 秒',upbeat:'轻快 · 24 秒',driving:'动感 · 24 秒'}
    const icon = (path: string) => \`<svg width="20" height="20" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">\${path}</svg>\`
    const arrow = icon('<path d="M4 12h16m-7-7 7 7-7 7"/>')
    const download = icon('<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>')
    const linkIcon = icon('<path d="m10 14 4-4m-5 0 4-4a5 5 0 0 1 7 7l-3 3m-2-2-4 4a5 5 0 0 1-7-7l3-3"/>')
    const phoneIcon = icon('<rect x="5.5" y="2.5" width="13" height="19" rx="2.5"/><path d="M11 18h2"/>')
    const accountButton = \$('#account')
    const recentButton = \$('#recent')
    const helpButton = \$('#help')
    let account: Account | undefined
    let timer = 0

    helpButton.insertAdjacentHTML('afterbegin',icon('<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 2.8v.1"/>'))
    helpButton.onclick = () => showDialog('使用说明', \`
      <p><b>1. 验证手机号</b><br>输入已开通使用权限的手机号。只核对白名单，无需短信验证码。</p>
      <p><b>2. 解析网站</b><br>请提交有权使用的中国大陆公开产品网站。政务、社会舆论及违规内容不予处理，请勿提交带有登录信息的链接。</p>
      <p><b>3. 确认创意</b><br>可反复观看三个动态预览。确认其中一个后无法改选，生成成功扣除一次。若生成失败，预占次数会退回。</p>
      <p><b>4. 下载作品</b><br>可以下载视频、封面和宣传文案。请在开始下一次制作前保存好文件。</p>
      \${contact()}\`)
    function contact() {
      return account?.contact ? \`<p>联系管理员　\${esc(account.contact)}</p>\` : ''
    }
    function updateHeader() {
      accountButton.hidden = !account
      accountButton.textContent = account ? account.phone + ' · 余 ' + account.remaining + ' 次' : ''
      recentButton.hidden = account?.active?.status !== 'done' || !main.classList.contains('home')
    }
    accountButton.onclick = () => {
      if (!account) return
      showDialog('使用额度', \`<p>\${esc(account.phone)}　剩余 \${account.remaining} 次</p>
        <p>已使用 \${account.used} 次，共 \${account.total} 次。制作中的任务会预占一次额度。</p>\${contact()}\`,
        '<button class="outline" data-close>返回</button><button class="primary" id="logout">切换手机号</button>')
      \$('#logout').onclick = async () => {
        try { await api('logout',{}); location.replace('/') }
        catch (err) { \$('#modal .error').textContent = message(err) }
      }
    }
    recentButton.onclick = () => { if (account?.active) display(account.active) }
    function screen(type: string, content: string) {
      clearTimeout(timer)
      main.removeAttribute('aria-busy')
      main.className = type
      main.innerHTML = content
      updateHeader()
      window.scrollTo(0,0)
    }
    function home(url = '') {
      screen('home',\`
        <div class="ribbons" aria-hidden="true"></div>
        <section class="intro">
          <h1>让你的网站，<span>动起来<svg aria-hidden="true" viewBox="0 0 36 36"><path d="M18 0Q20 16 36 18Q20 20 18 36Q16 20 0 18Q16 16 18 0" fill="currentColor"/></svg></span></h1>
          <p>输入网址，AI 为你的产品制作专属宣传片</p>
        </section>
        <form id="entry">
          <label for="url">网站地址</label>
          <div class="field">\${linkIcon}<input id="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false"
            placeholder="https://example.com" value="\${esc(url)}" maxlength="2048" required></div>
          <label for="phone">手机号</label>
          <div class="field">\${phoneIcon}
            <input id="phone" type="tel" inputmode="numeric" pattern="1[3-9][0-9]{9}" maxlength="11"
              placeholder="请输入已开通的手机号" autocomplete="tel-national" required>
            <button type="button" id="verify">验证</button>
          </div>
          <p id="error" class="error" role="alert"></p>
          <button type="submit" class="primary" id="start" disabled>开始解析 \${arrow}</button>
          <p class="hint" aria-live="polite"></p>
        </form>
        <div class="specs">
          <span>\${icon('<rect x="2" y="4" width="20" height="15" rx="2"/><path d="m10 8 5 3.5-5 3.5z"/>')}1080P 高清</span>
          <span>\${icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}20–30 秒</span>
          <span>\${icon('<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>')}智能配乐</span>
        </div>\`)

      const phone = \$<HTMLInputElement>('#phone')
      const website = \$<HTMLInputElement>('#url')
      const verify = \$<HTMLButtonElement>('#verify')
      const start = \$<HTMLButtonElement>('#start')
      const error = \$('#error')
      function refresh() {
        \$('.hint').textContent = account ? \`剩余 \${account.remaining} 次 · 每次解析可选一个创意生成视频\` : '仅支持中国大陆公开产品网站 · 需使用白名单手机号'
        if (account) {
          phone.value = account.phone
          phone.disabled = true
          verify.textContent = '已验证'
          verify.disabled = true
          verify.className = 'verified'
        }
        start.disabled = !account || !website.value.trim()
        updateHeader()
      }
      website.oninput = () => { error.textContent = ''; refresh() }
      phone.oninput = () => { error.textContent = '' }
      verify.onclick = async () => {
        if (!phone.reportValidity()) return
        verify.disabled = phone.disabled = true
        verify.textContent = '验证中'
        error.textContent = ''
        try {
          account = await api<Account>('verify',{phone:phone.value})
          if (account.active && ['analyzing','ready','rendering'].includes(account.active.status)) return display(account.active)
          refresh()
        } catch (err) {
          error.textContent = message(err)
          verify.disabled = phone.disabled = false
          verify.textContent = '验证'
        }
      }
      phone.onkeydown = event => {
        if (event.key === 'Enter') { event.preventDefault(); verify.click() }
      }
      \$('#entry').onsubmit = async event => {
        event.preventDefault()
        if (!account || start.disabled) return
        if (account.remaining < 1) {
          showDialog('体验次数已用完', \`<p>当前手机号的使用次数已用完，请联系管理员增加次数。</p>\${contact()}\`)
          return
        }
        let target = website.value.trim()
        if (!target.includes('://')) target = 'https://' + target
        try {
          const parsed = new URL(target)
          if (!['http:','https:'].includes(parsed.protocol) || parsed.username || parsed.password) throw Error()
        } catch {
          error.textContent = '请输入有效的网站地址，例如 https://example.com'
          return
        }
        start.disabled = website.disabled = true
        error.textContent = ''
        try {
          const task = await api<Task>('tasks',{url:target})
          account.remaining--
          display(task)
        } catch (err) {
          error.textContent = message(err)
          start.disabled = website.disabled = false
          if (err instanceof ApiError && [401,403,409].includes(err.status)) await restore(website.value)
        }
      }
      refresh()
    }

    function display(task: Task) {
      if (account) account.active = task
      if (task.status === 'ready' && task.analysis) {
        const a = task.analysis
        screen('workflow',\`
          <h1>选一个喜欢的创意</h1>
          <p>预览可以反复播放。选定后将锁定创意，每次解析只能生成一条视频。</p>
          <details class="report">
            <summary><strong>\${esc(a.brand)}</strong><span>\${esc(a.product)}</span><span class="fold">分析详情</span></summary>
            <dl>
              <dt>目标用户</dt><dd>\${esc(a.audience)}</dd>
              <dt>产品价值</dt><dd>\${esc(a.value)}</dd>
              <dt>核心功能</dt><dd>\${a.features.map(esc).join(' · ')}</dd>
            </dl>
          </details>
          <div class="options">\${a.creatives.map((c,i) => \`
            <article>
              <video aria-label="\${esc(c.title)} 预览" controls muted loop autoplay playsinline preload="auto" src="\${file(task,'preview-'+i+'.mp4')}"></video>
              <aside>
                <small>0\${i+1}　/　\${music[c.music]}</small>
                <h2>\${esc(c.title)}</h2><p>\${esc(c.idea)}</p>
                <button class="primary" data-choice="\${i}">选择此创意 \${arrow}</button>
              </aside>
            </article>\`).join('')}</div>\`)
        main.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((button,i) => {
          button.onclick = () => {
            showDialog('确认生成视频？',\`<p>已选择 <b>\${esc(a.creatives[i]!.title)}</b>。</p>
              <p>确认后不能改选其他创意。生成成功将消耗一次额度。</p>\`,
              '<button data-close class="outline">再看看</button><button class="primary" id="confirm">确认生成</button>')
            const confirm = \$<HTMLButtonElement>('#confirm')
            confirm.onclick = async () => {
              confirm.disabled = true
              button.disabled = true
              try {
                const result = await api<Task>('tasks/'+encodeURIComponent(task.id)+'/select',{index:i})
                modal.close()
                display(result)
              } catch (err) {
                modal.close()
                notify(message(err))
                await restore()
              }
            }
          }
        })
      } else if (task.status === 'done') {
        screen('workflow result',\`
          <h1>你的宣传片已制作完成</h1>
          <p>\${esc(task.analysis?.brand)} · 1080P 高清 · MP4</p>
          <video controls playsinline poster="\${file(task,'poster.png')}" src="\${file(task,'video.mp4')}"></video>
          <div class="downloads">
            \${[['video.mp4','下载视频'],['poster.png','下载封面'],['caption.txt','下载文案']].map(([name,title],i) =>
              \`<a class="\${i===0?'primary':'outline'}" download="\${name}" href="\${file(task,name!)}?download=1">\${download}\${title}</a>\`).join('')}
          </div>
          <section class="copy"><h2>宣传文案</h2><button id="copy" disabled>复制</button><p></p></section>
          <button class="again">制作新视频 \${arrow}</button>\`)
        const caption = \$('.copy p')
        const copy = \$<HTMLButtonElement>('#copy')
        fetch(file(task,'caption.txt')).then(async res => {
          if (!res.ok) throw Error()
          caption.textContent = await res.text()
          copy.disabled = false
        }).catch(() => caption.textContent = '暂无法显示文案，请直接下载文件。')
        copy.onclick = async () => {
    [本机配置或隐私字段隐去]
          catch { notify('无法访问剪贴板，请选中文字手动复制。') }
        }
        \$('.again').onclick = () => home()
      } else if (task.status === 'failed' || task.status === 'rejected') {
        screen('waiting',\`
          <h1>\${task.status==='rejected'?'网站未通过审核':'本次制作未完成'}</h1>
          <p>\${esc(task.error || task.progress)}</p>
          <p>本次未扣除使用次数。</p>
          <button class="primary" id="return">返回首页</button>\`)
        \$('#return').onclick = () => home(task.status==='failed'?task.url:'')
      } else {
        const rendering = task.status === 'rendering'
        const selected = task.choice !== null ? task.analysis?.creatives[task.choice]?.title : ''
        screen('waiting',\`
          <div class="loader" aria-hidden="true"><img src="/mark.svg" alt=""></div>
          <h1>\${rendering?'正在制作你的宣传片':'正在了解你的网站'}</h1>
          <p class="url">\${esc(selected || task.url)}</p>
          <p class="progress" aria-live="polite"></p>
          <p>已预占一次额度。刷新页面可恢复进度。</p>\`)
        const progress = \$('.progress')
        progress.textContent = task.progress
        async function poll() {
          try {
            const next = await api<Task>('tasks/'+encodeURIComponent(task.id))
            if (!progress.isConnected) return
            if (next.status !== task.status) {
              if (['done','failed','rejected'].includes(next.status)) {
                // Ask the server for the committed quota after a terminal transition.
                try { account = await api<Account>('me') } catch { account = undefined }
              }
              return display(next)
            }
            progress.textContent = next.progress
          } catch (err) {
            if (err instanceof ApiError && [401,403,404].includes(err.status)) return restore()
            progress.textContent = '连接中断，正在重新连接…'
          }
          timer = window.setTimeout(poll,2000)
        }
        timer = window.setTimeout(poll,1600)
      }
    }
    async function restore(url = '') {
      try { account = await api<Account>('me') }
      catch (err) {
        account = undefined
        if (!(err instanceof ApiError && err.status === 401)) notify(message(err))
      }
      if (account?.active && !['failed','rejected'].includes(account.active.status) && (!url || account.active.status !== 'done')) {
        display(account.active)
      } else home(url)
    }
    void restore()
    EOF`}))

## 12:31:54 · 操作 · exec

    text((await tools.exec_command({cmd:`cat package.json tsconfig*.json; ls src; ls web; date -u; git status --short`})).output)

## 12:32:08 · 助手

    用户端已接好解析、三个预览、确认锁定和下载流程。正在补管理台的手机号增额、审核记录和模型配置，随后会检查桌面与手机页面的实际显示。

## 12:33:08 · 操作 · exec

    text(await tools.exec_command({cmd:`cat > web/public/film.svg <<'EOF'
    <svg xmlns="http://www.w3.org/2000/svg" width="460" height="650" viewBox="0 0 460 650" fill="none">
      <defs>
        <linearGradient id="front">
          <stop stop-color="#5231E5"/>
          <stop offset=".28" stop-color="#8264F8"/>
          <stop offset=".68" stop-color="#C1AAFF"/>
          <stop offset="1" stop-color="#EEE8FF"/>
        </linearGradient>
        <linearGradient id="shine" x1="0" y1="0" x2="0.08" y2="1">
          <stop stop-color="white" stop-opacity=".32"/>
          <stop offset=".55" stop-color="#FC83BF" stop-opacity="0"/>
          <stop offset="1" stop-color="#7250F4" stop-opacity=".24"/>
        </linearGradient>
        <linearGradient id="back">
          <stop stop-color="#C9BAFA"/>
          <stop offset=".3" stop-color="#9071F4"/>
          <stop offset=".76" stop-color="#5939D3"/>
          <stop offset="1" stop-color="#31188F"/>
        </linearGradient>
        <linearGradient id="tail">
          <stop stop-color="#A697FA"/>
          <stop offset=".45" stop-color="#DED1FF"/>
          <stop offset="1" stop-color="#F4F1FF" stop-opacity="0"/>
        </linearGradient>
        <path id="arch" d="M-10 70C85 140 286 94 286 178V311C286 227 85 273 -10 203Z"/>
        <path id="holes" d="M-10 70C85 140 286 94 286 178M286 178C286 257 88 260 88 351M88 351C88 435 305 420 432 501"/>
      </defs>
      <g transform="rotate(9 160 235)">
        <path d="M286 178C286 257 88 260 88 351V484C88 393 286 390 286 311Z" fill="url(#back)"/>
        <path d="M157 281V414M241 227V360" stroke="#E7E0FF" stroke-opacity=".25" stroke-width="2"/>
        <use href="#arch" fill="url(#front)"/>
        <use href="#arch" fill="url(#shine)"/>
        <path d="M60 99V232M191 125V258M262 145V278" stroke="#F6F4FF" stroke-opacity=".68" stroke-width="2"/>
        <path d="M114 150 148 176 114 191Z" fill="#FFF" fill-opacity=".84"/>
        <path d="M88 351C88 435 305 420 432 501V634C305 553 88 568 88 484Z" fill="url(#tail)"/>
        <path d="M130 399V532M235 432V565M353 466V599" stroke="#FBFAFF" stroke-width="2"/>
        <g stroke="#F9F7FF" stroke-opacity=".8" stroke-width="6" stroke-dasharray="8 8">
          <use href="#holes" y="10"/>
          <use href="#holes" y="123"/>
        </g>
      </g>
      <path d="M218 26Q220 46 238 48Q220 50 218 70Q216 50 198 48Q216 46 218 26" fill="#A991FA"/>
      <circle cx="66" cy="344" r="7" fill="#F6A77D"/>
    </svg>
    EOF
    cat > web/main.css <<'EOF'
    body {
      min-height:100svh;
      background:radial-gradient(ellipse at 48% 3%,#fff 18%,transparent 75%),linear-gradient(158deg,#f6f4ff,#fafaff 50%,#efedff);
      background-attachment:fixed;
    }
    .topbar,.topbar nav,.help,.specs,.specs span {display:flex;align-items:center}
    .topbar {padding:24px clamp(20px,5.4vw,112px);justify-content:space-between;position:relative;z-index:1}
    .topbar nav {gap:24px;font-size:14px;font-weight:550}
    .help {gap:6px}
    .topbar svg,.specs svg {width:17px}
    #account {color:var(--purple)}
    .home {display:grid;justify-items:center;padding:clamp(38px,8vh,132px) 20px 62px;isolation:isolate;position:relative;overflow:hidden}
    .ribbons {position:absolute;inset:0;pointer-events:none;z-index:-1}
    .ribbons::before,.ribbons::after {
      content:"";position:absolute;top:1%;width:min(36vw,680px);height:100%;
      left:-4%;background:url('/film.svg') center / contain no-repeat;
      animation:float 9s ease-in-out infinite;
    }
    .ribbons::after {left:auto;right:-4%;top:8%;scale:-1 -1;animation-delay:-4s}
    @keyframes float {50% {translate:0 -14px;rotate:2deg}}
    .intro {text-align:center}
    .intro h1 {font-size:clamp(44px,5.25vw,82px);letter-spacing:-.062em;line-height:1.28;font-weight:800}
    .intro h1 span {color:var(--purple);position:relative;display:inline-block}
    .intro h1 svg {width:.4em;height:.4em;position:absolute;top:-.08em;right:-.34em;color:#896aff;animation:twinkle 4s infinite ease}
    @keyframes twinkle {50% {scale:.65;rotate:45deg}}
    .intro p {margin-top:17px;color:var(--muted);font-size:clamp(16px,1.4vw,21px);letter-spacing:.01em}
    #entry {
      text-align:left;margin:42px auto 27px;width:min(510px,100%);
      background:#fffe;border:1px solid white;border-radius:24px;padding:30px 34px 23px;
      box-shadow:0 3px 9px #[标识隐去],0 21px 60px #[标识隐去],0 0 0 1px #[标识隐去];
    }
    #entry label {display:block;font-size:14px;font-weight:650;margin-bottom:8px}
    .field + label {margin-top:19px}
    .field {position:relative}
    .field input {background:#fbfbfe;height:54px;padding-left:47px;border-radius:12px;font-size:16px}
    .field input:focus {background:white}
    .field input:disabled {color:var(--muted);-webkit-text-fill-color:var(--muted);opacity:1}
    .field > svg {position:absolute;top:17px;left:16px;color:#86839a}
    #phone {padding-right:86px}
    #verify {position:absolute;top:50%;right:1px;transform:translateY(-50%);border-left:1px solid var(--line);font-size:14px;font-weight:650;color:var(--purple);padding:0 19px}
    #verify:hover {color:#4c2cc7}
    #verify.verified {color:#008b63;opacity:1}
    #start {width:100%;margin-top:25px;height:54px;font-size:17px;border-radius:12px;gap:11px;background:linear-gradient(108deg,#7653fd,#5933e5)}
    #start:not(:disabled):hover {background:#5330d7;box-shadow:0 6px 21px #[标识隐去]}
    #start:disabled {opacity:.76}
    #entry .hint {margin-top:15px;text-align:center;font-size:13px;color:var(--muted)}
    .specs {gap:26px;font-size:13px;font-weight:500;color:#706e86}
    .specs span {gap:6px}
    .specs svg {color:var(--purple)}
    .workflow,.waiting {margin:40px auto 0;text-align:center;width:min(1160px,93%);padding:0 0 60px;overflow-wrap:anywhere}
    .workflow h1,.waiting h1 {font-size:clamp(26px,3vw,44px);line-height:1.3;letter-spacing:-.04em}
    .workflow>p,.waiting p,.options p {color:var(--muted);margin-top:12px}
    .report,.copy,.options article {background:white;border:1px solid var(--line);box-shadow:0 8px 24px #[标识隐去];border-radius:18px;text-align:left}
    .report {margin:32px 0 22px;padding:20px 22px}
    .report summary {display:flex;align-items:center;gap:16px;cursor:pointer}
    .report summary::-webkit-details-marker {display:none}
    .report strong {font-size:20px}
    .report summary>span {flex:1;color:var(--muted)}
    .report .fold {color:var(--purple);flex:none;font-size:14px}
    .fold::after {content:"";display:inline-block;height:6px;width:6px;transform:translateY(-2px) rotate(45deg);border:solid currentColor;border-width:0 1.5px 1.5px 0;margin-left:9px}
    .report[open] .fold::after {transform:rotate(225deg)}
    .report dl {display:grid;grid-template-columns:max-content 1fr;gap:10px 20px;margin-bottom:0;border-top:1px solid var(--line);padding-top:16px}
    .report dt {color:var(--muted)}
    .report dd {margin:0}
    .options {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
    .options article,.options aside {display:flex;flex-direction:column;overflow:hidden}
    .options aside {padding:22px;flex:1}
    .options small {color:var(--purple);font-weight:600}
    .options h2 {font-size:21px;margin-top:8px;line-height:1.4}
    .options p {font-size:14px;margin:8px 0 20px;line-height:1.75;flex:1}
    .waiting {padding-top:14vh}
    .waiting .url {font-size:14px}
    .waiting .progress {font-size:19px;font-weight:600;color:var(--purple);margin-top:34px}
    .waiting button {margin-top:24px}
    .loader {display:grid;place-items:center;height:86px;width:86px;margin:0 auto 36px;background:white;box-shadow:0 8px 24px #[标识隐去];border-radius:50%;position:relative}
    .loader img {width:45px}
    .loader::before {content:"";position:absolute;inset:-6px;border:3px solid #[标识隐去];border-top-color:var(--purple);border-radius:50%;animation:turn 1.5s infinite linear}
    @keyframes turn {to {rotate:360deg}}
    .result {max-width:760px}
    .result video {border-radius:18px;margin:24px 0;box-shadow:0 8px 25px #[标识隐去]}
    .downloads {display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
    .copy {margin-top:22px;padding:20px 24px;display:grid;gap:10px}
    .copy #copy {grid-area:1/2;font-size:14px;color:var(--purple);justify-self:end}
    .copy h2 {font-size:17px}
    .copy p {grid-column:1/-1;color:var(--muted);white-space:pre-wrap}
    .again {margin-top:26px;font-weight:600;display:inline-flex;align-items:center;gap:8px;color:var(--purple)}
    @media (max-width:980px) {
      .ribbons::before {left:-12%}
      .ribbons::after {right:-12%}
    }
    @media (max-width:800px) {
      .ribbons {opacity:.42}
      .ribbons::before {left:-16%}
      .ribbons::after {right:-16%}
      .options {grid-template-columns:1fr}
      .workflow {max-width:550px}
      .report summary {display:grid;grid-template-columns:1fr auto;gap:8px}
      .report summary>span:not(.fold) {grid-area:2/1/3/3}
      .report strong {font-size:17px}
    }
    @media (max-width:640px) {
      .topbar {padding:19px 16px}
      .topbar nav {gap:12px;font-size:12px}
      .help {gap:3px}
      .help svg {display:none}
      .home {padding:clamp(48px,9svh,94px) 16px 68px}
      .ribbons {opacity:.34}
      .ribbons::before,.ribbons::after {width:200px;height:280px;left:-87px;top:-110px}
      .ribbons::after {right:-108px;left:auto;top:auto;bottom:-100px}
      .intro h1 {font-size:clamp(30px,9vw,46px)}
      .intro p {font-size:14px;margin-top:13px}
      #entry {padding:23px 20px 20px;margin:31px auto 23px;border-radius:20px}
      #entry .hint {font-size:12px}
      #verify {padding:0 14px}
      .specs {font-size:12px;gap:14px}
      .specs span {gap:4px}
      .specs svg {width:15px}
      .downloads {gap:8px}
      .downloads a {padding:12px 4px;gap:5px;font-size:13px}
      .downloads svg {width:15px}
      .workflow {margin-top:24px}
    }
    EOF
    cat vite.config.ts
    ./node_modules/.bin/tsc -p tsconfig.web.json`}))

## 12:33:21 · 操作 · exec

    store('preview',`async (url='/',variant=0) => {
    const result=await tools.exec_command({cmd:\`node --input-type=module <<'NODE'
    import {createServer} from 'vite';
    import {chromium} from 'playwright';
    import sharp from 'sharp';
    const server = await createServer({logLevel:'silent',server:{host:'127.0.0.1',port:5871}});await server.listen()
    const browser = await chromium.launch()
    for (const [width,height] of [[1440,900],[390,844]]) {
    const page=await browser.newPage({viewport:{width,height}})
    await page.route('**/api/**',r=>r.fulfill({status:401,json:{error:'未验证'}}))
    await page.goto(server.resolvedUrls.local[0] + '\${url.slice(1)}')
    await page.waitForTimeout(400)
    console.log((await sharp(await page.screenshot()).resize(Math.min(1000,width)).jpeg({quality:80}).toBuffer()).toString('base64'))
    }
    await browser.close();await server.close()
    NODE\`,max_output_tokens:150000})
    for(const val of result.output.trim().split('\\n')) if(val.startsWith('/9j/'))image('data:image/jpeg;base64,'+val);else text(val.slice(0,400));
    }`)
    await eval(load('preview'))('/')

## 12:33:34 · 操作 · exec

    text(await tools.exec_command({cmd:`cat src/db.ts src/api-queue.ts; cat src/contract.ts; ls src; git status --short; date -u`}))

## 12:33:41 · 操作 · exec

    text((await tools.exec_command({cmd:`cat src/api.ts`})).output)

## 12:33:55 · 操作 · exec

    text(await tools.exec_command({cmd:`python3 - <<'PY'
    p='web/main.ts'
    s=open(p).read().replace('maxlength="2048"','maxlength="2000"')
    s=s.replace('''    if (account.remaining < 1) {
          showDialog''','''    if (account.remaining < 1) {
          // An administrator may have just added quota in another session.
          start.disabled = website.disabled = true
          try {
            account = await api<Account>('me')
            if (account.active && ['analyzing','ready','rendering'].includes(account.active.status)) return display(account.active)
            refresh()
          } catch (err) {
            notify(message(err))
            return restore(website.value)
          } finally { start.disabled = website.disabled = false }
        }
        if (account.remaining < 1) {
          showDialog''')
    s=s.replace('await restore(website.value)','await restore(website.value)')
    open(p,'w').write(s)
    p='web/main.css'
    s=open(p).read().replace('.ribbons {opacity:.34}', '.ribbons {opacity:.34;position:fixed;z-index:-1;overflow:hidden}').replace('left:-87px;top:-110px', 'left:-99px;top:-82px').replace('bottom:-100px','bottom:-66px')
    open(p,'w').write(s)
    PY
    ./node_modules/.bin/tsc -p tsconfig.web.json && git add web/common.css web/common.ts web/index.html web/main.css web/main.ts web/public && git diff --cached --check -- web && git commit -m 'Build responsive site analysis, creative approval and video delivery flow' -- web/common.css web/common.ts web/index.html web/main.css web/main.ts web/public`}))

## 12:35:35 · 操作 · exec

    text(await tools.exec_command({cmd:`cat > web/admin.ts <<'EOF'
    import { $, api, ApiError, esc, file, fullDate, labels, main, message, modal, notify, showDialog, type Task } from './common'
    import './admin.css'

    interface User {
      id:number; phone:string; total:number; used:number; remaining:number; disabled:boolean; lastAt:string|null
    }
    interface Dashboard {
      stats:{users:number; tasks:number; done:number; failed:number; rejected:number; running:number}
      users:User[]
      tasks:Task[]
      violations:{phone:string; url:string; reason:string; createdAt:string}[]
      settings:{endpoint:string; model:string; contact:string; defaultQuota:number; blacklist:string[]; keySet:boolean}
    }
    const menu = ['数据概览','手机号管理','生成记录','违规记录','系统配置']
    const logo = '<a class="logo" href="/"><img src="/mark.svg" alt="">映页<span>管理后台</span></a>'
    let tab = 0
    let query = ''
    let data: Dashboard
    let request = 0

    function login() {
      modal.close()
      main.innerHTML = \`<form class="login box">\${logo}<h1>管理员登录</h1>
        <label>管理密码<input id="password" type="password" autocomplete="current-password" required></label>
        <p class="error" role="alert"></p><button type="submit" class="primary">登录</button></form>\`
      \$('.login').onsubmit = async event => {
        event.preventDefault()
        const submit = \$<HTMLButtonElement>('.login button')
        submit.disabled = true
        try {
          await api('admin/login',{password:\$<HTMLInputElement>('#password').value})
          await load()
        } catch (err) {
          \$('.login .error').textContent = message(err)
        } finally { submit.disabled = false }
      }
    }
    function onError(err: unknown) {
      if (err instanceof ApiError && err.status === 401) { login(); notify('请重新登录管理后台。'); return }
      if (modal.open) \$('#modal .error').textContent = message(err)
      else notify(message(err))
    }
    async function load() {
      const id = ++request
      try {
        const latest = await api<Dashboard>('admin' + (query && tab === 1 ? '?q='+encodeURIComponent(query) : ''))
        if (id !== request) return
        data = latest
        if (!main.querySelector('#workspace')) {
          main.innerHTML = \`<aside>\${logo}
              <nav>\${menu.map((name,i)=>\`<button data-tab="\${i}">\${name}</button>\`).join('')}</nav>
              <footer><a href="/">返回网站</a><button id="logout">退出登录</button></footer>
            </aside>
            <section id="workspace">
              <header><h1></h1><button class="outline" id="refresh">刷新数据</button></header>
              <div id="content"></div>
            </section>\`
          main.querySelectorAll('nav button').forEach((button,i) => button.addEventListener('click', () => {tab=i; void load()}))
          \$('#logout').onclick = async () => {
            try { await api('admin/logout',{}); location.reload() } catch (err) { onError(err) }
          }
          \$('#refresh').onclick = () => void load()
        }
        main.querySelectorAll('nav button').forEach((button,i) => button.setAttribute('aria-current', String(i===tab)))
        \$('header h1').textContent = menu[tab]!
        \$('#refresh').hidden = tab===4
        \$('#content').innerHTML = [overview, users, () => tasks(data.tasks), violations, settings][tab]!()
        bindActions()
      } catch (err) {
        if (id !== request) return
        if (err instanceof ApiError && err.status === 401) login()
        else if (!main.hasChildNodes()) {
          main.innerHTML = '<div class="login box"><p>加载失败，请检查服务连接。</p><button class="outline">重新加载</button></div>'
          \$('.login button').onclick = () => location.reload()
        } else onError(err)
      } finally { main.removeAttribute('aria-busy') }
    }

    function table(cols:string[], rows:string[][]) {
      return \`<div class="table-wrap"><table><thead><tr>\${cols.map(col=>\`<th>\${col}</th>\`).join('')}</tr></thead>
        <tbody>\${rows.map(row=>\`<tr>\${row.map(item=>\`<td>\${item}</td>\`).join('')}</tr>\`).join('')}</tbody></table>
        \${rows.length?'':'<p class="empty">暂无记录</p>'}</div>\`
    }
    function overview() {
      const s = data.stats
      return \`<div class="metrics">\${[
        ['白名单手机号',s.users],['解析任务',s.tasks],['生成成功',s.done],
        ['生成失败',s.failed],['违规拦截',s.rejected],['处理中',s.running]
      ].map(([name,value])=>\`<div class="box"><span>\${name}</span><strong>\${value}</strong></div>\`).join('')}</div>
      \${!data.settings.keySet || !data.settings.endpoint || !data.settings.model ? '<p class="warn">请先在系统配置中填写模型接口、模型名称及密钥。</p>':''}
      <h2>最近任务</h2>\${tasks(data.tasks.slice(0,5))}\`
    }
    function tasks(list: Task[]) {
      return \`<section class="box">\${table(['手机号','网站','提交时间','状态','创意','操作'],list.map((t,i)=>[
        esc(t.phone),\`<div class="url">\${esc(t.url)}</div>\`,fullDate(t.createdAt),
        \`<span class="tag \${t.status}">\${labels[t.status]}</span>\`,t.choice===null?'—':esc(t.analysis?.creatives[t.choice]?.title),
        \`<button data-detail="\${i}">查看详情</button>\`
      ]))}</section>\`
    }
    function users() {
      return \`<section class="box"><div class="bar">
        <form id="search"><input type="search" name="query" inputmode="numeric" pattern="[0-9]{0,11}" maxlength="11"
          placeholder="搜索手机号或尾号" aria-label="搜索手机号" value="\${esc(query)}"><button class="outline">搜索</button></form>
        <button class="primary" id="new">添加手机号</button></div>
        \${table(['手机号','总次数','已使用','剩余','状态','上次验证','操作'],data.users.map((u,i)=>[
          esc(u.phone),String(u.total),String(u.used),String(u.remaining),
          u.disabled?'<span class="tag failed">已禁用</span>':'<span class="tag done">正常</span>', fullDate(u.lastAt),
          \`<div class="ops"><button data-add="\${i}">增加次数</button><button data-toggle="\${i}">\${u.disabled?'启用':'禁用'}</button>
          <button class="danger" data-delete="\${i}">删除</button></div>\`
        ]))}</section><small>剩余次数已扣除进行中任务的预占额度。</small>\`
    }
    function violations() {
      return \`<section class="box">\${table(['手机号','提交网址','拦截原因','提交时间'], data.violations.map(v=>[
        esc(v.phone),\`<div class="url">\${esc(v.url)}</div>\`,esc(v.reason),fullDate(v.createdAt)
      ]))}</section>\`
    }
    function settings() {
      const s = data.settings
      return \`<form id="settings">
        <section class="box"><h2>模型配置</h2>
          <label>接口地址<input type="url" name="endpoint" value="\${esc(s.endpoint)}" maxlength="1000" placeholder="https://…/v1/chat/completions"></label>
          <small>请填写完整的 Chat Completions 接口地址，不含密钥及查询参数。</small>
          <label>模型名称<input name="model" maxlength="200" value="\${esc(s.model)}" placeholder="支持视觉理解及代码生成的模型"></label>
          <label>API 密钥<input type="password" autocomplete="new-password" name="apiKey" maxlength="4096" placeholder="\${s.keySet?'已配置，留空不更新':'请输入模型 API 密钥'}"></label>
          <small>更换接口时请重新输入密钥。</small>
        </section>
        <section class="box"><h2>使用与安全</h2>
          <label>新增手机号的默认次数<input type="number" required name="defaultQuota" min="1" max="10000" value="\${s.defaultQuota}"></label>
          <label>管理员联系方式<input name="contact" maxlength="200" value="\${esc(s.contact)}" placeholder="对外公开的联系信息"></label>
          <label>域名黑名单<textarea rows="5" name="blacklist" placeholder="每行一个域名，如 example.com">\${esc(s.blacklist.join('\\n'))}</textarea></label>
          <small>只允许符合审核要求的中国大陆公开网站。</small>
        </section><button type="submit" class="primary">保存配置</button>
      </form>\`
    }
    function detail(task: Task) {
      const a = task.analysis
      showDialog('任务详情', \`
        <p><b>\${esc(task.phone)}</b> · \${fullDate(task.createdAt)}</p>
        <p>\${esc(task.url)}</p>
        <p>\${labels[task.status]} · \${esc(task.error || task.progress)}</p>
        \${task.status==='done'?\`<video controls poster="\${file(task,'poster.png')}" src="\${file(task,'video.mp4')}"></video>
          <a class="text" href="\${file(task,'caption.txt')}?download=1" download>下载文案</a>\`:''}
        \${a?\`<hr><h3>\${esc(a.brand)}</h3>
          <p>\${esc(a.product)}</p>
          <p><b>目标用户</b>　\${esc(a.audience)}</p>
          <p><b>核心价值</b>　\${esc(a.value)}</p>
          <p><b>产品特点</b>　\${a.features.map(esc).join(' · ')}</p>
          <p><b>品牌色</b>　\${esc(a.color)}</p>
          <p><b>资料来源</b><br>\${a.sources.map(esc).join('<br>')}</p>
          <hr><h3>创意方案</h3>\${a.creatives.map((c,i) => \`<p><b>\${task.choice===i?'✓ 已选　':''}\${esc(c.title)}</b><br>\${esc(c.idea)}</p>\`).join('')}\`:''}\`)
    }

    function edit(title:string, content:string, action:(fields:FormData)=>Promise<unknown>) {
      showDialog(title, \`<form id="edit">\${content}</form>\`,\`
        <button data-close class="outline">取消</button><button form="edit" class="primary" id="submit">确认</button>\`)
      const form = \$<HTMLFormElement>('#edit')
      const button = \$<HTMLButtonElement>('#submit')
      form.onsubmit = async event => {
        event.preventDefault()
        if (button.disabled) return
        button.disabled = true
        try {
          await action(new FormData(form))
          modal.close()
          await load()
          notify('已完成操作')
        } catch (err) { onError(err) }
        finally { button.disabled = false }
      }
    }
    function bindActions() {
      main.querySelectorAll<HTMLButtonElement>('[data-detail]').forEach((b,i) => b.onclick = () => detail(data.tasks[i]!))
      if (tab===1) {
        const search = \$<HTMLFormElement>('#search')
        search.onsubmit = event => {
          event.preventDefault()
          query = String(new FormData(search).get('query') || '')
          void load()
        }
        \$('#new').onclick = () => edit('添加手机号',\`
          <label>手机号<input type="tel" name="phone" pattern="1[3-9][0-9]{9}" inputmode="numeric" maxlength="11" required placeholder="11 位手机号"></label>
          <label>可用次数<input name="total" type="number" value="\${data.settings.defaultQuota}" min="1" max="10000" required></label>\`,
          fields => api('admin/users',{phone:fields.get('phone'),total:Number(fields.get('total'))}))
        data.users.forEach((u,i) => {
          const path = 'admin/users/' + u.id
          \$(\`[data-add="\${i}"]\`).onclick = () => edit('增加使用次数',\`
            <p>\${esc(u.phone)}　当前剩余 \${u.remaining} 次</p>
            <label>增加次数<input type="number" name="add" min="1" max="10000" value="1" required></label>\`,
            fields => api(path,{add:Number(fields.get('add'))},'PATCH'))
          \$(\`[data-toggle="\${i}"]\`).onclick = () => edit((u.disabled?'启用':'禁用')+'手机号',
            \`<p>确认\${u.disabled?'启用':'禁用'} \${esc(u.phone)}？</p>\`,() => api(path,{disabled:!u.disabled},'PATCH'))
          \$(\`[data-delete="\${i}"]\`).onclick = () => edit('删除手机号',
            \`<p>确认从白名单移除 \${esc(u.phone)}？该号码将无法再访问之前的作品。</p>\`, () => api(path,undefined,'DELETE'))
        })
      }
      if (tab===4) {
        const form = \$<HTMLFormElement>('#settings')
        const button = \$<HTMLButtonElement>('#settings button')
        form.onsubmit = async event => {
          event.preventDefault()
          if (button.disabled) return
          button.disabled = true
          const fields = new FormData(form)
          try {
            await api('admin/settings', {
              ...Object.fromEntries(fields),defaultQuota:Number(fields.get('defaultQuota')),
              blacklist:String(fields.get('blacklist')).split(/\\s+/).filter(Boolean)
            },'PATCH')
            form.reset()
            await load()
            notify('配置已保存')
          } catch (err) { onError(err) }
          finally { button.disabled = false }
        }
      }
    }
    void load()
    EOF
    cat > web/admin.css <<'EOF'
    main {display:flex;min-height:100dvh}
    .login {margin:auto;width:min(386px,92%);padding:36px}
    .login h1 {margin:30px 0 18px}
    .login button {width:100%;margin-top:20px}
    .box {background:white;border:1px solid var(--line);border-radius:16px;box-shadow:0 4px 14px #[标识隐去]}
    aside {display:flex;flex-direction:column;width:216px;flex:none;padding:26px 18px;gap:30px;background:white;border-right:1px solid var(--line);height:100dvh;position:sticky;top:0}
    .logo {justify-content:center}
    nav {display:grid;gap:5px}
    nav button {width:100%;padding:11px 20px;border-radius:10px;text-align:left;font-size:15px;font-weight:550;color:#505062}
    nav button:hover {background:#faf9fe}
    nav button[aria-current=true] {background:var(--tint);color:var(--purple);font-weight:650}
    footer,header,.bar {display:flex;justify-content:space-between;align-items:center;gap:10px}
    footer {margin-top:auto;padding:14px 9px 0;color:var(--muted);border-top:1px solid var(--line);font-size:13px}
    #workspace {flex:1;min-width:0;max-width:1400px;margin:0 auto;padding:40px clamp(20px,3.8vw,64px)}
    header {margin-bottom:26px;min-height:44px}
    h1 {font-size:25px}
    h2 {font-size:18px;margin-bottom:12px}
    h3 {font-size:16px;color:var(--ink)}
    hr {border:0;border-top:1px solid var(--line);margin:19px 0}
    .metrics {display:grid;grid-template-columns:repeat(3,1fr);gap:16px;margin-bottom:30px}
    .metrics .box {padding:17px 21px}
    .metrics span,small {font-size:14px;color:var(--muted)}
    .metrics strong {display:block;font-size:30px;font-variant-numeric:tabular-nums}
    small {display:block;margin-top:9px;font-size:13px}
    .warn {background:#fff0d6;color:#7d4c14;border-radius:10px;padding:14px 16px;margin-bottom:18px}
    .bar {padding:18px 20px;flex-wrap:wrap}
    #search {display:flex;gap:8px;align-items:center}
    #search input {height:44px}
    button {white-space:nowrap}
    .table-wrap {overflow:auto;border-radius:16px}
    table {border-collapse:collapse;width:100%;text-align:left;font-size:14px;white-space:nowrap}
    td,th {padding:16px;border-bottom:1px solid var(--line)}
    td {font-variant-numeric:tabular-nums}
    td .url,td:nth-child(5),td:nth-child(3) {max-width:290px;white-space:normal;overflow-wrap:anywhere}
    th {background:#fbfbfd;color:var(--muted);font-weight:550}
    tbody tr:last-child td {border-bottom:0}
    tbody tr:hover {background:#fcfbff}
    .empty {color:var(--muted);padding:54px 0;text-align:center}
    .tag {background:var(--tint);color:var(--purple);border-radius:6px;padding:4px 8px;font-size:13px}
    .done {background:#def8ef;color:#167454}
    .failed,.rejected {background:#feeef0;color:#bb3054}
    td button,.text {color:var(--purple)}
    td button:hover,.text:hover {text-decoration:underline}
    .danger {color:#b1274d}
    .ops {display:flex;gap:14px}
    label {display:block;margin-top:16px;font-weight:550;color:var(--ink);font-size:14px}
    label input,label textarea {font-weight:400;margin-top:6px}
    #settings {max-width:760px}
    #settings .box {padding:22px 24px 26px;margin-bottom:18px}
    #settings button {padding:12px 30px}
    dialog:has(video),dialog:has(hr) {width:min(680px,94%)}
    dialog video {margin:18px 0 8px;border-radius:12px}
    @media (max-width:900px) {
      main {display:block}
      aside {position:static;width:auto;height:auto;display:grid;grid-template-columns:1fr auto;gap:15px;padding:14px 16px 0;border-right:0;border-bottom:1px solid var(--line)}
      .logo {justify-content:start}
      nav {grid-area:2/1/3/3;display:flex;min-width:0;overflow:auto;gap:1px;padding-bottom:8px}
      nav button {padding:9px 12px;font-size:14px;text-align:center}
      footer {grid-area:1/2;padding:0;border:0;margin:0;gap:18px}
      #workspace {padding:20px 14px}
      .login {margin:16vh auto 0}
    }
    @media (max-width:600px) {
      .metrics {grid-template-columns:repeat(2,1fr);gap:10px}
      .metrics .box {padding:14px}
      .metrics strong {font-size:24px}
      .metrics span {font-size:13px}
      #settings .box,.bar {padding:16px}
      #search {width:100%}
      .bar .primary {width:100%}
      h1 {font-size:22px}
      header {margin-bottom:14px}
    }
    EOF
    ./node_modules/.bin/tsc -p tsconfig.web.json && git add web/admin.* && git diff --cached --check -- web && git commit -m 'Add administrator controls for access, quotas, site records, review and model settings' -- web/admin.*`}))

## 12:35:45 · 操作 · send_message /root

    web/ 用户端+后台已提交 5c5a10a、44a3f85。tsc -p tsconfig.web.json 通过，已用 Playwright 目视首页。可开始集成构建：#url、#phone、#verify、#start，预览 button[data-choice='0']、#confirm，#.again（按钮 .again），用户余量 #account。后台 /admin 输入 #password，nav [data-tab='1'] 手机号，#new 打开新增弹窗。下一步我自测隔离临时 web/ 的模拟 API 浏览器流程。

## 12:35:55 · 助手

    页面和管理台已通过 TypeScript 检查。我会用临时数据库跑浏览器测试，验证两次用完后能否拦住第三次，以及管理员加次数后能否继续。模型和视频制作会用测试替身，避免把界面测试算成真实成片验收。

## 12:36:17 · 操作 · exec

    store('uat',`export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
    node --import tsx --input-type=module <<'NODE'
    import {createApp} from './src/api.ts'
    import {build} from 'vite'
    import {chromium} from 'playwright'
    import {randomUUID} from 'node:crypto'
    import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
    import {resolve} from 'node:path'
    import assert from 'node:assert/strict'
    const dir=mkdtempSync(resolve('web','.smoke-'))
    [本机配置或隐私字段隐去]
    let app, browser
    try {
      await build({build:{outDir:dir,copyPublicDir:true},logLevel:'silent'})
      const sample = {
        brand:'产品 & 测试',product:'将商品整理成册',audience:'整理者',value:'省时间',features:['封面制作','产品详情整理','资料校正'],
        sources:['https://example.com'],color:'#878ffb',
        creatives:['chill','upbeat','driving'].map((music,index) => ({music,title:'测试方案 '+index,idea:'给整理者提供直观的册子和封面制作展示。'}))
      }
      app=createApp({adminPassword, webDir:dir, dataDir:dir+'/test-db',pipeline:{
        analyze:async job=> { for(const i of [0,1,2]) writeFileSync(job.dir+'/preview-'+i+'.mp4','x');return sample },
        render:async job=>{for(const name of ['caption.txt','video.mp4','poster.png']) writeFileSync(job.dir+'/'+name,'caption text')}
      }})
      const base = await app.listen({port:0,host:'127.0.0.1'})
      browser=await chromium.launch()
      const admin=await browser.newPage({viewport:{width:1024,height:860}})
      const user=await browser.newPage({viewport:{width:390,height:844}})
      const issues = []
      for(const p of [admin,user]) { p.setDefaultTimeout(5000);p.on('pageerror',e=>issues.push(e.message)) }
      await admin.goto(base+'/admin')
      await admin.fill('#password',adminPassword)
      await admin.click('button[type=submit]')
      await admin.click('[data-tab="1"]')
      await admin.click('#new')
      await admin.fill('#edit input[name=phone]',phone)
      await admin.click('#submit')
      await admin.waitForSelector('[data-add]')
      await admin.click('[data-tab="4"]')
      await admin.fill('[name=contact]','管理员内线')
      await admin.fill('[name=blacklist]','example.net')
      await admin.click('#settings button')
      await admin.waitForSelector('#notice')
      await admin.click('[data-tab="4"]')
      await admin.waitForFunction(()=>document.querySelector('[name=contact]').value==='管理员内线')
      console.log('admin login, create phone, store settings OK')
      await user.goto(base)
      await user.fill('#url','example.org')
      assert.equal(await user.isDisabled('#start'),true)
      await user.fill('#phone',phone)
      await user.click('#verify')
      for(const i of [0,1]) {
        await user.click('#start')
        await user.waitForSelector('[data-choice]')
        assert.equal(await user.locator('[data-choice]').count(),3)
        if(i===0) { await user.reload(); await user.waitForSelector('[data-choice]') }
        assert.ok(await user.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth))
        await user.click('[data-choice="'+i+'"]')
        await user.click('#confirm')
        await user.waitForSelector('.copy p:not(:empty)')
        assert.equal(await user.textContent('.copy p'),'caption text')
        assert.equal(await user.locator('[download]').count(),3)
        assert.equal(await user.locator('[data-choice]').count(),0)
        console.log('ready, select, generate, preview & download links OK',await user.textContent('#account'))
        await user.click('.again')
        await user.fill('#url','example.org')
      }
      await user.click('#start')
      assert.equal(await user.textContent('#modal-title'),'体验次数已用完')
      await user.click('[data-close].primary')
      await admin.click('[data-tab="1"]')
      await admin.click('[data-add]')
      await admin.click('#submit')
      await admin.waitForFunction(()=>document.querySelector('tbody tr td:nth-child(4)').textContent==='1')
      await user.click('#start')
      await user.waitForSelector('[data-choice]')
      console.log('quota block, grant and reuse OK')
      await admin.click('[data-tab="2"]')
      await admin.click('[data-detail]')
      await admin.waitForSelector('#modal hr')
      await admin.click('[data-close].primary')
      await admin.click('[data-tab="3"]')
      await admin.waitForSelector('.empty')
      await admin.click('[data-tab="1"]')
      await admin.click('[data-toggle]')
      await admin.click('#submit')
      await admin.waitForSelector('td .failed')
      await user.reload()
      await user.waitForSelector('#entry')
      await admin.click('[data-delete]')
      await admin.click('#submit')
      await admin.waitForSelector('.empty')
      await admin.click('#logout')
      await admin.waitForSelector('.login')
      assert.deepEqual(issues,[])
      console.log('record details, violations, disable, delete, logout OK')
    } finally {await browser?.close(); await app?.close();rmSync(dir,{recursive:true,force:true})}
    NODE`)
    text(await tools.exec_command({cmd:load('uat'),yield_time_ms:1000}))

## 12:36:26 · 操作 · exec

    text(await tools.write_stdin({session_id:25063,chars:'',yield_time_ms:1000}))

## 12:36:40 · 操作 · send_message /root

    已通过纯浏览器测试，使用 Node 24 Fastify + 实际 SQLite 临时库 + 仅分析/渲染函数替身，分别新开后台和手机窗口。验证登录、开通、配置、手机号准入、3 个预览、刷新恢复、选择、成片页及三个下载链接、两次后阻止再解析、管理员加次后原页面可用、任务详情、违规空态、停用/删除/注销均通过，无页面异常。替身不验证模型及媒体播放，测试库已清理。

## 12:36:46 · 操作 · exec

    await eval(load('preview'))('/')

## 12:36:59 · 操作 · exec

    text((await tools.exec_command({cmd:`git status --short; cat src/contract.ts; git log -4 --oneline; cat src/capture.ts | head -90; ls src` })).output)

## 12:37:10 · 操作 · exec

    text((await tools.exec_command({cmd:`cat src/director.ts | head -100`; })).output)

## 12:37:17 · 操作 · exec

    text((await tools.exec_command({cmd:`head -100 src/director.ts`})).output)

## 12:37:25 · 操作 · exec

    text((await tools.exec_command({cmd:`tail -30 src/director.ts` })).output)

## 12:37:44 · 操作 · exec

    text(await tools.exec_command({cmd:`python3 - <<'PY'
    p='web/main.ts'
    s=open(p).read().replace('''          <dt>核心功能</dt><dd>\${a.features.map(esc).join(' · ')}</dd>''','''          <dt>核心功能</dt><dd>\${a.features.map(esc).join(' · ')}</dd>
              <dt>品牌主色</dt><dd><span id="swatch"></span>\${esc(a.color)}</dd>
              <dt>参考页面</dt><dd>\${a.sources.map(esc).join('<br>')}</dd>''')
    s=s.replace('''<small>0\${i+1}　/　\${music[c.music]}</small>''','''<small>0\${i+1}　/　\${music[c.music]}\${i===0?'<b>AI 推荐</b>':''}</small>''')
    s=s.replace('''    main.querySelectorAll<HTMLButtonElement>('[data-choice]')''','''    if (/^#[0-9a-f]{6}$/i.test(a.color)) \$('#swatch').style.backgroundColor = a.color
        main.querySelectorAll<HTMLButtonElement>('[data-choice]')''')
    s=s.replace('''    \$('.again').onclick = () => home()''','''    \$('.again').onclick = () => {
          if (account && account.remaining < 1) notify('使用次数已用完，请联系管理员增加次数。')
          home()
        }''')
    open(p,'w').write(s)
    p='web/main.css'
    s=open(p).read().replace('.report dd {margin:0}', '''.report dd {margin:0}
    #swatch {display:inline-block;width:14px;height:14px;border-radius:50%;border:1px solid #0001;vertical-align:-1px;margin-right:7px}''').replace('.options small {color:var(--purple);font-weight:600}', '''.options small {display:flex;justify-content:space-between;align-items:center;color:var(--purple);font-weight:600;min-height:26px}
    .options small b {background:var(--tint);border-radius:20px;padding:3px 10px;font-size:12px}''')
    open(p,'w').write(s)
    PY
    ./node_modules/.bin/tsc -p tsconfig.web.json && git diff --check -- web && git add web/main.ts web/main.css && git commit -m 'Expose source pages, brand color and model-ranked recommendation before approval' -- web/main.ts web/main.css`}))

## 12:37:52 · 操作 · exec

    text(await tools.exec_command({cmd:load('uat').replace(`if(i===0) { await user.reload();`,`if(i===0) { await user.click('summary');assert.ok((await user.textContent('dd:last-child')).includes('example.com'));await user.reload();`),yield_time_ms:10000}))

## 12:38:09 · 操作 · exec

    text(await tools.write_stdin({session_id:73543,chars:'',yield_time_ms:1000}))

## 12:38:16 · 操作 · send_message /root

    用户端最后补充 05a6ac4：分析详情新增参考页面、品牌色，按 director.ts 排名第一的创意显示 AI 推荐。再次运行通过 tsc 与隔离真实后端浏览器自测，含查看分析详情。最终构建请包含该提交。

## 12:38:24 · 助手

    用户端和管理后台已完成，提交为 `5c5a10a`、`44a3f85`、`05a6ac4`。桌面和手机页面已检查，TypeScript 和浏览器功能测试通过。测试使用实际 Fastify、SQLite 和模拟的分析、渲染结果，覆盖白名单、创意选择、刷新恢复、额度限制、管理员增额和配置。真实模型输出、视频播放和线上部署由主会话继续验收。
