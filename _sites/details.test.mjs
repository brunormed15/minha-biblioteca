import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('detalhes abrem pela capa, preservam a miniatura e fecham',()=>{
  const element=()=>({
    children:[],parts:{},append(...items){this.children.push(...items)},
    querySelector(key){return this.parts[key]??=element()},
    setAttribute(){},removeAttribute(){},cloneNode(){return element()},
    showModal(){this.open=true},close(){this.open=false;this.onclose()},remove(){this.removed=true}
  })
  const document={createElement:element,head:element(),body:element()}
  const ctx={document}
  runInNewContext(readFileSync(new URL('details.js',import.meta.url),'utf8'),ctx)
  for(const book of [{loan:true,read:true},{loanStatus:'nao_emprestado',readStatus:'lido'}]){
    const cover=element()
    const btn=ctx.bookCover({...book,title:'Livro',author:'Autor',series:'Série',rating:4,borrowerName:'Teste'},cover)
    btn.onclick()
    const dialog=document.body.children.at(-1)
    assert.ok(dialog.open)
    assert.equal(dialog.parts.h2.textContent,'Livro')
    assert.notEqual(dialog.parts['.detail-art'].children[0],cover)
    const data=dialog.parts.dl.children.map(x=>x.textContent)
    assert.equal(data.includes('Teste'),!!book.loan)
    assert.ok(data.includes('Lido') && data.includes('Autor') && data.includes('Série'))
    dialog.parts.button.onclick()
    assert.ok(dialog.removed)
  }
})
