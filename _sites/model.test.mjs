import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('modelo só preenche autor e coleção e sugestões refletem o acervo',()=>{
  const html=readFileSync(new URL('migrar.html',import.meta.url),'utf8')
  const fields={}
  const $=key=>fields[key]??={focus(){},setAttribute(){},value:'',replaceChildren(...items){this.options=items;this.value=''},add(item){this.options.push(item)}}
  class Option {constructor(label,value){Object.assign(this,{label,value})}}
  const prepare=runInNewContext(html.slice(html.indexOf('function prepareBookForm'),html.indexOf('const showForm='))+';prepareBookForm',{$,Option,document:{createElement:()=>({style:{},append(){}})}})
  const books=[{id:5,title:'Volume 2',author:'Ana',series:'Lua'},{id:7,title:'Volume 1',author:'Ana',series:'Sol',rating:5,cover:'foto',borrowerName:'Exemplo'}]
  prepare([],true)
  assert.equal($('#modelBox').hidden,false)
  prepare(books,true)
  assert.equal($('#authorChoices').options.length,1)
  assert.equal($('#seriesChoices').options.length,2)
  const results=$('#modelResults'), search=$('#modelSearch')
  assert.equal($('#modelPanel').hidden,true)
  assert.equal($('#modelBox').hidden,false)
  search.onfocus()
  assert.equal($('#modelPanel').hidden,false)
  assert.equal(results.options[0].textContent,'Volume 1')
  for (const [term,count] of [['inexistente',0],['ÁNA',2],['lua',1],['sol 1',1]]) {
    search.value=term
    search.oninput()
    assert.equal(results.options.length,count)
  }
  $('#title').value='Novo'
  $('#cover').value='Minha foto'
  results.options[0].onclick()
  assert.equal($('#modelPanel').hidden,true)
  assert.equal(search.value,'')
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

test('atalho da edição cria ficha limpa e preserva o original',()=>{
  const html=readFileSync(new URL('migrar.html',import.meta.url),'utf8')
  const book=Object.freeze({id:7,title:'Primeiro',author:'Ana',series:'Lua',rating:4,readStatus:'lido',loanStatus:'emprestado',borrowerName:'Exemplo'})
  const ui={}
  const $=key=>ui[key]??={value:'',classList:{add(){}},removeAttribute(){},addEventListener(){},focus(){this.focused=true}}
  const initial={title:'Primeiro',author:'Ana',series:'Lua',rating:'4',read:'lido',loan:'emprestado',borrower:'Exemplo'}
  for(const [key,value] of Object.entries(initial)) $('#'+key).value=value
  $('#cover').files=[]
  $('#form').reset=()=>{for(const key in initial) $('#'+key).value=''}
  const ctx={$,editing:7,data:[book],oldCover:'capa',toggleBorrower(){},confirm:()=>false}
  runInNewContext(html.slice(html.indexOf('function updateSeriesShortcut'),html.indexOf("$('#cancel').onclick"))+';function showForm(){updateSeriesShortcut()}',ctx)
  ctx.updateSeriesShortcut()
  assert.equal($('#sameSeries').hidden,false)
  $('#title').value='Rascunho'
  $('#sameSeries').onclick()
  assert.equal(ctx.editing,7)
  assert.equal($('#title').value,'Rascunho')
  $('#title').value=book.title
  $('#sameSeries').onclick()
  assert.equal(ctx.editing,null)
  assert.equal(ctx.oldCover,'')
  assert.equal($('#sameSeries').hidden,true)
  assert.equal($('#title').focused,true)
  assert.equal($('#author').value,'Ana')
  assert.equal($('#series').value,'Lua')
  for(const k of ['title','rating','read','loan','borrower']) assert.equal($('#'+k).value,'')
})
