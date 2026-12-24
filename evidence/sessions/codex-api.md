# Codex · 后端协作

2026-12-24 · UTC+8。原始发言保留当时的判断。隐私及操作记录处理方式见索引。

## 12:28:25 · 操作 · send_message /root

    API JSON，Cookie HttpOnly 同域，错误 {error:string}。POST /api/verify {phone}、GET /api/me 均返回 {phone(脱敏),remaining,total,used,contact,active:Task|null}，active含最近任务。POST /api/tasks {url}、GET /api/tasks/:id、POST /api/tasks/:id/select {index:0|1|2} 均直返 Task={id,status,url,createdAt(ISO),phone(脱敏),choice:number|null,progress:string,error:string|null,analysis:分析对象|null}；GET /api/tasks/:id/files/:name 支持?download=1，文件 preview-0.mp4 至 2、video.mp4 poster.png caption.txt。POST /api/logout {}。后台 POST /api/admin/login {password}、/api/admin/logout {}，GET /api/admin 返 {stats:{users,tasks,done,failed,rejected,running}, users:[{id,phone(脱敏),total,used,remaining,disabled,lastAt}], tasks:Task[], violations:[{id,phone,url,reason,createdAt}], settings:{endpoint,model,keySet,defaultQuota,contact,blacklist:域名数组}}。GET /api/admin?q=手机号 按号码搜用户。POST /api/admin/users {phone,total?} 添加、PATCH /api/admin/users/:id {add?:number,disabled?:boolean}、DELETE /api/admin/users/:id、PATCH /api/admin/settings {endpoint?,model?,apiKey?,defaultQuota?,contact?,blacklist?:string[]}，成功修改均返回 {ok:true}。

## 12:28:38 · 操作 · send_message /root/frontend

    API JSON，Cookie HttpOnly 同域，错误 {error:string}。POST /api/verify {phone}、GET /api/me 均返回 {phone(脱敏),remaining,total,used,contact,active:Task|null}，active含最近任务。POST /api/tasks {url}、GET /api/tasks/:id、POST /api/tasks/:id/select {index:0|1|2} 均直返 Task={id,status,url,createdAt(ISO),phone(脱敏),choice:number|null,progress:string,error:string|null,analysis:分析对象|null}；GET /api/tasks/:id/files/:name 支持?download=1，文件 preview-0.mp4 至 2、video.mp4 poster.png caption.txt。POST /api/logout {}。后台 POST /api/admin/login {password}、/api/admin/logout {}，GET /api/admin 返 {stats:{users,tasks,done,failed,rejected,running}, users:[{id,phone(脱敏),total,used,remaining,disabled,lastAt}], tasks:Task[], violations:[{id,phone,url,reason,createdAt}], settings:{endpoint,model,keySet,defaultQuota,contact,blacklist:域名数组}}。GET /api/admin?q=手机号 按号码搜用户。POST /api/admin/users {phone,total?} 添加、PATCH /api/admin/users/:id {add?:number,disabled?:boolean}、DELETE /api/admin/users/:id、PATCH /api/admin/settings {endpoint?,model?,apiKey?,defaultQuota?,contact?,blacklist?:string[]}，成功修改均返回 {ok:true}。

## 12:28:51 · 操作 · exec

    text(await tools.exec_command({cmd:`pwd; ls -lah; cat src/contract.ts package.json tsconfig.json; cat AGENTS.md`}))

## 12:29:01 · 操作 · send_message /root

    env 约定 ADMIN_PASSWORD [隐去]，SEED_PHONE (可选，11位以1开头的大陆测试号)，MODEL_API_URL、MODEL_API_KEY、MODEL_NAME 可预置，ALLOW_LOCAL_MODEL=1 明确允许 http://127.0.0.1:port/ 及 http://localhost:port/，DATA_DIR 默认 ./data，HOST 默认127.0.0.1、PORT默认3000，TRUST_PROXY=1 启用loopback代理X-Forwarded-For，COOKIE_SECURE=1 可强制开启；生产默认识别https。导出 createApp(options) from src/api.ts 供测试替换 pipeline，src/server.ts 为可执行入口。

## 12:29:15 · 操作 · send_message /root/frontend

    API字段 endpoint，完整 Chat Completions URL。测试连接暂不做。CSP 允许 inline CSS / SVG 与 data: URL，script-src 'self'。资源可同源直接引用，video src 使用 /api/tasks/:id/files/preview-0.mp4 等。

## 12:29:22 · 操作 · exec

    text((await tools.exec_command({cmd:`ls node_modules; cat package.json; ls -la tests; git status -sb; ls node_modules/@fastify/static; cat .gitignore; cat tsconfig.json; date -u`})).output)

