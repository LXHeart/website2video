import {lookup} from 'node:dns/promises'
import {request as http} from 'node:http'
import {request as https} from 'node:https'
import {isIP} from 'node:net'
import {createRequire} from 'node:module'
import ipaddr from 'ipaddr.js'
import maxmind from 'maxmind'
import {Rejection, UserError} from './contract.js'

const regions = await maxmind.open(createRequire(import.meta.url).resolve(
  '@ip-location-db/geo-whois-asn-country-mmdb/geo-whois-asn-country.mmdb'))

export function checkAddress(address:string, domestic:boolean) {
  const ip = ipaddr.process(address)
  if (ip.range() !== 'unicast' || (ip.kind()==='ipv6' && !ip.match(ipaddr.parse('2000::'),3)))
    throw new Rejection('网络安全','不支持非公网地址')
  const region = regions.get(address) as {country_code?:string}|null
  if (domestic && region?.country_code !== 'CN')
    throw new Rejection('地域限制','仅支持可以确认在中国大陆的站点')
}

export function siteURL(raw:string, blacklist:string[], whitelist:string[]=[]) {
  let url:URL
  try { url = new URL(raw) } catch { throw new UserError('请输入完整的网址') }
  const host = url.hostname.toLowerCase()
  if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.port ||
      isIP(host) || host.includes(':') || host.endsWith('.') || !host.includes('.') ||
      /\.(?:localhost|internal|local|test|onion|invalid)$/.test(host))
    throw new Rejection('网络安全','仅允许访问标准端口的公开网站域名')
  url.hash=''
  if (whitelist.includes(host)) return url
  if (/(^|\.)(?:gov|mil)(\.|$)|\.政务$|\.xn--zfr164b$/.test(host))
    throw new Rejection('政务','不支持政务或军事网站')
  if (blacklist.some(item=>host===item || host.endsWith('.'+item)))
    throw new Rejection('黑名单','该域名已被管理员限制')
  return url
}

// Validate the complete DNS answer and pin this connection to a checked address.
// No automatic redirects, no ambient cookies, no inherited proxy credentials.
export async function download(url:URL, opts:{
  limit:number; timeout:number; allowOverseas?:boolean; model?:{key:string;body:string}
}) {
  const {model,limit,timeout}=opts
  const local = !!model && process.env.ALLOW_LOCAL_MODEL==='1' &&
    ['localhost','127.0.0.1'].includes(url.hostname)
  if (model && !local && url.protocol!=='https:') throw new Error('HTTPS required')
  const signal=AbortSignal.timeout(timeout)
  const addresses = local ? [{address:'127.0.0.1', family:4}] :
    await Promise.race([lookup(url.hostname,{all:true}), new Promise<never>((_,reject)=>
      signal.addEventListener('abort',()=>reject(new Error('DNS timeout')),{once:true}))])
  if (!local) for (const {address} of addresses) checkAddress(address,!model && !opts.allowOverseas)
  const {address,family}=addresses.find(x=>x.family===4) ?? addresses[0]
  return await new Promise<{status:number;type:string;body:Buffer;location?:string}>((resolve,reject)=>{
    const request = url.protocol==='https:' ? https : http
    const req=request(url,{
      agent:false, signal, family,
      lookup:(_host,_opts,cb)=>cb(null,address,family),
      method:model?'POST':'GET',
      headers:model ? {'Content-Type':'application/json',Authorization:'Bearer '+model.key} :
        {'User-Agent':'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/132.0.0.0 Safari/537.36',
          'Accept':'*/*','Accept-Language':'zh-CN,zh;q=0.9','Accept-Encoding':'identity'}
    },res=>{
      const chunks:Buffer[]=[]
      let size=0
      res.on('error',reject)
      res.on('data',(chunk:Buffer)=>{
        size+=chunk.length
        if(size>limit) res.destroy(new Error('Response too large'))
        else chunks.push(chunk)
      })
      res.on('end',()=> resolve({status:res.statusCode??0, type:res.headers['content-type']||'',
        body:Buffer.concat(chunks),location:res.headers.location}))
    })
    req.on('error',reject)
    req.end(model?.body)
  })
}
