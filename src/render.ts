import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {once} from 'node:events'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'
import type {Browser} from 'playwright'
import sharp from 'sharp'
import {UserError,type Job,type Creative} from './contract.js'
import type {Scene} from './director.js'

const tracks={
  chill:['chill-96bpm.wav',25],driving:['driving-128bpm.wav',24.375],upbeat:['upbeat-120bpm.wav',24]
} as const
const allowed=/^(background(-color)?|color|font-(size|weight|style)|letter-spacing|line-height|text-(align|shadow)|border(-radius)?|box-shadow|object-(fit|position)|opacity|padding|justify-content)$/
function clean(css:string){
  return css.split(';').filter(item=>allowed.test(item.split(':')[0].trim()) &&
    !/url|image|@|[\\{}<>]/i.test(item)).join(';')
}

export async function stage(browser:Browser,job:Job,images:string[],scenes:Scene[],preview=false) {
  const page=await browser.newPage({viewport:preview?{width:640,height:360}:{width:1920,height:1080},
    serviceWorkers:'block'})
  await page.route('**/*',route=>route.abort())
  await page.setContent(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'">
    <style>*{box-sizing:border-box}body{margin:0;overflow:hidden;font:600 56px/1.25 system-ui,"PingFang SC","Noto Sans CJK SC",sans-serif}
    main,section{position:absolute;inset:0;width:1920px;height:1080px;overflow:hidden;transform-origin:top left}
    section>*{position:absolute;display:flex;flex-direction:column;justify-content:center;overflow-wrap:anywhere;white-space:pre-wrap;object-fit:cover}
    </style><main></main>`)
  const sources=await Promise.all(images.map(async name=>'data:image/jpeg;base64,'+(await readFile(join(job.dir,name))).toString('base64')))
  const prepared=scenes.map(s=>({...s,background:clean('background:'+s.background).slice(11),
    layers:s.layers.map(l=>({...l,css:clean(l.css)}))}))
  await page.evaluate(async ({prepared,sources})=>{
    const stage=document.querySelector('main')!
    stage.style.transform='scale('+innerWidth/1920+')'
    for (const scene of prepared){
      const section=document.createElement('section')
      stage.append(section)
      section.style.background=scene.background || '#fafafa'
      for (const layer of scene.layers) {
        const element=document.createElement(layer.shot!=null?'img':'div')
        section.append(element)
        element.style.cssText=layer.css
        Object.assign(element.style,{left:layer.x+'px',top:layer.y+'px',width:layer.w+'px',height:layer.h+'px'})
        if (element instanceof HTMLImageElement) element.src=sources[layer.shot!]
        else if(layer.text) {
          element.textContent=layer.text
          for(let size=parseFloat(getComputedStyle(element).fontSize);
            size>22 && (element.scrollHeight>layer.h+2 || element.scrollWidth>layer.w+2);size*=.92)
            element.style.fontSize=Math.floor(size*.92)+'px'
        }
        const from=CSS.supports('transform',layer.from)?layer.from:'translateY(36px)'
        const to=CSS.supports('transform',layer.to)?layer.to:'none'
        const motion=element.animate([
          {opacity:.05,transform:from,offset:0,easing:'cubic-bezier(.2,.8,.25,1)'},
          {opacity:1,transform:'none',offset:.20},
          {opacity:1,transform:to,offset:1}
        ],{duration:4000-layer.delay*1000,delay:layer.delay*1000,fill:'both'})
        motion.pause()
      }
    }
    await Promise.all(Array.from(document.images,img=>img.decode()))
    await document.fonts.ready
  },{prepared,sources})
  const client=await page.context().newCDPSession(page)
  async function frame(t:number) {
    await page.evaluate(t=>{
      const current=Math.floor(t)
      const part=t-current
      document.querySelectorAll('section').forEach((s,i)=>{
        const show=i===current || (i===current-1 && part<.09)
        s.style.display=show?'block':'none'
        if(!show)return
        s.style.opacity=String(i===current && i>0 ? Math.min(1,part/.09) : 1)
        for (const a of s.getAnimations({subtree:true})) a.currentTime=i<current?4000:part*4000
      })
    },t)
    const out=await client.send('Page.captureScreenshot',{format:'jpeg',quality:preview?82:94,optimizeForSpeed:true})
    return Buffer.from(out.data,'base64')
  }
  return {frame,close:()=>page.close()}
}

type Stage=Awaited<ReturnType<typeof stage>>
export async function keyframes(stage:Stage,dir:string) {
  const frames:Buffer[]=[]
  for(let i=0;i<6;i++){
    const image=await stage.frame(i+.68)
    if(!i)await sharp(image).png().toFile(join(dir,'poster.png'))
    frames.push(await sharp(image).resize(720).jpeg().toBuffer())
  }
  return frames
}
export async function encode(job:Job,stage:Stage,track:Creative['music'],index?:number) {
  const short=index!==undefined
  const [file,length]=tracks[track]
  // On slower hosts capturing a browser frame costs far more than encoding one.
  // Sample the same CSS timeline at 8 Hz and interpolate intermediate frames in FFmpeg.
  const lean=(process.env.LEAN_RENDER??(process.platform==='linux'?'1':'0'))==='1'
  const fps=lean?8:short?15:30, seconds=short?4:length
  const target=join(job.dir,short?'preview-'+index+'.mp4':'video.mp4')
  const total=Math.round(fps*seconds)
  const filters='scale=in_range=full:out_range=limited,format=yuv420p'+
    (lean?',tpad=stop_mode=clone:stop=1,framerate=fps=24':'')
  const started=Date.now()
  const timeout=short?90000:420000
  const proc=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate',String(fps),
    '-vcodec','mjpeg','-i','pipe:0','-i',join('assets/music',file),'-t',String(seconds),
    '-filter_threads','2','-vf',filters,'-c:v','libx264','-threads','3','-preset',lean?'ultrafast':'veryfast',
    '-crf',short?'23':'18','-af','volume=-2dB,afade=t=in:d=0.12,afade=t=out:st='+(seconds-.55)+':d=0.55',
    '-c:a','aac','-b:a','160k','-movflags','+faststart',target],{stdio:['pipe','ignore','ignore'],timeout,killSignal:'SIGKILL'})
  const finish=new Promise<number|null>(resolve=>{
    proc.on('error',()=>resolve(null))
    proc.on('close',resolve)
  })
  proc.stdin.on('error',()=>{})
  let i=0
  try {
    for(;i<total;i++){
      if(!short && i%(fps*2)===0) job.progress('合成高清画面与音乐 · '+Math.floor(i/total*100)+'%')
      const data=await stage.frame(i/total*(short?1:6))
      if(proc.stdin.destroyed)throw new Error('FFmpeg exited early')
      if(!proc.stdin.write(data))await once(proc.stdin,'drain',{signal:AbortSignal.timeout(12000)})
    }
    proc.stdin.end()
    if(await finish!==0) throw new Error('FFmpeg encode failed')
  } catch {
    const elapsed=Date.now()-started
    console.error('Encode failed',{preview:index,frames:i,total,elapsed,code:proc.exitCode,signal:proc.signalCode})
    throw new UserError(elapsed>=timeout?'视频合成超时，次数已退回，请稍后重试':'视频合成失败，次数已退回，请稍后重试')
  } finally {if(proc.exitCode===null)proc.kill('SIGKILL')}
  const {stdout}=await promisify(execFile)('ffprobe',['-v','error','-of','json','-show_streams','-show_format',target],{timeout:5000})
  const {streams,format}=JSON.parse(stdout)
  if(!streams.some((s:any)=>s.codec_name==='h264' && s.width===(short?640:1920) && s.height===(short?360:1080))
    || !streams.filter((s:any)=>s.codec_type==='video'||s.codec_type==='audio').every((s:any)=>Math.abs(Number(s.duration)-seconds)<.15)
    || !streams.some((s:any)=>s.codec_type==='audio') || !(Math.abs(Number(format.duration)-seconds)<.15))
    throw new Error('Invalid media output')
}