## 12:29:32 · 操作 · send_message /root

    请确认模型请求对设置中的 URL 做公网限制和禁重定向。我的 settings 会拒绝 HTTP、IP 地址、localhost 等特殊域名（ALLOW_LOCAL_MODEL=1 除外），端点更换须重输密钥，库内密钥加密。测试需 ALLOW_LOCAL_MODEL=1。

## 12:29:43 · 操作 · exec

    text((await tools.exec_command({cmd:`cat tsconfig*.json; cat node_modules/@fastify/static/types/index.d.ts | head -160; cat src/contract.ts; ls src; pwd` })).output)

## 12:30:03 · 操作 · exec

    text((await tools.exec_command({cmd:`cat tsconfig.json package.json; ls src; ls -l ~/\.nvm/versions/node/v24.14.1/bin; cat node_modules/@fastify/static/package.json | head` })).output)

## 12:30:13 · 操作 · send_message /root

    确认会实测 static 11。拟复用已有 zod 对 API 做参数校验，不额外引入依赖。

## 12:30:43 · 操作 · exec

    text(await tools.exec_command({cmd:`cat > src/db.ts <<'EOF'
    import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
    import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
    import { join } from 'node:path'
    import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

    export interface User {
      id: number; phone: string; disabled: number; total: number; used: number
      remaining: number; lastAt: string | null
    }
    export interface Task {
      id: string; userId: number; url: string; phone: string; status: string
      choice: number | null; createdAt: string; analysis: string | null
      progress: string; error: string | null
    }
    export interface Config {
      endpoint: string; model: string; apiKey: string; defaultQuota: number
      contact: string; blacklist: string[]
    }

    export const taskSql = 'SELECT t.*, u.phone FROM tasks t JOIN users u ON u.id=t.userId'
    const active = "('analyzing','ready','rendering')"
    export const userSql = \`SELECT u.*, total-used-EXISTS(
      SELECT 1 FROM tasks WHERE userId=u.id AND status IN \${active}
    ) AS remaining FROM users u WHERE deleted=0\`

    export function store(dir: string) {
      mkdirSync(dir, { recursive: true, mode: 0o700 })
      const db = new DatabaseSync(join(dir, 'app.sqlite'))
      db.exec(\`
        PRAGMA journal_mode=WAL;
        PRAGMA busy_timeout=3000;
        CREATE TABLE IF NOT EXISTS users (
          id INTEGER PRIMARY KEY, phone TEXT NOT NULL, total INTEGER NOT NULL,
          used INTEGER NOT NULL DEFAULT 0 CHECK(used BETWEEN 0 AND total),
          disabled INTEGER NOT NULL DEFAULT 0, deleted INTEGER NOT NULL DEFAULT 0, lastAt TEXT
        );
        CREATE UNIQUE INDEX IF NOT EXISTS whitelist ON users(phone) WHERE deleted=0;
        CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY, userId INTEGER NOT NULL REFERENCES users(id), url TEXT NOT NULL,
          status TEXT NOT NULL CHECK(status IN ('analyzing','ready','rendering','done','failed','rejected')),
          createdAt TEXT NOT NULL, progress TEXT NOT NULL, error TEXT, analysis TEXT,
          choice INTEGER CHECK(choice BETWEEN 0 AND 2)
        );
        CREATE INDEX IF NOT EXISTS by_user ON tasks(userId);
        CREATE UNIQUE INDEX IF NOT EXISTS reservation ON tasks(userId) WHERE status IN \${active};
        CREATE TABLE IF NOT EXISTS violations (
          id INTEGER PRIMARY KEY, taskId TEXT UNIQUE NOT NULL REFERENCES tasks(id), reason TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS quota_logs (
          userId INTEGER REFERENCES users(id), taskId TEXT, action TEXT, amount INTEGER,
          at TEXT DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS settings (id INTEGER PRIMARY KEY, config TEXT NOT NULL);
      \`)

      const run = (sql: string, ...values: SQLInputValue[]) => db.prepare(sql).run(...values)
      const one = <T>(sql: string, ...values: SQLInputValue[]) => db.prepare(sql).get(...values) as T | undefined
      const all = <T>(sql: string, ...values: SQLInputValue[]) => db.prepare(sql).all(...values) as T[]
      function tx<T>(fn: () => T): T {
        db.exec('BEGIN IMMEDIATE')
        try {
          const value = fn()
          db.exec('COMMIT')
          return value
        } catch (error) {
          db.exec('ROLLBACK')
          throw error
        }
      }

      // Keep the encryption key out of SQLite backups. Restrict access to this directory.
      const file = join(dir, '.settings-key')
      if (!existsSync(file)) writeFileSync(file, randomBytes(32), { flag: 'wx', mode: 0o600 })
      const secret = readFileSync(file)
      function save(config: Config) {
        const iv = randomBytes(12)
        const cipher = createCipheriv('aes-256-gcm', secret, iv)
        const enc = Buffer.concat([iv, cipher.update(JSON.stringify(config)), cipher.final(), cipher.getAuthTag()])
        run('INSERT OR REPLACE INTO settings VALUES (1,?)', enc.toString('base64'))
      }
      function settings(): Config {
        const row = one<{ config: string }>('SELECT config FROM settings WHERE id=1')
        if (!row) return {
          endpoint: process.env.MODEL_API_URL || '', model: process.env.MODEL_NAME || '',
          apiKey: process.env.MODEL_API_KEY || '', defaultQuota: 2, contact: '', blacklist: [],
        }
        const enc = Buffer.from(row.config, 'base64')
        const decipher = createDecipheriv('aes-256-gcm', secret, enc.subarray(0, 12))
        decipher.setAuthTag(enc.subarray(-16))
        return JSON.parse(Buffer.concat([decipher.update(enc.subarray(12, -16)), decipher.final()]).toString())
      }

      function add(phone: string, total: number) {
        tx(() => {
          const { lastInsertRowid } = run('INSERT INTO users(phone,total) VALUES (?,?)', phone, total)
          run("INSERT INTO quota_logs(userId,action,amount) VALUES (?,'grant',?)", lastInsertRowid, total)
        })
      }
      return { run, one, all, tx, add, save, settings, close: () => db.close() }
    }
    export type Store = ReturnType<typeof store>
    EOF
    cat node_modules/@fastify/static/types/index.d.ts | head -25; cat tsconfig.json; cat src/contract.ts`}))

