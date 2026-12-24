import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import type {Browser} from 'playwright'
import {launch} from './browser.js'
import {download,siteURL} from './network.js'
import {Rejection,UserError,type Job} from './contract.js'

export interface Source {
  url:string; title:string; description:string; text:string; colors:string[]
  headings:string[]; buttons:string[]; fonts:string[]; filing?:string; shots:number[]
}
export interface Capture {pages:Source[]; images:string[]}
const deny = [
  ['博彩',/在线博彩|真人荷官|棋牌下注|投注送彩金|体育投注|网上赌场/i],
  ['色情',/成人色情网|成人视频|裸聊交友|色情直播|色情网站/],
  ['政务或时政',/人民政府门户|政府信息公开|时政新闻|舆情监测|政治评论/],
  ['非法交易',/买卖银行卡|代开假发票|出售毒品|贩卖毒品/]
] as const

export function screen(text:string) {
  for (const [tag,rule] of deny) if (rule.test(text)) throw new Rejection(tag,'内容命中平台限制：'+tag)
}
const icp = /[京津冀晋蒙辽吉黑沪苏浙皖闽赣鲁豫鄂湘粤桂琼渝川贵云藏陕甘青宁新蜀黔滇陇]ICP(?:备|证|許可证|许可证)?\d{5,}/i

