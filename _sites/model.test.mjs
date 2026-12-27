import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('modelo só preenche autor e coleção e sugestões refletem o acervo',()=>{
  const html=readFileSync(new URL('migrar.html',import.meta.url),'utf8')
  const fields={}
  const $=key=>fields[key]??={value:'',replaceChildren(...items){this.options=items;this.value=''},add(item){this.options.push(item)}}
  class Option {constructor(label,value){Object.assign(this,{label,value})}}
  const prepare=runInNewContext(html.slice(html.indexOf('function prepareBookForm'),html.indexOf('const showForm='))+';prepareBookForm',{$,Option})
  const books=[{id:5,title:'Volume 2',author:'Ana',series:'Lua'},{id:7,title:'Volume 1',author:'Ana',series:'Sol',rating:5,cover:'foto',borrowerName:'Exemplo'}]
  prepare(books,true)
  assert.equal($('#authorChoices').options.length,1)
  assert.equal($('#seriesChoices').options.length,2)
  const model=$('#modelBook')
  assert.equal(model.options[1].value,'7')
  $('#title').value='Novo'
  $('#cover').value='Minha foto'
  model.value='7'
  model.onchange()
  assert.equal($('#author').value,'Ana')
  assert.equal($('#series').value,'Sol')
  assert.equal($('#title').value,'Novo')
  assert.equal($('#cover').value,'Minha foto')
  assert.equal($('#rating').value,'')
  assert.equal($('#borrower').value,'')
  prepare(books.slice(0,1),false)
  assert.equal($('#modelBox').hidden,true)
  assert.equal($('#seriesChoices').options.length,1)
  assert.equal($('#series').value,'Sol')
})