## 12:30:50 · 操作 · send_message /root/frontend

    确认按你预期处理，未验证401，白名单未加入/已禁用403与额度不足429均包含联系方式(如果配置)。verify 返回 active=最近任务，包含 done/failed/rejected；只有ready/rendering/analyzing阻止创建新任务。

## 12:31:14 · 操作 · exec

    text(await tools.exec_command({cmd:`cat > src/api-queue.ts <<'EOF'
    import { mkdirSync, statSync } from 'node:fs'
    import { join } from 'node:path'
    import { Rejection, UserError, type Analysis, type Job } from './contract.js'
    import type { Store, Task } from './db.js'

    export interface Pipeline {
      analyze(job: Job): Promise<Analysis>
      render(job: Job, analysis: Analysis, index: number): Promise<void>
    }

    // SQLite is the work queue. A single consumer keeps Chromium and FFmpeg memory bounded.
    export function worker(db: Store, root: string, pipeline: Pipeline) {
      let current: Promise<void> | undefined
      let closing = false

      async function processTask(task: Task) {
        const { id, userId, url } = task
        try {
          const { endpoint, model, apiKey, blacklist } = db.settings()
          const dir = join(root, id)
          mkdirSync(dir, { recursive: true, mode: 0o700 })
          const job: Job = {
            dir, url, blacklist, settings: { apiUrl: endpoint, model, apiKey },
            progress: text => db.run("UPDATE tasks SET progress=? WHERE id=? AND status IN ('analyzing','rendering')", text, id),
          }
          if (task.status === 'analyzing') {
            const analysis = await pipeline.analyze(job)
            for (const i of [0, 1, 2]) checkOutput(dir, \`preview-\${i}.mp4\`)
            db.run("UPDATE tasks SET status='ready', progress='请选择一个创意', analysis=? WHERE id=?",
              JSON.stringify(analysis), id)
          } else {
            await pipeline.render(job, JSON.parse(task.analysis!), task.choice!)
            for (const name of ['video.mp4', 'poster.png', 'caption.txt']) checkOutput(dir, name)
            db.tx(() => {
              const result = db.run("UPDATE tasks SET status='done', progress='制作完成' WHERE id=? AND status='rendering'", id)
              if (result.changes) {
                db.run('UPDATE users SET used=used+1 WHERE id=?', userId)
                db.run("INSERT INTO quota_logs(userId,taskId,action,amount) VALUES (?,?,'consume',1)", userId, id)
              }
            })
          }
        } catch (err) {
          const blocked = err instanceof Rejection
          const error = blocked || err instanceof UserError ? err.message : '任务处理失败，次数已退回，请稍后重试'
          if (!(blocked || err instanceof UserError)) console.error('Task failed', id, err instanceof Error ? err.name : 'Unknown')
          db.tx(() => {
            db.run('UPDATE tasks SET status=?, progress=?, error=? WHERE id=?',
              blocked ? 'rejected' : 'failed', blocked ? '未通过审核' : '制作失败', error, id)
            if (blocked) db.run('INSERT INTO violations(taskId,reason) VALUES (?,?)', id, err.category + ' · ' + error)
            db.run("INSERT INTO quota_logs(userId,taskId,action,amount) VALUES (?,?,'release',1)", userId, id)
          })
        }
      }

      async function drain() {
        while (!closing) {
          const task = db.one<Task>("SELECT * FROM tasks WHERE status IN ('analyzing','rendering') ORDER BY rowid LIMIT 1")
          if (!task) break
          await processTask(task)
        }
      }
      return {
        kick() {
          if (!current && !closing) current = drain().finally(() => { current = undefined })
        },
        async close() {
          closing = true
          await current
        },
      }
    }

    function checkOutput(dir: string, name: string) {
      const file = statSync(join(dir, name))
      if (!file.isFile() || !file.size) throw new Error('Missing output')
    }
    EOF
    cat tsconfig*.json || true; ls src`}))

