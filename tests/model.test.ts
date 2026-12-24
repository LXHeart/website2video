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
