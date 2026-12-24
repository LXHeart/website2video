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
  settings:{endpoint:string; model:string; contact:string; defaultQuota:number; blacklist:string[]; whitelist:string[]; keySet:boolean}
}
const menu = ['数据概览','手机号管理','生成记录','违规记录','系统配置']
const logo = '<a class="logo" href="/"><img src="/mark.svg" alt="">映页<span>管理后台</span></a>'
let tab = 0
let query = ''
let data: Dashboard
let request = 0

function login() {
  modal.close()
  main.innerHTML = `<form class="login box">${logo}<h1>管理员登录</h1>
    <label>管理密码<input id="password" type="password" autocomplete="current-password" required></label>
    <p class="error" role="alert"></p><button type="submit" class="primary">登录</button></form>`
  $('.login').onsubmit = async event => {
    event.preventDefault()
    const submit = $<HTMLButtonElement>('.login button')
    submit.disabled = true
    try {
      await api('admin/login',{password:$<HTMLInputElement>('#password').value})
      await load()
    } catch (err) {
      $('.login .error').textContent = message(err)
    } finally { submit.disabled = false }
  }
}
function onError(err: unknown) {
  if (err instanceof ApiError && err.status === 401) { login(); notify('请重新登录管理后台。'); return }
  if (modal.open) $('#modal .error').textContent = message(err)
  else notify(message(err))
}
async function load() {
  const id = ++request
  try {
    const latest = await api<Dashboard>('admin' + (query && tab === 1 ? '?q='+encodeURIComponent(query) : ''))
    if (id !== request) return
    data = latest
    if (!main.querySelector('#workspace')) {
      main.innerHTML = `<aside>${logo}
          <nav>${menu.map((name,i)=>`<button data-tab="${i}">${name}</button>`).join('')}</nav>
          <footer><a href="/">返回网站</a><button id="logout">退出登录</button></footer>
        </aside>
        <section id="workspace">
          <header><h1></h1><button class="outline" id="refresh">刷新数据</button></header>
          <div id="content"></div>
        </section>`
      main.querySelectorAll('nav button').forEach((button,i) => button.addEventListener('click', () => {tab=i; void load()}))
      $('#logout').onclick = async () => {
        try { await api('admin/logout',{}); location.reload() } catch (err) { onError(err) }
      }
      $('#refresh').onclick = () => void load()
    }
    main.querySelectorAll('nav button').forEach((button,i) => button.setAttribute('aria-current', String(i===tab)))
    $('header h1').textContent = menu[tab]!
    $('#refresh').hidden = tab===4
    $('#content').innerHTML = [overview, users, () => tasks(data.tasks), violations, settings][tab]!()
    bindActions()
  } catch (err) {
    if (id !== request) return
    if (err instanceof ApiError && err.status === 401) login()
    else if (!main.hasChildNodes()) {
      main.innerHTML = '<div class="login box"><p>加载失败，请检查服务连接。</p><button class="outline">重新加载</button></div>'
      $('.login button').onclick = () => location.reload()
    } else onError(err)
  } finally { main.removeAttribute('aria-busy') }
}