## 12:32:40 · 操作 · exec

    text(await tools.exec_command({cmd:`cat > src/api.ts <<'EOF'
    import { createHash, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
    import { isIP } from 'node:net'
    import { join, resolve } from 'node:path'
    import { domainToASCII } from 'node:url'
    import Fastify, { type FastifyReply, type FastifyRequest } from 'fastify'
    import serveStatic from '@fastify/static'
    import { z } from 'zod'
    import { store, taskSql, userSql, type User, type Task } from './db.js'
    import { worker, type Pipeline } from './api-queue.js'

    const phone = z.string().trim().regex(/^1[3-9]\\d{9}$/, '请填写有效的 11 位手机号码')
    const quota = z.number().int().min(1).max(10000)
    const settingsPatch = z.object({
      endpoint: z.string().trim().max(1000), model: z.string().trim().max(200), apiKey: z.string().trim().max(4096),
      defaultQuota: quota, contact: z.string().trim().max(200),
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
      const name = domainToASCII(value.replace(/\\.$/, '')).toLowerCase()
      if (!name.includes('.') || !/^[a-z0-9.-]+$/.test(name) || /[\\s/?#:@\\\\]/.test(value))
        throw new HttpError(400, '黑名单请使用域名，例如 example.com')
      return name
    }

    interface Options {
      pipeline: Pipeline; adminPassword: string; dataDir?: string; webDir?: string; seedPhone?: string
    }

    export function createApp(options: Options) {
      if (!options.adminPassword || options.adminPassword.length < 12) throw new Error('ADMIN_PASSWORD [隐去]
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
        return req.headers.cookie?.split(/;\\s*/).find(x => x.startsWith(prefix))?.slice(prefix.length) || ''
      }
      function login(req: FastifyRequest, reply: FastifyReply, admin: boolean, user?: number | 'admin') {
        sessions.delete(token(req, admin))
        const id = user ? randomBytes(32).toString('hex') : ''
        const seconds = user ? (admin ? 3600 * 8 : 3600 * 24) : 0
        if (user) sessions.set(id, { user, expires: Date.now() + seconds * 1000 })
        const secure = req.protocol === 'https' || process.env.COOKIE_SECURE === '1'
        reply.header('Set-Cookie', \`w2v_\${admin ? 'admin' : 'user'}=\${id}; Path=/; HttpOnly; SameSite=Strict; Max-Age=\${seconds}\${secure ? '; Secure' : ''}\`)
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
        const result = db.run(\`UPDATE tasks SET choice=?,status='rendering',progress='已锁定创意，等待制作'
          WHERE id=? AND userId=? AND status='ready' AND choice IS NULL\`, index, req.params.id, user.id)
        if (!result.changes) throw new HttpError(409, '此任务无法再次选择创意')
        queue.kick()
        return expose(lookup(req.params.id))
      })
      app.get<{ Params: { id: string; name: string }; Querystring: { download?: string } }>(
        '/api/tasks/:id/files/:name', async (req, reply) => {
          const owner = session(req, true) === 'admin' ? undefined : getUser(req).id
          const task = lookup(req.params.id, owner)
          const { name } = req.params
          const preview = /^preview-[012]\\.mp4$/.test(name) && ['ready', 'rendering', 'done'].includes(task.status)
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
        const query = z.string().regex(/^\\d{0,11}$/).parse(req.query.q || '')
        const stats = db.one(\`SELECT (SELECT count(*) FROM users WHERE deleted=0) users, count(*) tasks,
          count(*) FILTER(WHERE status='done') done, count(*) FILTER(WHERE status='failed') failed,
          count(*) FILTER(WHERE status='rejected') rejected,
          count(*) FILTER(WHERE status IN ('analyzing','rendering')) running FROM tasks\`)
        const users = db.all<User>(userSql + ' AND instr(phone, ?) ORDER BY id DESC LIMIT 500', query)
          .map(u => ({ ...u, phone: mask(u.phone), disabled: Boolean(u.disabled) }))
        const tasks = db.all<Task>(taskSql + ' ORDER BY t.rowid DESC LIMIT 100').map(expose)
        const violations = db.all<{ phone: string }>(\`SELECT v.id,u.phone,t.url,v.reason,t.createdAt FROM violations v
          JOIN tasks t ON t.id=v.taskId JOIN users u ON u.id=t.userId ORDER BY v.id DESC LIMIT 100\`)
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
      app.patch('/api/admin/settings', async req => {
        requireAdmin(req)
        const patch = settingsPatch.parse(req.body)
        const prev = db.settings()
        if (!patch.apiKey && patch.endpoint !== undefined && patch.endpoint !== prev.endpoint && prev.apiKey)
          throw new HttpError(400, '切换接口请重新填写密钥')
        if (!patch.apiKey) delete patch.apiKey
        if (patch.endpoint) checkEndpoint(patch.endpoint)
        if (patch.blacklist) patch.blacklist = [...new Set(patch.blacklist.map(normalizeHost))]
        db.save({ ...prev, ...patch })
        return ok
      })

      app.register(serveStatic, { root: resolve(options.webDir || 'dist/web') })
      app.get('/admin', (_, reply) => reply.sendFile('admin.html'))
      return app
    }
    EOF
    cat > src/server.ts <<'EOF'
    import { createApp } from './api.js'
    import * as pipeline from './pipeline.js'

    const app = createApp({
      pipeline,
      adminPassword: process.env.ADMIN_PASSWORD [隐去]
      seedPhone: process.env.SEED_PHONE,
      dataDir: process.env.DATA_DIR,
    })
    const address = await app.listen({
      host: process.env.HOST || '127.0.0.1',
      port: Number(process.env.PORT || 3000),
    })
    console.log('Listening on', address)
    for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void app.close())
    EOF
    export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
    ./node_modules/.bin/tsc --noEmit; cat package.json; ls src; cat src/contract.ts`}))

