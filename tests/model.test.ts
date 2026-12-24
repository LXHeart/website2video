import test from 'node:test'
import assert from 'node:assert/strict'
import {chatEndpoint} from '../src/model.js'

test('accept root, v1 base and full chat URLs without duplicating path',()=>{
  for(const path of ['', '/', '/v1','/v1/','/v1/chat/completions']){
    assert.equal(chatEndpoint('https://models.example'+path),'https://models.example/v1/chat/completions')
  }
  assert.equal(chatEndpoint('https://models.example/gateway/v1'),'https://models.example/gateway/v1/chat/completions')
  assert.equal(chatEndpoint('https://models.example/custom'),'https://models.example/custom')
})

import {createServer} from 'node:http'
import {complete} from '../src/model.js'

test('retry a gateway failure once, never replay an authentication failure',async t=>{
  const previous=process.env.ALLOW_LOCAL_MODEL
  process.env.ALLOW_LOCAL_MODEL='1'
  let status=502,hits=0
  const server=createServer((req,res)=>{
    req.resume()
    res.writeHead(hits++===0?status:200)
    res.end(JSON.stringify({choices:[{message:{content:'ok'}}]}))
  })
  t.after(()=>{
    server.close()
    if(previous===undefined)delete process.env.ALLOW_LOCAL_MODEL
    else process.env.ALLOW_LOCAL_MODEL=previous
  })
  await new Promise<void>(resolve=>server.listen(0,'127.0.0.1',resolve))
  const addr=server.address()
  assert(addr && typeof addr!=='string')
  const request=()=>complete({apiUrl:'http://127.0.0.1:'+addr.port,model:'fixture',apiKey:'test'},'','',[])
  assert.equal(await request(),'ok')
  assert.equal(hits,2)
  status=401
  hits=0
  await assert.rejects(request(),/HTTP 401/)
  assert.equal(hits,1)
})
