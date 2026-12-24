import { mkdirSync, statSync } from 'node:fs'
import { readdir, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { Rejection, UserError, type Analysis, type Job } from './contract.js'
import type { Store, Task } from './db.js'

const previews = [0, 1, 2].map(i => `preview-${i}.mp4`)
const outputs = ['video.mp4', 'poster.png', 'caption.txt']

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
    const dir = join(root, id)
    try {
      const { endpoint, model, apiKey, blacklist, whitelist } = db.settings()
      mkdirSync(dir, { recursive: true, mode: 0o700 })
      const job: Job = {
        dir, url, blacklist, whitelist, settings: { apiUrl: endpoint, model, apiKey },
        progress: text => db.run("UPDATE tasks SET progress=? WHERE id=? AND status IN ('analyzing','rendering')", text, id),
      }
      if (task.status === 'analyzing') {
        const analysis = await pipeline.analyze(job)
        for (const name of previews) checkOutput(dir, name)
        db.run("UPDATE tasks SET status='ready', progress='请选择一个创意', analysis=? WHERE id=?",
          JSON.stringify(analysis), id)
      } else {
        await pipeline.render(job, JSON.parse(task.analysis!), task.choice!)
        for (const name of outputs) checkOutput(dir, name)
        db.tx(() => {
          const result = db.run("UPDATE tasks SET status='done', progress='制作完成' WHERE id=? AND status='rendering'", id)
          if (result.changes) {
            db.run('UPDATE users SET used=used+1 WHERE id=?', userId)
            db.run("INSERT INTO quota_logs(userId,taskId,action,amount) VALUES (?,?,'consume',1)", userId, id)
          }
        })
        await cleanup(dir, true)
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
      await cleanup(dir, false)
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