## 12:32:49 · 操作 · exec

    text((await tools.exec_command({cmd:`date -u; cat src/network.ts; ls web; git status --short; git log --oneline -5` })).output)

## 12:32:57 · 操作 · send_message /root

    后端主体、队列和 SQLite 已写入，src/api.ts 导出 createApp({pipeline,adminPassword,dataDir?,webDir?,seedPhone?})。目前进行 Fastify 集成测试。后端按约定查验 preview-0..2.mp4、video.mp4 poster.png caption.txt 均存在非空才转换状态。请将 DATA_DIR/.settings-key 与 app.sqlite 一起备份，设置优先级为面板保存 > 环境变量，重启需重新验证后恢复最近任务。

## 12:33:05 · 操作 · exec

    text((await tools.exec_command({cmd:`cat web/common.ts web/main.ts | head -240; cat vite.config.ts; cat src/browser.ts` })).output)

## 12:33:42 · 操作 · exec

    text(await tools.exec_command({cmd:`cat > tests/backend.test.ts <<'EOF'
    import test from 'node:test'
    import assert from 'node:assert/strict'
    import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
    import { tmpdir } from 'node:os'
    import { join } from 'node:path'
    import { createApp } from '../src/api.js'
    import { Rejection, UserError } from '../src/contract.js'
    import type { Pipeline } from '../src/api-queue.js'

    // This test exercises HTTP and SQLite independently of the browser and paid models.
    test('whitelist, quota reservation, one irreversible choice and private files', async t => {
      const tmp = mkdtempSync(join(tmpdir(), 'w2v-test-'))
      const dataDir = join(tmp, 'data')
      writeFileSync(join(tmp, 'admin.html'), 'admin')
      const password = 'test-password-123'
      const pipeline: Pipeline = {
        async analyze({ dir, url, progress }) {
          progress('分析产品')
          if (url.includes('blocked')) throw new Rejection('黑名单', '禁止访问')
          if (url.includes('broken')) throw new UserError('网站不可用')
          for (const i of [0,1,2]) writeFileSync(join(dir, 'preview-' + i + '.mp4'), 'preview')
          return { brand: 'Acme', product: '', audience: '', value: '', color: '', features: [], sources: [], creatives: [] }
        },
        async render({ dir, url }) {
          if (url.includes('fail')) throw new UserError('生成失败')
          for (const name of ['video.mp4','caption.txt','poster.png']) writeFileSync(join(dir, name), 'output')
        },
      }
      const start = () => createApp({ pipeline, dataDir, webDir: tmp, adminPassword: password })
      let app = start()
      t.after(async () => { await app.close(); rmSync(tmp, {recursive:true, force:true}) })

      const call = (url: string, payload?: object, cookie = '', method: 'GET'|'PATCH'|'POST'|'DELETE' = payload ? 'POST' : 'GET') =>
        app.inject({ method, url, payload, headers: { cookie } })
      const admin = async () => (await call('/api/admin/login', {password})).headers['set-cookie']!.toString().split(';')[0]
    [本机配置或隐私字段隐去]
      const login = async () => (await call('/api/verify', { phone })).headers['set-cookie']!.toString().split(';')[0]
      assert.equal((await call('/admin')).body, 'admin')
      assert.equal((await call('/api/admin')).statusCode, 401)
      assert.equal((await call('/api/verify', {phone})).statusCode, 403)
      let cookie = await admin()
      const config = {endpoint:'https://model.example.com/v1/chat/completions', apiKey:'test-key-not-public', contact:'管理员 A'}
      assert.equal((await call('/api/admin/settings', config, cookie, 'PATCH')).statusCode, 200)
      assert.equal((await call('/api/admin/users',{phone},cookie)).statusCode, 200)
      assert.equal((await call('/api/admin/users',{phone},cookie)).statusCode, 409)
      let user = await login()
      const submit = (url = 'https://example.com') => call('/api/tasks', {url}, user)
      const me = async () => (await call('/api/me', undefined, user)).json()
      assert.equal((await me()).remaining, 2)
      await submit('https://blocked.cn')
      assert.equal((await me()).active.status, 'rejected')
      await submit('https://broken.cn')
      assert.equal((await me()).remaining, 2)
      const [a,b] = await Promise.all([submit('https://example.com/?token=secret'), submit()])
      assert.deepEqual([a.statusCode,b.statusCode].sort(), [200,409])
      assert.equal((await me()).active.url, 'https://example.com/')
      assert.equal((await me()).remaining, 1)
      const select = (id: string, index: number) => call('/api/tasks/' + id + '/select', { index }, user)
      const id = (await me()).active.id
      const files = '/api/tasks/' + id + '/files/'
      assert.equal((await call(files+'video.mp4',undefined,user)).statusCode, 404)
      assert.equal((await call(files+'preview-0.mp4',undefined,user)).body, 'preview')

      await app.close()
      app = start()
      user = await login()
      cookie = await admin()
      assert.equal((await me()).active.id, id)
      const choices = await Promise.all([select(id, 1),select(id, 2)])
      assert.deepEqual(choices.map(c=>c.statusCode).sort(),[200,409])
      assert.equal((await me()).active.status, 'done')
      assert.equal((await me()).used, 1)
      assert.equal((await select(id, 0)).statusCode,409)
      assert.equal((await call(files+'video.mp4')).statusCode,401)
      for (const name of ['video.mp4','poster.png','caption.txt']) {
        const result = await call(files+name+'?download=1', undefined, user)
        assert.match(result.headers['content-disposition'] as string, /attachment/)
        assert.equal(result.body,'output')
      }
      const range = await app.inject({url: files+'video.mp4',headers:{cookie:user, range:'bytes=0-1'}})
      assert.equal(range.statusCode,206)
      assert.equal(range.body,'ou')
      const failure = (await submit('https://fail.cn')).json()
      await select(failure.id, 0)
      assert.equal((await me()).active.status,'failed')
      assert.equal((await me()).remaining,1)
      assert.equal((await select(failure.id,1)).statusCode,409)
      await select((await submit()).json().id,0)
      assert.equal((await me()).remaining,0)
      assert.match((await submit()).json().error,/联系管理员/)
      const adminState = await call('/api/admin', undefined, cookie)
      assert.equal(adminState.body.includes(config.apiKey), false)
      assert.equal(adminState.body.includes(phone), false)
      assert.equal(adminState.json().stats.done,2)
      assert.equal(adminState.json().violations.length,1)
      for (const file of ['app.sqlite','app.sqlite-wal']) assert.equal(readFileSync(join(dataDir,file)).includes(config.apiKey),false)
      await call('/api/admin/users/1',{add:3},cookie,'PATCH')
      assert.equal((await me()).remaining,3)
      await call('/api/admin/users/1',{disabled:true},cookie,'PATCH')
      assert.equal((await call('/api/me',undefined,user)).statusCode,401)
      await call('/api/admin/users/1',undefined,cookie,'DELETE')
      assert.equal((await call('/api/admin',undefined,cookie)).json().stats.users,0)
    })
    EOF
    export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
    ./node_modules/.bin/tsx --test tests/backend.test.ts`}))