function table(cols:string[], rows:string[][]) {
  return `<div class="table-wrap"><table><thead><tr>${cols.map(col=>`<th>${col}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(row=>`<tr>${row.map(item=>`<td>${item}</td>`).join('')}</tr>`).join('')}</tbody></table>
    ${rows.length?'':'<p class="empty">暂无记录</p>'}</div>`
}
function overview() {
  const s = data.stats
  return `<div class="metrics">${[
    ['白名单手机号',s.users],['解析任务',s.tasks],['生成成功',s.done],
    ['生成失败',s.failed],['违规拦截',s.rejected],['处理中',s.running]
  ].map(([name,value])=>`<div class="box"><span>${name}</span><strong>${value}</strong></div>`).join('')}</div>
  ${!data.settings.keySet || !data.settings.endpoint || !data.settings.model ? '<p class="warn">请先在系统配置中填写模型接口、模型名称及密钥。</p>':''}
  <h2>最近任务</h2>${tasks(data.tasks.slice(0,5))}`
}
function tasks(list: Task[]) {
  return `<section class="box">${table(['手机号','网站','提交时间','状态','创意','操作'],list.map((t,i)=>[
    esc(t.phone),`<div class="url">${esc(t.url)}</div>`,fullDate(t.createdAt),
    `<span class="tag ${t.status}">${labels[t.status]}</span>`,t.choice===null?'—':esc(t.analysis?.creatives[t.choice]?.title),
    `<button data-detail="${i}">查看详情</button>`
  ]))}</section>`
}
function users() {
  return `<section class="box"><div class="bar">
    <form id="search"><input type="search" name="query" inputmode="numeric" pattern="[0-9]{0,11}" maxlength="11"
      placeholder="搜索手机号或尾号" aria-label="搜索手机号" value="${esc(query)}"><button class="outline">搜索</button></form>
    <button class="primary" id="new">添加手机号</button></div>
    ${table(['手机号','总次数','已使用','剩余','状态','上次验证','操作'],data.users.map((u,i)=>[
      esc(u.phone),String(u.total),String(u.used),String(u.remaining),
      u.disabled?'<span class="tag failed">已禁用</span>':'<span class="tag done">正常</span>', fullDate(u.lastAt),
      `<div class="ops"><button data-add="${i}">增加次数</button><button data-toggle="${i}">${u.disabled?'启用':'禁用'}</button>
      <button class="danger" data-delete="${i}">删除</button></div>`
    ]))}</section><small>剩余次数已扣除进行中任务的预占额度。</small>`
}
function violations() {
  return `<section class="box">${table(['手机号','提交网址','拦截原因','提交时间'], data.violations.map(v=>[
    esc(v.phone),`<div class="url">${esc(v.url)}</div>`,esc(v.reason),fullDate(v.createdAt)
  ]))}</section>`
}
function settings() {
  const s = data.settings
  return `<form id="settings">
    <section class="box"><h2>模型配置</h2>
      <label>接口地址<input type="url" name="endpoint" value="${esc(s.endpoint)}" maxlength="1000" placeholder="https://…/v1/chat/completions"></label>
      <small>支持服务根地址、以 /v1 结尾的基础地址或完整的 Chat Completions 地址。</small>
      <label>模型名称<input name="model" maxlength="200" value="${esc(s.model)}" placeholder="支持视觉理解及代码生成的模型"></label>
      <label>API 密钥<input type="password" autocomplete="new-password" name="apiKey" maxlength="4096" placeholder="${s.keySet?'已配置，留空不更新':'请输入模型 API 密钥'}"></label>
      <small>更换接口时请重新输入密钥。测试会调用一次模型识别两张色卡，不保存改动。</small>
      <div class="probe"><button type="button" id="probe" class="outline">测试模型连接</button>
        <span id="probe-result" role="status"></span></div>
    </section>
    <section class="box"><h2>使用与安全</h2>
      <label>新增手机号的默认次数<input type="number" required name="defaultQuota" min="1" max="10000" value="${s.defaultQuota}"></label>
      <label>管理员联系方式<input name="contact" maxlength="200" value="${esc(s.contact)}" placeholder="对外公开的联系信息"></label>
      <label>网站白名单<textarea rows="4" name="whitelist" placeholder="每行一个域名或网址，如 www.example.com">${esc(s.whitelist.join('\n'))}</textarea></label>
      <small>只匹配填写的主机名，整站生效。跳过地域、备案、内容分类和黑名单限制。跳转后的其他域名请另加一行。内网防护和手机号额度仍生效。</small>
      <label>域名黑名单<textarea rows="5" name="blacklist" placeholder="每行一个域名，如 example.com">${esc(s.blacklist.join('\n'))}</textarea></label>
      <small>白名单之外仅支持通过审核的中国大陆公开网站。</small>
    </section><button type="submit" class="primary">保存配置</button>
  </form>`
}
function detail(task: Task) {
  const a = task.analysis
  showDialog('任务详情', `
    <p><b>${esc(task.phone)}</b> · ${fullDate(task.createdAt)}</p>
    <p>${esc(task.url)}</p>
    <p>${labels[task.status]} · ${esc(task.error || task.progress)}</p>
    ${task.status==='done'?`<video controls poster="${file(task,'poster.png')}" src="${file(task,'video.mp4')}"></video>
      <a class="text" href="${file(task,'caption.txt')}?download=1" download>下载文案</a>`:''}
    ${a?`<hr><h3>${esc(a.brand)}</h3>
      <p>${esc(a.product)}</p>
      <p><b>目标用户</b>　${esc(a.audience)}</p>
      <p><b>核心价值</b>　${esc(a.value)}</p>
      <p><b>产品特点</b>　${a.features.map(esc).join(' · ')}</p>
      ${a.evidence?.map(f=>`<p><b>${esc(f.feature)}</b><br>${esc(f.quote)}<br><small>${esc(a.sources[f.page])}</small></p>`).join('')||''}
      ${a.filing?`<p><b>页面备案标记</b>　${esc(a.filing)}</p>`:''}
      ${a.direction?`<p><b>创意依据</b>　${esc(a.direction)}</p>`:''}
      ${a.whitelisted?'<p><b>网站准入</b>　管理员白名单</p>':''}
      <p><b>品牌色</b>　${esc(a.color)}</p>
      <p><b>资料来源</b><br>${a.sources.map(esc).join('<br>')}</p>
      <hr><h3>创意方案</h3>${a.creatives.map((c,i) => `<p><b>${task.choice===i?'✓ 已选　':''}${esc(c.title)}</b><br>${esc(c.idea)}</p>`).join('')}`:''}`)
}

function edit(title:string, content:string, action:(fields:FormData)=>Promise<unknown>) {
  showDialog(title, `<form id="edit">${content}</form>`,`
    <button data-close class="outline">取消</button><button form="edit" class="primary" id="submit">确认</button>`)
  const form = $<HTMLFormElement>('#edit')
  const button = $<HTMLButtonElement>('#submit')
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
    const search = $<HTMLFormElement>('#search')
    search.onsubmit = event => {
      event.preventDefault()
      query = String(new FormData(search).get('query') || '')
      void load()
    }
    $('#new').onclick = () => edit('添加手机号',`
      <label>手机号<input type="tel" name="phone" pattern="1[3-9][0-9]{9}" inputmode="numeric" maxlength="11" required placeholder="11 位手机号"></label>
      <label>可用次数<input name="total" type="number" value="${data.settings.defaultQuota}" min="1" max="10000" required></label>`,
      fields => api('admin/users',{phone:fields.get('phone'),total:Number(fields.get('total'))}))
    data.users.forEach((u,i) => {
      const path = 'admin/users/' + u.id
      $(`[data-add="${i}"]`).onclick = () => edit('增加使用次数',`
        <p>${esc(u.phone)}　当前剩余 ${u.remaining} 次</p>
        <label>增加次数<input type="number" name="add" min="1" max="10000" value="1" required></label>`,
        fields => api(path,{add:Number(fields.get('add'))},'PATCH'))
      $(`[data-toggle="${i}"]`).onclick = () => edit((u.disabled?'启用':'禁用')+'手机号',
        `<p>确认${u.disabled?'启用':'禁用'} ${esc(u.phone)}？</p>`,() => api(path,{disabled:!u.disabled},'PATCH'))
      $(`[data-delete="${i}"]`).onclick = () => edit('删除手机号',
        `<p>确认从白名单移除 ${esc(u.phone)}？该号码将无法再访问之前的作品。</p>`, () => api(path,undefined,'DELETE'))
    })
  }
  if (tab===4) {
    const form = $<HTMLFormElement>('#settings')
    const button = $<HTMLButtonElement>('#settings button[type=submit]')
    const probe = $<HTMLButtonElement>('#probe')
    const status = $('#probe-result')
    form.oninput = () => { status.textContent='' }
    probe.onclick = async () => {
      if (!form.reportValidity()) return
      const f = new FormData(form)
      probe.disabled = button.disabled = true
      status.textContent = '正在测试多图识别…'
      try {
        await api('admin/test-model',{endpoint:f.get('endpoint'),model:f.get('model'),apiKey:f.get('apiKey')})
        status.textContent = '已连接，两张图片均识别正确'
      } catch (err) { status.textContent=message(err) }
      finally { probe.disabled = button.disabled = false }
    }
    form.onsubmit = async event => {
      event.preventDefault()
      if (button.disabled) return
      button.disabled = probe.disabled = true
      const fields = new FormData(form)
      try {
        await api('admin/settings', {
          ...Object.fromEntries(fields),defaultQuota:Number(fields.get('defaultQuota')),
          whitelist:String(fields.get('whitelist')).split(/\s+/).filter(Boolean),
          blacklist:String(fields.get('blacklist')).split(/\s+/).filter(Boolean)
        },'PATCH')
        form.reset()
        await load()
        notify('配置已保存')
      } catch (err) { onError(err) }
      finally { probe.disabled = button.disabled = false }
    }
  }
}
void load()
