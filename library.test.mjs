import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
import {api} from './api.mjs'

test('migração retomável, backup e CRUD protegido',async()=>{
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('schema.sql','utf8'))
  const DB = {prepare(sql){
    const stmt=db.prepare(sql)
    return {all:()=>({results:stmt.all()}),bind:(...args)=>({
      first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})
    })}
  }}
  const key=crypto.randomUUID()
  const fetch=(path,options)=>api(new Request('https://example.org'+path,options),{DB,LIBRARY_TOKEN:key})
  assert.equal((await fetch('/api/books')).status,401)
  const script=readFileSync('cloud.js','utf8')
  const html=readFileSync('migrar.html','utf8')
  new Function(script+html.split('<script>')[1].split('</script>')[0])
  const {restore,snapshot,save,erase}=new Function('fetch','document','key',script+
    ';token=key;return {restore,snapshot,save,erase}')(fetch,{documentElement:{hasAttribute:()=>true}},key)
  const books=Array.from({length:24},(_,i)=>({title:'Livro '+i,id:i+1,cover:'data:image/jpeg;base64,/9j/',read:'Sim'}))
  await assert.rejects(restore(books.slice(1),true))
  await restore(books.slice(0,7),false)
  await restore(books,true)
  await restore(books,true)
  assert.deepEqual(await snapshot(true),books)
  await assert.rejects(save({title:'',rating:7}))
  await save({...books[0],title:'Outro'})
  await assert.rejects(erase(1))
  await assert.rejects(restore(books,true))
  assert.equal((await snapshot(true))[0].title,'Outro')
  await erase(1)
  await save({title:'Novo'})
  assert.equal((await snapshot()).at(-1).id,25)
})