## 12:33:55 · 操作 · send_message /root

    后端 Fastify + SQLite 冒烟测试通过，覆盖白名单、并发两次提交/选择（各仅一次成功）、重启恢复、第三次限额和增额、违规记录、失败释放、下载鉴权和视频 Range 请求。@fastify/static 11 已实测兼容。测试命令 Node24 下 ./node_modules/.bin/tsx --test tests/backend.test.ts，pipeline 用无外部调用的桩。

## 12:34:02 · 操作 · exec

    text((await tools.exec_command({cmd:`ls web; cat web/admin.ts | head -220; ls src; git status --short; wc -l src/*.ts; date -u` })).output)

## 12:34:24 · 操作 · send_message /root/frontend

    Fastify API 已完成并测通。POST /api/verify 仅接受 1[3-9] 开头 11 位，默认上限 2。PATCH /api/admin/settings 时更换已有 API endpoint 需重输 key，留空 key 保留旧值；defaultQuota 与 user.total/add 范围 1..10000。黑名单传域名数组不含协议/路径。

## 12:34:31 · 操作 · exec

    text((await tools.exec_command({cmd:`cat src/capture.ts; cat src/api.ts; cat src/api-queue.ts` })).output)

## 12:34:41 · 操作 · send_message /root

    部署文档可补充 TRUST_PROXY=1、COOKIE_SECURE=1；Nginx proxy_set_header Host $http_host、X-Forwarded-For $remote_addr、X-Forwarded-Proto $scheme，避免含手机号搜索 query 的 access_log（/api 可关）。面板用户限前500，任务/违规各最近100条；输入 URL 自动去掉查询和锚点，以免存令牌，动态查询路由站点可能受限。

