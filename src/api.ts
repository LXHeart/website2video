import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { isIP } from 'node:net'
import { join, resolve } from 'node:path'
import { domainToASCII } from 'node:url'
import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify'
import serveStatic from '@fastify/static'
import { z } from 'zod'
import { store, taskSql, userSql, type User, type Task, type Config } from './db.js'
import { chatEndpoint, testModel } from './model.js'
import { siteURL } from './network.js'
import { UserError } from './contract.js'
import { worker, type Pipeline } from './api-queue.js'

const phone = z.string().trim().regex(/^1[3-9]\d{9}$/, '请填写有效的 11 位手机号码')
const quota = z.number().int().min(1).max(10000)
const modelFields = z.object({
  endpoint: z.string().trim().max(1000), model: z.string().trim().max(200), apiKey: z.string().trim().max(4096),
}).partial().strict()
const settingsPatch = modelFields.extend({
  defaultQuota: quota, contact: z.string().trim().max(200),
  whitelist: z.array(z.string().trim().min(1).max(2000)).max(1000),
  blacklist: z.array(z.string().trim().max(253)).max(1000),
}).partial().strict()
const ok = { ok: true }
const mask = (value: string) => value.slice(0, 3) + '****' + value.slice(-4)
const digest = (value: string) => createHash('sha256').update(value).digest()
function expose({ phone, analysis, userId: _, ...task }: Task) {
  return { ...task, phone: mask(phone), analysis: analysis ? JSON.parse(analysis) : null }
}
class HttpError extends Error {
  constructor(public status: number, message: string) { super(message) }
}
function website(raw: string) {
  const url = URL.parse(raw.includes('://') ? raw : 'https://' + raw)
  if (!url || !['https:', 'http:'].includes(url.protocol) || url.username || url.password)
    throw new HttpError(400, '请输入完整的公开网站地址')
  url.search = ''
  url.hash = ''
  return url.href
}
function checkEndpoint(value: string) {
  const url = URL.parse(value)
  if (!url || url.username || url.password || url.search || url.hash)
    throw new HttpError(400, '请填写不含凭证和查询参数的模型接口地址')
  if (process.env.ALLOW_LOCAL_MODEL === '1' && ['127.0.0.1', 'localhost'].includes(url.hostname)) {
    if (url.protocol === 'http:' || url.protocol === 'https:') return
  }
  if (url.protocol !== 'https:' || isIP(url.hostname) || !url.hostname.includes('.'))
    throw new HttpError(400, '请使用公网 HTTPS 模型接口')
}
function normalizeHost(value: string) {
  const name = domainToASCII(value.replace(/\.$/, '')).toLowerCase()
  if (!name.includes('.') || !/^[a-z0-9.-]+$/.test(name) || /[\s/?#:@\\]/.test(value))
    throw new HttpError(400, '黑名单请使用域名，例如 example.com')
  return name
}

function normalizeSite(value:string) {
  const url=URL.parse(value.includes('://') ? value : 'https://'+value)
  if(url && !value.includes('*') && !/[\s\\]/.test(value) &&
      url.hostname.split('.').every(part=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))) {
    try {
      siteURL(url.href,[],[url.hostname])
      return url.hostname
    } catch {}
  }
  throw new HttpError(400,'网站白名单请填写有效的公网域名或网站地址，不允许通配符、IP 或非标准端口')
}

function modelConfig(prev:Config,patch:z.infer<typeof modelFields>) {
  const endpoint=patch.endpoint??prev.endpoint
  if(endpoint) checkEndpoint(endpoint)
  const resolved=endpoint?chatEndpoint(endpoint):''
  if(!patch.apiKey && prev.apiKey && resolved!==(prev.endpoint?chatEndpoint(prev.endpoint):''))
    throw new HttpError(400,'切换接口请重新填写密钥')
  return {endpoint:resolved,model:patch.model??prev.model,apiKey:patch.apiKey||prev.apiKey}
}

interface Options {
  pipeline: Pipeline; adminPassword: string; dataDir?: string; webDir?: string; seedPhone?: string
}

export function createApp(options: Options) {
  if (!options.adminPassword || options.adminPassword.length < 12) throw new Error('ADMIN_PASSWORD 至少需要 12 个字符')
  const root = resolve(options.dataDir || 'data')
  const db = store(root)
  if (options.seedPhone && !db.one('SELECT 1 FROM users WHERE phone=?', phone.parse(options.seedPhone)))
    db.add(options.seedPhone.trim(), db.settings().defaultQuota)

  const app = Fastify({ trustProxy: process.env.TRUST_PROXY === '1' ? 'loopback' : false, bodyLimit: 64 * 1024 })
  const queue = worker(db, root, options.pipeline)
  const sessions = new Map<string, { user: number | 'admin'; expires: number }>()
  const rates = new Map<string, { count: number; expires: number }>()
  const gc = setInterval(() => {
    const now = Date.now()
    for (const [key, item] of rates) if (item.expires <= now) rates.delete(key)
    for (const [key, item] of sessions) if (item.expires <= now) sessions.delete(key)
  }, 60_000).unref()
  app.addHook('onReady', async () => queue.kick())
  app.addHook('onClose', async () => {
    clearInterval(gc)
    await queue.close()
    db.close()
  })

  function limit(key: string, max: number) {
    let rate = rates.get(key)
    if (!rate || rate.expires <= Date.now()) {
      rate = { count: 0, expires: Date.now() + 60_000 }
      rates.set(key, rate)
    }
    if (++rate.count > max) throw new HttpError(429, '操作频繁，请一分钟后重试')
  }
  function token(req: FastifyRequest, admin = false) {
    const prefix = admin ? 'w2v_admin=' : 'w2v_user='
    return req.headers.cookie?.split(/;\s*/).find(x => x.startsWith(prefix))?.slice(prefix.length) || ''
  }
  function login(req: FastifyRequest, reply: FastifyReply, admin: boolean, user?: number | 'admin') {
    sessions.delete(token(req, admin))
    const id = user ? randomBytes(32).toString('hex') : ''
    const seconds = user ? (admin ? 3600 * 8 : 3600 * 24) : 0
    if (user) sessions.set(id, { user, expires: Date.now() + seconds * 1000 })
    const secure = req.protocol === 'https' || process.env.COOKIE_SECURE === '1'
    reply.header('Set-Cookie', `w2v_${admin ? 'admin' : 'user'}=${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${secure ? '; Secure' : ''}`)
  }
  function session(req: FastifyRequest, admin = false) {
    const s = sessions.get(token(req, admin))
    if (s && s.expires > Date.now()) return s.user
  }
  function getUser(req: FastifyRequest) {
    const id = session(req)
    const user = id && db.one<User>(userSql + ' AND u.id=? AND disabled=0', id)
    if (!user) throw new HttpError(401, '请先验证手机号')
    return user
  }
  function requireAdmin(req: FastifyRequest) {
    if (session(req, true) !== 'admin') throw new HttpError(401, '请先登录管理后台')
  }
  function lookup(id: string, owner?: number) {
    const task = db.one<Task>(taskSql + ' WHERE t.id=?', id)
    if (!task || (owner !== undefined && owner !== task.userId)) throw new HttpError(404, '任务不存在')
    return task
  }
  function me(user: User) {
    const { remaining, total, used } = user
    const latest = db.one<Task>(taskSql + ' WHERE userId=? ORDER BY t.rowid DESC LIMIT 1', user.id)
    return { phone: mask(user.phone), remaining, total, used, contact: db.settings().contact,
      active: latest ? expose(latest) : null }
  }
  function contact() {
    const value = db.settings().contact
    return value ? '（' + value + '）' : ''
  }

  app.setErrorHandler((error, _req, reply) => {
    if (error instanceof HttpError) return reply.code(error.status).send({ error: error.message })
    if (error instanceof z.ZodError) return reply.code(400).send({ error: '请检查输入内容' })
    const status = (error as { statusCode?: number }).statusCode
    if (status && status < 500) return reply.code(status).send({ error: '请求无效' })
    return reply.code(500).send({ error: '服务暂时不可用，请稍后重试' })
  })
  app.addHook('onRequest', async (req, reply) => {
    reply.header('X-Content-Type-Options', 'nosniff')
      .header('Referrer-Policy', 'no-referrer')
      .header('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    if (req.url.startsWith('/api/')) reply.header('Cache-Control', 'private, no-store')
    if (!['GET', 'HEAD'].includes(req.method)) {
      const origin = req.headers.origin
      if ((origin && URL.parse(origin)?.host !== req.host) || req.headers['sec-fetch-site'] === 'cross-site')
        throw new HttpError(403, '不支持跨站请求')
    }
  })

  app.post('/api/verify', async (req, reply) => {
    limit('verify-' + req.ip, 12)
    const body = z.object({ phone }).parse(req.body)
    const user = db.one<User>(userSql + ' AND phone=? AND disabled=0', body.phone)
    if (!user) throw new HttpError(403, '手机号未开通或已停用，请联系管理员' + contact())
    db.run('UPDATE users SET lastAt=? WHERE id=?', new Date().toISOString(), user.id)
    login(req, reply, false, user.id)
    return me(user)
  })
  app.get('/api/me', async req => me(getUser(req)))
  app.post('/api/logout', async (req, reply) => { login(req, reply, false); return ok })

  app.post('/api/tasks', async req => {
    const url = website(z.object({ url: z.string().trim().min(1).max(2000) }).parse(req.body).url)
    const id = randomUUID()
    db.tx(() => {
      const user = getUser(req)
      limit('submit-' + user.id, 10)
      if (user.remaining < user.total - user.used) throw new HttpError(409, '请先完成当前任务')
      if (user.remaining <= 0) throw new HttpError(429, '体验次数已用完，请联系管理员增加次数' + contact())
      db.run("INSERT INTO tasks(id,userId,url,status,createdAt,progress) VALUES (?,?,?,'analyzing',?,'正在等待解析')",
        id, user.id, url, new Date().toISOString())
      db.run("INSERT INTO quota_logs(userId,taskId,action,amount) VALUES (?,?,'reserve',1)", user.id, id)
    })
    queue.kick()
    return expose(lookup(id))
  })
  app.get<{ Params: { id: string } }>('/api/tasks/:id', async req => {
    const owner = session(req, true) === 'admin' ? undefined : getUser(req).id
    return expose(lookup(req.params.id, owner))
  })
  app.post<{ Params: { id: string } }>('/api/tasks/:id/select', async req => {
    const user = getUser(req)
    const { index } = z.object({ index: z.number().int().min(0).max(2) }).parse(req.body)
    const result = db.run(`UPDATE tasks SET choice=?,status='rendering',progress='已锁定创意，等待制作'
      WHERE id=? AND userId=? AND status='ready' AND choice IS NULL`, index, req.params.id, user.id)
    if (!result.changes) throw new HttpError(409, '此任务无法再次选择创意')
    queue.kick()
    return expose(lookup(req.params.id))
  })
  app.get<{ Params: { id: string; name: string }; Querystring: { download?: string } }>(
    '/api/tasks/:id/files/:name', async (req, reply) => {
      const owner = session(req, true) === 'admin' ? undefined : getUser(req).id
      const task = lookup(req.params.id, owner)
      const { name } = req.params
      const preview = /^preview-[012]\.mp4$/.test(name) && ['ready', 'rendering', 'done'].includes(task.status)
      const output = ['video.mp4', 'poster.png', 'caption.txt'].includes(name) && task.status === 'done'
      if (!output && !preview) throw new HttpError(404, '文件不存在')
      if (req.query.download === '1') reply.header('Content-Disposition', 'attachment; filename="' + name + '"')
      return reply.sendFile(name, join(root, task.id), { cacheControl: false })
    })

  app.post('/api/admin/login', async (req, reply) => {
    limit('admin-' + req.ip, 8)
    const { password } = z.object({ password: z.string().max(512) }).parse(req.body)
    if (!timingSafeEqual(digest(password), digest(options.adminPassword))) throw new HttpError(401, '管理员密码错误')
    login(req, reply, true, 'admin')
    return ok
  })
  app.post('/api/admin/logout', async (req, reply) => { login(req, reply, true); return ok })
  app.get<{ Querystring: { q?: string } }>('/api/admin', async req => {
    requireAdmin(req)
    const query = z.string().regex(/^\d{0,11}$/).parse(req.query.q || '')
    const stats = db.one(`SELECT (SELECT count(*) FROM users WHERE deleted=0) users, count(*) tasks,
      count(*) FILTER(WHERE status='done') done, count(*) FILTER(WHERE status='failed') failed,
      count(*) FILTER(WHERE status='rejected') rejected,
      count(*) FILTER(WHERE status IN ('analyzing','rendering')) running FROM tasks`)
    const users = db.all<User>(userSql + ' AND instr(phone, ?) ORDER BY id DESC LIMIT 500', query)
      .map(u => ({ ...u, phone: mask(u.phone), disabled: Boolean(u.disabled) }))
    const tasks = db.all<Task>(taskSql + ' ORDER BY t.rowid DESC LIMIT 100').map(expose)
    const violations = db.all<{ phone: string }>(`SELECT v.id,u.phone,t.url,v.reason,t.createdAt FROM violations v
      JOIN tasks t ON t.id=v.taskId JOIN users u ON u.id=t.userId ORDER BY v.id DESC LIMIT 100`)
      .map(v => ({ ...v, phone: mask(v.phone) }))
    const { apiKey, ...rest } = db.settings()
    return { users, tasks, stats, violations, settings: { ...rest, keySet: !!apiKey } }
  })
  app.post('/api/admin/users', async req => {
    requireAdmin(req)
    const body = z.object({ phone, total: quota.optional() }).parse(req.body)
    if (db.one(userSql + ' AND phone=?', body.phone)) throw new HttpError(409, '手机号已存在')
    db.add(body.phone, body.total ?? db.settings().defaultQuota)
    return ok
  })
  app.patch<{ Params: { id: string } }>('/api/admin/users/:id', async req => {
    requireAdmin(req)
    const { id } = req.params
    const { add, disabled } = z.object({ add: quota.optional(), disabled: z.boolean().optional() }).strict().parse(req.body)
    db.tx(() => {
      const u = db.one<User>(userSql + ' AND id=?', id)
      if (!u) throw new HttpError(404, '手机号不存在')
      db.run('UPDATE users SET disabled=?, total=total+? WHERE id=?', Number(disabled ?? u.disabled), add ?? 0, u.id)
      if (add) db.run("INSERT INTO quota_logs(userId,action,amount) VALUES (?,'grant',?)", u.id, add)
      if (disabled) for (const [key,s] of sessions) if (s.user === u.id) sessions.delete(key)
    })
    return ok
  })
  app.delete<{ Params: { id: string } }>('/api/admin/users/:id', async req => {
    requireAdmin(req)
    const result = db.run('UPDATE users SET deleted=1, disabled=1 WHERE id=? AND deleted=0', req.params.id)
    if (!result.changes) throw new HttpError(404, '手机号不存在')
    return ok
  })
  app.post('/api/admin/test-model', async req => {
    requireAdmin(req)
    limit('model-test', 6)
    const config=modelConfig(db.settings(),modelFields.parse(req.body))
    try {
      await testModel({apiUrl:config.endpoint,model:config.model,apiKey:config.apiKey})
    } catch (err) {
      if (err instanceof UserError) throw new HttpError(400,err.message)
      throw err
    }
    return ok
  })
  app.patch('/api/admin/settings', async req => {
    requireAdmin(req)
    const patch = settingsPatch.parse(req.body)
    const prev = db.settings()
    const model=modelConfig(prev,patch)
    if (patch.whitelist) patch.whitelist = [...new Set(patch.whitelist.map(normalizeSite))]
    if (patch.blacklist) patch.blacklist = [...new Set(patch.blacklist.map(normalizeHost))]
    db.save({ ...prev, ...patch, ...model })
    return ok
  })

  app.register(serveStatic, { root: resolve(options.webDir || 'dist/web') })
  app.get('/admin', (_, reply) => reply.sendFile('admin.html'))
  return app
}
