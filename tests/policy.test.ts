import test from 'node:test'
import assert from 'node:assert/strict'
import {checkAddress,siteURL} from '../src/network.js'
import {screen,type Source} from '../src/capture.js'
import {checkEvidence} from '../src/director.js'
import {Rejection} from '../src/contract.js'

test('reject unsafe, overseas and disallowed destinations',()=>{
  for (const ip of ['127.0.0.1','169.254.169.254','10.0.0.2','::1','::ffff:192.168.0.1','8.8.8.8'])
    assert.throws(()=>checkAddress(ip,true),Rejection)
  assert.doesNotThrow(()=>checkAddress('223.5.5.5',true))
  for(const host of ['www.gov.cn','测试.政务','sub.blocked.cn','localhost','example.cn:9090','127.0.0.1'])
    assert.throws(()=>siteURL('https://'+host,['blocked.cn']),Rejection)
  assert.throws(()=>screen('在线博彩'),Rejection)
})
test('require product evidence to come from the cited source',()=>{
  const page:Source={title:'产品页',text:'支持多人编辑\n导出 PDF',description:'',headings:[],buttons:[],
    colors:[],fonts:[],url:'https://example.cn/',shots:[0]}
  const claim={feature:'多人编辑',page:0,quote:'支持多人编辑'}
  assert.equal(checkEvidence([page],[claim]),true)
  assert.equal(checkEvidence([page],[{...claim,page:1}]),false)
  assert.equal(checkEvidence([page],[{...claim,quote:'百万用户'}]),false)
})
