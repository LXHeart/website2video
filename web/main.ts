import { $, api, ApiError, esc, file, main, message, modal, notify, showDialog, type Task } from './common'
import './main.css'

type Account = {phone:string; remaining:number; total:number; used:number; contact:string; active:Task|null}
const music = {chill:'舒缓 · 25 秒',upbeat:'轻快 · 24 秒',driving:'动感 · 24 秒'}
const icon = (path: string) => `<svg width="20" height="20" fill="none" aria-hidden="true" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">${path}</svg>`
const arrow = icon('<path d="M4 12h16m-7-7 7 7-7 7"/>')
const download = icon('<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>')
const linkIcon = icon('<path d="m10 14 4-4m-5 0 4-4a5 5 0 0 1 7 7l-3 3m-2-2-4 4a5 5 0 0 1-7-7l3-3"/>')
const phoneIcon = icon('<rect x="5.5" y="2.5" width="13" height="19" rx="2.5"/><path d="M11 18h2"/>')
const accountButton = $('#account')
const recentButton = $('#recent')
const helpButton = $('#help')
let account: Account | undefined
let timer = 0

helpButton.insertAdjacentHTML('afterbegin',icon('<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 2.8v.1"/>'))
helpButton.onclick = () => showDialog('使用说明', `
  <p><b>1. 验证手机号</b><br>输入已开通使用权限的手机号。只核对白名单，无需短信验证码。</p>
  <p><b>2. 解析网站</b><br>请提交有权使用的公开产品网站。默认仅支持通过审核的大陆站点，管理员可单独授权网站。请勿提交登录信息。</p>
  <p><b>3. 确认创意</b><br>可反复观看三个动态预览。确认其中一个后无法改选，生成成功扣除一次。若生成失败，预占次数会退回。</p>
  <p><b>4. 下载作品</b><br>可以下载视频、封面和宣传文案。请在开始下一次制作前保存好文件。</p>
  ${contact()}`)