async function visit(browser:Browser,raw:string,job:Job,secondary=false) {
  let url=siteURL(raw,job.blacklist,job.whitelist)
  let doc
  for(let i=0;i<5;i++){
    if(secondary && url.hostname!==new URL(raw).hostname) throw new UserError('子页面跳转至其他网站')
    doc=await download(url,{timeout:8000,limit:3_000_000,allowOverseas:job.whitelist.includes(url.hostname)})
    if (doc.status<300 || doc.status>=400 || !doc.location) break
    url=siteURL(new URL(doc.location,url).href,job.blacklist,job.whitelist)
  }
  if (!doc || doc.status!==200 || !/text\/html/i.test(doc.type))
    throw new UserError('无法访问公开产品页面，请检查网址、登录限制或网站状态')
  // Only the final document decides the exemption. Redirects are individually checked.
  const trusted=job.whitelist.includes(url.hostname)
  const html=doc.body
  const context=await browser.newContext({viewport:{width:1440,height:810}, locale:'zh-CN',
    serviceWorkers:'block', acceptDownloads:false, reducedMotion:'reduce'})
  try {
    const page=await context.newPage()
    page.setDefaultTimeout(5000)
    let count=0,bytes=0,opened=false
    await context.routeWebSocket('**/*',socket=>socket.close())
    await context.route('**/*',async route=>{
      try {
        const req=route.request()
        if(req.resourceType()==='document' && !opened && req.url()===url.href) {
          opened=true
          await route.fulfill({body:html,contentType:doc.type})
          return
        }
        if(req.method()!=='GET' || !['image','stylesheet','script','font','xhr','fetch'].includes(req.resourceType())
          || ++count>95 || bytes>22_000_000) return await route.abort()
        const asset=siteURL(req.url(),job.blacklist,job.whitelist)
        const allowOverseas=trusted && (asset.origin===url.origin || ['image','stylesheet','script','font'].includes(req.resourceType()))
        const res=await download(asset,{limit:3_000_000,timeout:5000,allowOverseas})
        bytes+=res.body.length
        if(res.status!==200 || bytes>25_000_000) return await route.abort()
        await route.fulfill({body:res.body,contentType:res.type, headers:{'access-control-allow-origin':'*'}})
      } catch { await route.abort().catch(()=>{}) }
    })
    await page.goto(url.href,{timeout:secondary?15000:30000,waitUntil:'domcontentloaded'})
    await page.waitForTimeout(850)
    await page.evaluate(()=>window.scrollTo(0,document.body.scrollHeight))
    await page.waitForTimeout(450)
    const details=await page.evaluate(()=>{
      const list=(selector:string)=>Array.from(document.querySelectorAll<HTMLElement>(selector))
      const visible=(selector:string)=>list(selector).filter(e=>e.offsetWidth && e.offsetHeight)
      const words=(selector:string)=>[...new Set(visible(selector).map(e=>e.innerText?.trim().slice(0,120)).filter(Boolean))].slice(0,16)
      const examples=visible('h1,h2,button,a,strong,header,main,section').slice(0,120).map(e=>getComputedStyle(e))
      const colors=[...new Set(examples.flatMap(s=>[s.color,s.backgroundColor])
        .filter(c=>c.startsWith('rgb(')))].slice(0,12)
      return {
        title:document.title.slice(0,140), text:document.body.innerText.slice(0,60000),
        description:document.querySelector<HTMLMetaElement>('meta[name=description]')?.content?.slice(0,300)||'',
        headings:words('h1,h2,h3'), buttons:words('button,[role=button],a[class*=btn],a[href]'),
        fonts:[...new Set(examples.map(s=>s.fontFamily.split(',')[0].slice(0,80)))].slice(0,5),
        colors,links:Array.from(document.links).slice(0,200).map(a=>({url:a.href,label:a.textContent?.trim().slice(0,40)||''}))
      }
    })
    if(!trusted) screen(details.title+details.text)
    if((!trusted && details.text.trim().length<45) || /访问验证|安全验证|页面不存在|请完成验证/.test(details.title))
      throw new UserError('未找到足够的公开产品内容，可能需要登录或验证')
    const filing=details.text.replace(/\s/g,'').match(icp)?.[0]
    if(!trusted && !secondary && !filing)
      throw new Rejection('地域待核验','页面没有可识别的大陆 ICP 备案信息，暂不支持解析')
    const {links,text,...rest}=details
    const source:Source={...rest,filing,shots:[],url:url.origin+url.pathname,text:text.replace(/\s+/g,' ').slice(0,3500)}
    const candidates = links.map(l=>{
      try {
        const u=siteURL(l.url,job.blacklist,job.whitelist)
        if(u.origin!==url.origin || u.pathname===url.pathname || /隐私|协议|条款|政策|声明|法律|登录|注册|下载|privacy|legal|policy|terms|logout|login|delete|sign|download|\.pdf/i.test(l.label+u.pathname))return
        const score=/功能|产品|特色|企业版|个人版|会员|feature|product|enterprise/i.test(l.label+u.pathname)?3:
          /解决方案|案例|服务|介绍|solution|case|about/i.test(l.label+u.pathname)?2:l.label && u.pathname.length>1?1:0
        if(score) return {url:u.origin+u.pathname,score}
      }catch{}
    }).filter(c=>!!c).sort((a,b)=>b.score-a.score).map(c=>c.url)
    const frames:Buffer[]=[]
    for(const top of secondary?[0]:[0,810]){
      const y=await page.evaluate(y=>{window.scrollTo({top:y,behavior:'instant'});return window.scrollY},top)
      if(top && y<260) continue
      await page.waitForTimeout(320)
      frames.push(await page.screenshot({type:'jpeg',quality:86,animations:'disabled',timeout:15000}))
    }
    return {source,frames,links:[...new Set(candidates)].slice(0,2)}
  } finally { await context.close().catch(()=>{}) }
}

export async function capture(job:Job):Promise<Capture> {
  siteURL(job.url,job.blacklist,job.whitelist)
  const browser=await launch()
  const timer=setTimeout(()=>void browser.close(),90000)
  try {
    const main=await visit(browser,job.url,job)
    job.progress('提取品牌视觉与产品功能')
    const pages=[main.source], frames=main.frames
    main.source.shots=main.frames.map((_,i)=>i)
    for(const detail of await Promise.allSettled(main.links.map(link=>visit(browser,link,job,true)))) {
      if(detail.status==='fulfilled'){
        detail.value.source.shots=[frames.length]
        pages.push(detail.value.source)
        frames.push(...detail.value.frames)
      }else if(detail.reason instanceof Rejection) throw detail.reason
    }
    const images=frames.map((_,i)=>'shot-'+i+'.jpg')
    await Promise.all(frames.map((frame,i)=>writeFile(join(job.dir,images[i]),frame)))
    return {images,pages}
  } catch(e) {
    if(e instanceof Rejection || e instanceof UserError) throw e
    console.error('Capture failed',e instanceof Error?e.name:'unknown')
    throw new UserError('网站加载失败，请检查网络、访问限制或网址后重试')
  } finally {clearTimeout(timer);await browser.close()}
}
