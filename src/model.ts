import sharp from 'sharp'
import {download} from './network.js'
import {type Settings,UserError} from './contract.js'

// Accept a base URL or a full Chat Completions URL, including provider prefixes.
export function chatEndpoint(value:string) {
  const url=new URL(value)
  const path=url.pathname.replace(/\/+$/,'')
  if(!path) url.pathname='/v1/chat/completions'
  else if(path.endsWith('/v1')) url.pathname=path+'/chat/completions'
  return url.href
}

export async function complete(settings:Settings,system:string,prompt:string,images:Buffer[],timeout=85000) {
  const {apiUrl,model,apiKey}=settings
  if(!apiKey || !apiUrl || !model) throw new UserError('请联系管理员配置视觉模型接口后重试')
  const body=JSON.stringify({model,messages:[
    {role:'system',content:system},
    {role:'user',content:[{type:'text',text:prompt},
      ...images.map(b=>({type:'image_url',image_url:{url:'data:image/jpeg;base64,'+b.toString('base64')}}))]}
  ]})
  let result
  try {
    const send=(ms:number)=>download(new URL(chatEndpoint(apiUrl)),{timeout:ms,limit:2_000_000,model:{key:apiKey,body}})
    const deadline=Date.now()+timeout
    result=await send(timeout)
    // Only retry explicit gateway failures within the original request budget.
    if([502,503,504].includes(result.status) && deadline-Date.now()>20000){
      console.warn('Model gateway retry',result.status)
      await new Promise(resolve=>setTimeout(resolve,1000))
      result=await send(Math.max(1,deadline-Date.now()))
    }
  }catch(e){
    const code=(e as NodeJS.ErrnoException)?.code
    if(code==='ABORT_ERR'||code==='ETIMEDOUT')throw new UserError('模型响应超时，请稍后重试')
    if(code==='ENOTFOUND'||code==='EAI_AGAIN')throw new UserError('模型接口域名解析失败，请检查地址')
    throw new UserError('无法连接模型服务，请检查接口地址、HTTPS 证书和网络')
  }
  const {status}=result
  // Never expose provider response bodies, request headers or credentials.
  if(status!==200){
    console.warn('Model response status',status)
    const reason:Record<number,string>={
      400:'模型不接受当前请求，请检查模型名称和多图输入支持',
      401:'模型鉴权失败，请检查 API 密钥',403:'没有访问该模型的权限',
      402:'模型账户额度不足',404:'找不到模型接口或模型，请检查地址和模型名称',
      413:'模型请求过大',422:'模型不支持当前输入格式',429:'模型调用频率或额度受限',
    }
    throw new UserError((reason[status]||'模型服务未能处理请求')+'（HTTP '+status+'）')
  }
  let response
  try{response=JSON.parse(result.body.toString())}
  catch{throw new UserError('模型未返回 JSON，请确认接口地址及协议')}
  const choice=response?.choices?.[0]
  if(choice?.finish_reason==='length')throw new UserError('模型输出被截断，请检查模型的输出长度限制')
  const text=choice?.message?.content
  if(typeof text!=='string' || !text.trim())throw new UserError('模型没有返回有效文本，请检查 Chat Completions 兼容性')
  return text.trim()
}

export async function testModel(settings:Settings){
  const images=await Promise.all(['#0000ff','#ff0000'].map(background=>
    sharp({create:{width:128,height:128,channels:3,background}}).jpeg().toBuffer()))
  const text=await complete(settings,'仅回答图片颜色。','按顺序回答两张图片的颜色，用英文逗号分隔，格式如 green,yellow。',images,16000)
  if(!/^blue[,，]\s*red[.]?$/i.test(text)) throw new UserError('已连接，但未正确识别两张图片。请检查模型是否支持多图输入')
}