## 12:34:53 · 操作 · send_message /root

    计划在队列终态清理素材（失败/拒绝时移除本次 UUID 目录，成功只保留 3 个预览与正式三件套），不影响 ready 重启恢复。如需保留某些产物请告诉我。

## 12:35:23 · 操作 · exec

    text(await tools.exec_command({cmd:`python3 - <<'PY'
    from pathlib import Path
    f=Path("src/api-queue.ts")
    s=f.read_text().replace("import { mkdirSync, statSync } from 'node:fs'", "import { mkdirSync, statSync } from 'node:fs'\\nimport { readdir, rm } from 'node:fs/promises'")
    s=s.replace("export interface Pipeline {","const previews = [0, 1, 2].map(i => \`preview-\${i}.mp4\`)\\nconst outputs = ['video.mp4', 'poster.png', 'caption.txt']\\n\\nexport interface Pipeline {")
    s=s.replace("    try {\\n      const { endpoint", "    const dir = join(root, id)\\n    try {\\n      const { endpoint").replace("      const dir = join(root, id)\\n","")
    s=s.replace("for (const i of [0, 1, 2]) checkOutput(dir, \`preview-\${i}.mp4\`)", "for (const name of previews) checkOutput(dir, name)").replace("for (const name of ['video.mp4', 'poster.png', 'caption.txt'])", "for (const name of outputs)")
    s=s.replace("        })\\n      }\\n    } catch (err)", "        })\\n        await cleanup(dir, true)\\n      }\\n    } catch (err)")
    s=s.replace("      })\\n    }\\n  }\\n\\n  async function drain", "      })\\n      await cleanup(dir, false)\\n    }\\n  }\\n\\n  async function drain")
    s += """
    // Removal errors must not change the result of a committed task or its quota.
    async function cleanup(dir: string, completed: boolean) {
      try {
        if (!completed) return await rm(dir, { recursive: true, force: true })
        for (const name of await readdir(dir)) {
          if (!outputs.includes(name) && !previews.includes(name))
            await rm(join(dir, name), { recursive: true, force: true })
        }
      } catch {
        console.warn('Could not remove temporary files for', dir)
      }
    }
    """
    f.write_text(s)
    PY
    cat src/api-queue.ts
    export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
    ./node_modules/.bin/tsx --test tests/backend.test.ts`}))

