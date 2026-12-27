import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {api} from './api.mjs'

test('migração retomável, backup e CRUD protegido',async()=>{
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('drizzle/0000_books.sql',import.meta.url),'utf8'))
  const DB = {prepare(sql){
    const stmt=db.prepare(sql)
    return {all:()=>({results:stmt.all()}),bind:(...args)=>({
      all:()=>({results:stmt.all(...args)}),first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})
    })}
  }}
  const store=new Map()
  const BUCKET={
    async get(key){return store.has(key)?new Response(store.get(key)):null},
    async put(key,value){store.set(key,value)},
    async delete(key){store.delete(key)}
  }
  const key=crypto.randomUUID()
  const fetch=(path,options,user=key)=>api(new Request('https://example.org'+path,options && {...options,headers:{...options.headers,Origin:'https://example.org','oai-authenticated-user-id':user}}),{DB,BUCKET})
  assert.equal((await fetch('/api/books',{method:'POST'})).status,403)
  assert.equal((await fetch('/api/books')).status,401)
  const script=readFileSync(new URL('cloud.js',import.meta.url),'utf8')
  const html=readFileSync(new URL('migrar.html',import.meta.url),'utf8')
  new Function(script+html.split('<script>')[1].split('</script>')[0])
  const {restore,snapshot,save,erase}=new Function('fetch','document','key',script+
    ';return {restore,snapshot,save,erase}')(fetch,{documentElement:{hasAttribute:()=>true}},key)
  const books=Array.from({length:24},(_,i)=>({title:'Livro '+i,id:i+1,cover:'data:image/jpeg;base64,/9j/',read:'Sim'}))
  await assert.rejects(restore(books.slice(1),true))
  await restore(books.slice(0,7),false)
  await restore(books,true)
  await restore(books,true)
  assert.deepEqual(await snapshot(true),books)
  assert.equal(store.size,24)
  assert.equal((await fetch('/api/books/1',{},'outro')).status,404)
  assert.deepEqual(await (await fetch('/api/books',{},'outro')).json(),[])
  await assert.rejects(save({title:'',rating:7}))
  await save({...books[0],title:'Outro'})
  await assert.rejects(erase(1))
  await assert.rejects(restore(books,true))
  assert.equal((await snapshot(true))[0].title,'Outro')
  await erase(1)
  assert.equal(store.size,23)
  await save({title:'Novo'})
  assert.equal((await snapshot()).at(-1).id,25)
})
