import type { Analysis } from '../src/contract'
import './common.css'

export type Task = {
  id: string; status: 'analyzing'|'ready'|'rendering'|'done'|'failed'|'rejected'
  url: string; createdAt: string; phone: string; choice: number|null
  progress: string; error: string|null; analysis: Analysis|null
}

export const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
export const main = $('#main')
export const modal = $<HTMLDialogElement>('#modal')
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
  const node = $('#notice')
  node.textContent = text
  clearTimeout(timer)
  timer = window.setTimeout(() => node.textContent = '', 4200)
}
export function showDialog(title: string, content: string, buttons = '<button class="primary" data-close>我知道了</button>') {
  modal.innerHTML = `<div class="dialog-top"><h2 id="modal-title">${esc(title)}</h2>
    <button data-close aria-label="关闭" class="close">×</button></div>
    <section>${content}</section><p class="error" role="alert"></p><div class="actions">${buttons}</div>`
  modal.querySelectorAll('button[data-close]').forEach(item => item.addEventListener('click', () => modal.close()))
  if (!modal.open) modal.showModal()
}
modal.addEventListener('close', () => modal.replaceChildren())
modal.addEventListener('click', event => {
  if (event.target !== modal) return
  const {left,top,bottom,right} = modal.getBoundingClientRect()
  if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) modal.close()
})
