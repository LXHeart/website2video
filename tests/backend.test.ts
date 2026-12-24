import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { setTimeout as delay } from 'node:timers/promises'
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
      writeFileSync(join(dir, 'tmp.jpg'), 'temporary')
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
  const phone = '13900000000'
  const login = async (number = phone) => (await call('/api/verify', { phone: number })).headers['set-cookie']!.toString().split(';')[0]
  assert.equal((await call('/admin')).body, 'admin')
  assert.equal((await call('/api/admin')).statusCode, 401)
  assert.equal((await call('/api/verify', {phone})).statusCode, 403)
  let cookie = await admin()
  const config = {endpoint:'https://model.example.com/v1/chat/completions', apiKey:'test-key-not-public', contact:'管理员 A'}
  assert.equal((await call('/api/admin/settings', config, cookie, 'PATCH')).statusCode, 200)
  assert.equal((await call('/api/admin/settings', {endpoint:'https://replacement.example.com'}, cookie, 'PATCH')).statusCode, 400)
  assert.equal((await call('/api/admin/test-model',{})).statusCode,401)
  assert.equal((await call('/api/admin/test-model',{endpoint:'https://another.example.com/v1'},cookie)).statusCode,400)
  const saveSites=(whitelist:string[])=>call('/api/admin/settings',{whitelist},cookie,'PATCH')
  assert.equal((await saveSites(['127.0.0.1'])).statusCode,400)
  assert.equal((await saveSites(['*.example.cn'])).statusCode,400)
  assert.equal((await saveSites(['https://WWW.Example.cn/product','www.example.cn'])).statusCode,200)
  assert.equal((await call('/api/admin/users',{phone},cookie)).statusCode, 200)
  assert.equal((await call('/api/admin/users',{phone},cookie)).statusCode, 409)
  let user = await login()
  const submit = (url = 'https://example.com') => call('/api/tasks', {url}, user)
  const me = async () => (await call('/api/me', undefined, user)).json()
  async function expectStatus(status: string) {
    for (let i = 0; i < 100; i++) {
      if ((await me()).active.status === status) return
      await delay(5)
    }
    assert.equal((await me()).active.status, status)
  }
  assert.equal((await me()).remaining, 2)
  await submit('https://blocked.cn')
  await expectStatus('rejected')
  await submit('https://broken.cn')
  await expectStatus('failed')
  assert.equal((await me()).remaining, 2)
  const [a,b] = await Promise.all([submit('https://example.com/?token=secret'), submit()])
  assert.deepEqual([a.statusCode,b.statusCode].sort(), [200,409])
  await expectStatus('ready')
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
  await expectStatus('done')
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
  const other = '13900000001'
  await call('/api/admin/users',{phone:other},cookie)
  const otherCookie = await login(other)
  assert.equal((await call(files+'video.mp4',undefined,otherCookie)).statusCode,404)
  assert.equal((await call('/api/tasks/'+id,undefined,otherCookie)).statusCode,404)
  const failure = (await submit('https://fail.cn')).json()
  await expectStatus('ready')
  assert.equal(existsSync(join(dataDir,id,'tmp.jpg')),false)
  await select(failure.id, 0)
  await expectStatus('failed')
  assert.equal((await me()).remaining,1)
  assert.equal((await select(failure.id,1)).statusCode,409)
  const finalTask = (await submit()).json()
  await expectStatus('ready')
  assert.equal(existsSync(join(dataDir,failure.id)),false)
  await select(finalTask.id,0)
  await expectStatus('done')
  assert.equal((await me()).remaining,0)
  assert.match((await submit()).json().error,/联系管理员/)
  const adminState = await call('/api/admin', undefined, cookie)
  assert.equal(adminState.body.includes(config.apiKey), false)
  assert.equal(adminState.body.includes(phone), false)
  assert.deepEqual(adminState.json().settings.whitelist,['www.example.cn'])
  assert.equal((await saveSites([])).statusCode,200)
  assert.deepEqual((await call('/api/admin',undefined,cookie)).json().settings.whitelist,[])
  assert.equal(adminState.json().stats.done,2)
  assert.equal(adminState.json().violations.length,1)
  for (const file of ['app.sqlite','app.sqlite-wal']) assert.equal(readFileSync(join(dataDir,file)).includes(config.apiKey),false)
  await call('/api/admin/users/1',{add:3},cookie,'PATCH')
  assert.equal((await me()).remaining,3)
  await call('/api/admin/users/1',{disabled:true},cookie,'PATCH')
  assert.equal((await call('/api/me',undefined,user)).statusCode,401)
  await call('/api/admin/users/1',undefined,cookie,'DELETE')
  assert.equal((await call('/api/admin',undefined,cookie)).json().stats.users,1)
})