## 12:35:46 · 操作 · exec

    text(await tools.exec_command({cmd:`python3 - <<'PY'
    from pathlib import Path
    f=Path('tests/backend.test.ts')
    s=f.read_text().replace('import { mkdtempSync,', 'import { existsSync, mkdtempSync,')
    s=s.replace("import { tmpdir }", "import { setTimeout as delay } from 'node:timers/promises'\\nimport { tmpdir }")
    s=s.replace("      progress('分析产品')", "      progress('分析产品')\\n      writeFileSync(join(dir, 'tmp.jpg'), 'temporary')")
    s=s.replace("  const login = async () => (await call('/api/verify', { phone }))", "  const login = async (number = phone) => (await call('/api/verify', { phone: number }))")
    s=s.replace("  assert.equal((await call('/api/admin/users',{phone},cookie)).statusCode, 200)", """  assert.equal((await call('/api/admin/settings', {endpoint:'https://replacement.example.com'}, cookie, 'PATCH')).statusCode, 400)
      assert.equal((await call('/api/admin/users',{phone},cookie)).statusCode, 200)""")
    s=s.replace("  assert.equal((await me()).remaining, 2)\\n  await submit", """  async function expectStatus(status: string) {
        for (let i = 0; i < 100; i++) {
          if ((await me()).active.status === status) return
          await delay(5)
        }
        assert.equal((await me()).active.status, status)
      }
      assert.equal((await me()).remaining, 2)
      await submit""")
    s=s.replace("  assert.equal((await me()).active.status, 'rejected')", "  await expectStatus('rejected')").replace("  await submit('https://broken.cn')", "  await submit('https://broken.cn')\\n  await expectStatus('failed')")
    s=s.replace("  assert.equal((await me()).active.url", "  await expectStatus('ready')\\n  assert.equal((await me()).active.url")
    s=s.replace("  assert.equal((await me()).active.status, 'done')", "  await expectStatus('done')")
    [本机配置或隐私字段隐去]
      await call('/api/admin/users',{phone:other},cookie)
      const otherCookie = await login(other)
      assert.equal((await call(files+'video.mp4',undefined,otherCookie)).statusCode,404)
      assert.equal((await call('/api/tasks/'+id,undefined,otherCookie)).statusCode,404)
      const failure = (await submit('https://fail.cn')).json()
      await expectStatus('ready')
      assert.equal(existsSync(join(dataDir,id,'tmp.jpg')),false)""")
    s=s.replace("  assert.equal((await me()).active.status,'failed')", "  await expectStatus('failed')")
    s=s.replace("  await select((await submit()).json().id,0)", """  const finalTask = (await submit()).json()
      await expectStatus('ready')
      assert.equal(existsSync(join(dataDir,failure.id)),false)
      await select(finalTask.id,0)
      await expectStatus('done')""")
    s=s.replace("json().stats.users,0)", "json().stats.users,1)")
    f.write_text(s)
    PY
    export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
    ./node_modules/.bin/tsx --test tests/backend.test.ts
    ./node_modules/.bin/tsc --noEmit
    git status --short`}))

## 12:35:59 · 操作 · exec

    text(await tools.exec_command({cmd:`export PATH="$HOME/.nvm/versions/node/v24.14.1/bin:$PATH"
    ./node_modules/.bin/tsc --noEmit --target ES2023 --module NodeNext --strict --skipLibCheck --types node src/api*.ts src/db.ts tests/backend.test.ts
    git diff --stat; cat src/contract.ts; ls web`}))

## 12:36:07 · 操作 · exec

    text((await tools.exec_command({cmd:`rg -n 'api\\(|admin/|admin\\?|blacklist|endpoint|total|password' web/admin.ts` })).output)

## 12:36:16 · 操作 · exec

    text((await tools.exec_command({cmd:`sed -n '35,65p;115,138p;195,214p' web/admin.ts; rg -n 'host:' node_modules/fastify/lib/request.js; git status --short` })).output)

## 12:36:24 · 操作 · exec

    text(await tools.exec_command({cmd:`git add -- src/api.ts src/db.ts src/server.ts src/api-queue.ts tests/backend.test.ts && git diff --cached --check -- src/api.ts src/db.ts src/server.ts src/api-queue.ts tests/backend.test.ts && git commit --only -m 'Serve the app with private downloads, SQLite quota reservations and one locked creative per task' -- src/api.ts src/db.ts src/server.ts src/api-queue.ts tests/backend.test.ts; git status --short`}))

## 12:36:32 · 助手

    后端已提交 `30bcbe2`。Node 24 下的后端冒烟测试通过，覆盖手机白名单、并发额度预占、创意锁定、失败退款、第三次拦截、管理员增额、重启恢复、下载权限和临时文件清理。

    测试使用模拟生成服务。实际网站分析、视频生成和完整构建仍需主会话接入 `src/pipeline.ts` 后验证。
