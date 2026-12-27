import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('transferência verifica aba, origem e quantidade', async()=>{
  const ui={}, source={postMessage(){}}, received=[]
  let listener
  const context={
    $:id=>ui[id]??={},
    data:[], document:{documentElement:{hasAttribute:()=>true}},
    window:{open:()=>source,addEventListener:(type,fn)=>listener=fn},
    Blob,Image:class{async decode(){}},
    record:books=>received.push(books)
  }
  await runInNewContext(readFileSync(new URL('cloud.js',import.meta.url),'utf8')+
    ';restore=async books=>record(books); async function render(){}; start()',context)
  const books=Array.from({length:24},(_,id)=>({id:id+1,title:'Livro',cover:'data:image/png;base64,AAAA'}))
  const event={source,origin:'https://brunormed15.github.io',data:{type:'bruno-copia-24',books}}
  ui['#direct'].onclick()
  await listener({...event,source:{}})
  await listener({...event,origin:'https://example.org'})
  await listener({...event,data:{...event.data,books:books.slice(1)}})
  assert.equal(received.length,0)
  ui['#direct'].onclick()
  await listener(event)
  await listener(event)
  assert.deepEqual(received,[books])
})