function contact() {
  return account?.contact ? `<p>联系管理员　${esc(account.contact)}</p>` : ''
}
function updateHeader() {
  accountButton.hidden = !account
  accountButton.textContent = account ? account.phone + ' · 余 ' + account.remaining + ' 次' : ''
  recentButton.hidden = account?.active?.status !== 'done' || !main.classList.contains('home')
}
accountButton.onclick = () => {
  if (!account) return
  showDialog('使用额度', `<p>${esc(account.phone)}　剩余 ${account.remaining} 次</p>
    <p>已使用 ${account.used} 次，共 ${account.total} 次。制作中的任务会预占一次额度。</p>${contact()}`,
    '<button class="outline" data-close>返回</button><button class="primary" id="logout">切换手机号</button>')
  $('#logout').onclick = async () => {
    try { await api('logout',{}); location.replace('/') }
    catch (err) { $('#modal .error').textContent = message(err) }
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
  screen('home',`
    <div class="ribbons" aria-hidden="true"></div>
    <section class="intro">
      <h1>让你的网站，<span>动起来<svg aria-hidden="true" viewBox="0 0 36 36"><path d="M18 0Q20 16 36 18Q20 20 18 36Q16 20 0 18Q16 16 18 0" fill="currentColor"/></svg></span></h1>
      <p>输入网址，AI 为你的产品制作专属宣传片</p>
    </section>
    <form id="entry">
      <label for="url">网站地址</label>
      <div class="field">${linkIcon}<input id="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false"
        placeholder="https://example.com" value="${esc(url)}" maxlength="2000" required></div>
      <label for="phone">手机号</label>
      <div class="field">${phoneIcon}
        <input id="phone" type="tel" inputmode="numeric" pattern="1[3-9][0-9]{9}" maxlength="11"
          placeholder="请输入已开通的手机号" autocomplete="tel-national" required>
        <button type="button" id="verify">验证</button>
      </div>
      <p id="error" class="error" role="alert"></p>
      <button type="submit" class="primary" id="start" disabled>开始解析 ${arrow}</button>
      <p class="hint" aria-live="polite"></p>
    </form>
    <div class="specs">
      <span>${icon('<rect x="2" y="4" width="20" height="15" rx="2"/><path d="m10 8 5 3.5-5 3.5z"/>')}1080P 高清</span>
      <span>${icon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}20–30 秒</span>
      <span>${icon('<path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/>')}智能配乐</span>
    </div>`)

  const phone = $<HTMLInputElement>('#phone')
  const website = $<HTMLInputElement>('#url')
  const verify = $<HTMLButtonElement>('#verify')
  const start = $<HTMLButtonElement>('#start')
  const error = $('#error')
  function refresh() {
    $('.hint').textContent = account ? `剩余 ${account.remaining} 次 · 每次解析可选一个创意生成视频` : '支持中国大陆产品网站及授权网站 · 需使用白名单手机号'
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
  $('#entry').onsubmit = async event => {
    event.preventDefault()
    if (!account || start.disabled) return
    if (account.remaining < 1) {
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
      showDialog('体验次数已用完', `<p>当前手机号的使用次数已用完，请联系管理员增加次数。</p>${contact()}`)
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
    screen('workflow',`
      <h1>选一个喜欢的创意</h1>
      <p>预览可以反复播放。选定后将锁定创意，每次解析只能生成一条视频。</p>
      <details class="report">
        <summary><strong>${esc(a.brand)}</strong><span>${esc(a.product)}</span><span class="fold">分析详情</span></summary>
        <dl>
          <dt>目标用户</dt><dd>${esc(a.audience)}</dd>
          <dt>产品价值</dt><dd>${esc(a.value)}</dd>
          <dt>核心功能</dt><dd>${a.features.map(esc).join(' · ')}</dd>
          <dt>品牌主色</dt><dd><span id="swatch"></span>${esc(a.color)}</dd>
          <dt>参考页面</dt><dd>${a.sources.map(esc).join('<br>')}</dd>
        </dl>
      </details>
      <div class="options">${a.creatives.map((c,i) => `
        <article>
          <video aria-label="${esc(c.title)} 预览" controls muted loop autoplay playsinline preload="auto" src="${file(task,'preview-'+i+'.mp4')}"></video>
          <aside>
            <small>0${i+1}　/　${music[c.music]}${i===0?'<b>AI 推荐</b>':''}</small>
            <h2>${esc(c.title)}</h2><p>${esc(c.idea)}</p>
            <button class="primary" data-choice="${i}">选择此创意 ${arrow}</button>
          </aside>
        </article>`).join('')}</div>`)
    if (/^#[0-9a-f]{6}$/i.test(a.color)) $('#swatch').style.backgroundColor = a.color
    main.querySelectorAll<HTMLButtonElement>('[data-choice]').forEach((button,i) => {
      button.onclick = () => {
        showDialog('确认生成视频？',`<p>已选择 <b>${esc(a.creatives[i]!.title)}</b>。</p>
          <p>确认后不能改选其他创意。生成成功将消耗一次额度。</p>`,
          '<button data-close class="outline">再看看</button><button class="primary" id="confirm">确认生成</button>')
        const confirm = $<HTMLButtonElement>('#confirm')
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
    screen('workflow result',`
      <h1>你的宣传片已制作完成</h1>
      <p>${esc(task.analysis?.brand)} · 1080P 高清 · MP4</p>
      <video controls playsinline poster="${file(task,'poster.png')}" src="${file(task,'video.mp4')}"></video>
      <div class="downloads">
        ${[['video.mp4','下载视频'],['poster.png','下载封面'],['caption.txt','下载文案']].map(([name,title],i) =>
          `<a class="${i===0?'primary':'outline'}" download="${name}" href="${file(task,name!)}?download=1">${download}${title}</a>`).join('')}
      </div>
      <section class="copy"><h2>宣传文案</h2><button id="copy" disabled>复制</button><p></p></section>
      <button class="again">制作新视频 ${arrow}</button>`)
    const caption = $('.copy p')
    const copy = $<HTMLButtonElement>('#copy')
    fetch(file(task,'caption.txt')).then(async res => {
      if (!res.ok) throw Error()
      caption.textContent = await res.text()
      copy.disabled = false
    }).catch(() => caption.textContent = '暂无法显示文案，请直接下载文件。')
    copy.onclick = async () => {
      try { await navigator.clipboard.writeText(caption.textContent!); notify('文案已复制') }
      catch { notify('无法访问剪贴板，请选中文字手动复制。') }
    }
    $('.again').onclick = () => {
      if (account && account.remaining < 1) notify('使用次数已用完，请联系管理员增加次数。')
      home()
    }
  } else if (task.status === 'failed' || task.status === 'rejected') {
    screen('waiting',`
      <h1>${task.status==='rejected'?'网站未通过审核':'本次制作未完成'}</h1>
      <p>${esc(task.error || task.progress)}</p>
      <p>本次未扣除使用次数。</p>
      <button class="primary" id="return">返回首页</button>`)
    $('#return').onclick = () => home(task.status==='failed'?task.url:'')
  } else {
    const rendering = task.status === 'rendering'
    const selected = task.choice !== null ? task.analysis?.creatives[task.choice]?.title : ''
    screen('waiting',`
      <div class="loader" aria-hidden="true"><img src="/mark.svg" alt=""></div>
      <h1>${rendering?'正在制作你的宣传片':'正在了解你的网站'}</h1>
      <p class="url">${esc(selected || task.url)}</p>
      <p class="progress" aria-live="polite"></p>
      <p>已预占一次额度。刷新页面可恢复进度。</p>`)
    const progress = $('.progress')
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
