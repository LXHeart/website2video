import {readFile,writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {type Job,type Analysis,UserError} from './contract.js'
import {capture} from './capture.js'
import {launch} from './browser.js'
import {research,storyboard,review,type Plan} from './director.js'
import {stage,encode,keyframes} from './render.js'
import {siteURL} from './network.js'

export async function analyze(job:Job):Promise<Analysis> {
  job.progress('检查网站地址与公开页面')
  siteURL(job.url,job.blacklist,job.whitelist)
  const source=await capture(job)
  job.progress('审核页面并核实产品卖点')
  const plan={...await research(job,source),source}
  await writeFile(join(job.dir,'plan.json'),JSON.stringify(plan))
  const browser=await launch()
  try {
    for(let i=0;i<3;i++){
      job.progress('制作创意预览 '+(i+1)+' / 3')
      const slide=await stage(browser,job,source.images,[plan.previews[i]],true)
      await encode(job,slide,plan.analysis.creatives[i].music,i)
      await slide.close()
    }
    return plan.analysis
  }finally{await browser.close()}
}

export async function render(job:Job,analysis:Analysis,index:number) {
  const plan:Plan=JSON.parse(await readFile(join(job.dir,'plan.json'),'utf8'))
  for(const url of [job.url,...analysis.sources])siteURL(url,job.blacklist,job.whitelist)
  if(analysis.whitelisted && !analysis.sources.every(url=>job.whitelist.includes(new URL(url).hostname)))
    throw new UserError('该网站的白名单已撤销，请重新解析')
  let revision=''
  for(let attempt=0;attempt<2;attempt++) {
    job.progress(attempt?'根据检查结果修正画面':'编排六个镜头与宣传文案')
    const story=await storyboard(job,plan,index,revision)
    const browser=await launch()
    try{
      job.progress('检查画面和宣传内容')
      const slide=await stage(browser,job,plan.source.images,story.scenes)
      const frames=await keyframes(slide,job.dir)
      const check=await review(job,plan,story.caption,frames)
      if(!check.ok){ revision=check.reason; continue }
      await encode(job,slide,analysis.creatives[index].music)
      await writeFile(join(job.dir,'caption.txt'),story.caption+'\n')
      return
    }finally{await browser.close()}
  }
  throw new UserError('成片复核未通过，已退回本次额度')
}
