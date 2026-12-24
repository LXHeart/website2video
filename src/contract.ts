export interface Settings {
  apiUrl: string; model: string; apiKey: string
}
export interface Creative {
  title: string; idea: string; music: 'chill'|'upbeat'|'driving'
}
export interface Analysis {
  brand: string; product: string; audience: string; value: string
  color: string; features: string[]; sources: string[]
  creatives: Creative[]
  evidence?: {feature:string; page:number; quote:string}[]
  filing?:string; direction?:string
}
export interface Job {
  dir: string; url: string; settings: Settings; blacklist: string[]
  progress: (message: string) => void
}
export class Rejection extends Error {
  constructor(public category: string, message: string) { super(message) }
}
export class UserError extends Error {}
