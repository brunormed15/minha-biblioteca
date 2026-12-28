import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('coleções juntas e títulos numerados na tela inicial e no catálogo',()=>{
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
  const html=read('migrar.html'), api=read('api.mjs')
  const sort=html.match(/<select id="sort"><option value="([^"]+)"/)[1]
  assert.equal(sort,'series')
  const books=[['Minecraft','10 Z'],['Outra','1 A'],['Minecraft','2 B'],['Aventura','Z'],['Minecraft','1 A']]
    .map(([series,title],id)=>({series,title,id}))
  const list=books.slice()
  runInNewContext(html.slice(html.indexOf('let cmp='),html.indexOf('let area=')),{list,$:()=>({value:sort})})
  runInNewContext(api.slice(api.indexOf('const bySeries ='),api.indexOf("for(const key of ['author'")),{books})
  for(const result of [list,books]) assert.deepEqual(result.map(b=>b.id),[3,4,2,0,1])
})
