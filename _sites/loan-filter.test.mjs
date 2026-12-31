import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

test('empréstimo combina com coleção e aceita todos os livros nas duas telas',()=>{
  const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
  const html=read('migrar.html'), api=read('api.mjs')
  const data=[true,false,true].map((loan,id)=>({id,title:'Livro',author:'Ana',series:id===2?'B':'A',loan,loanStatus:loan?'emprestado':'nao_emprestado'}))
  const owner=html.slice(html.indexOf('function draw(){')+'function draw(){'.length,html.indexOf('let cmp='))+'list'
  const visitor=api.slice(api.indexOf('for(const b of books){'),api.indexOf("const card=document.createElement('article')"))+'list.push(b)}'
  for(const [status,series,expected] of [[true,'',[0,2]],[false,'',[1]],[true,'A',[0]],[null,'',[0,1,2]]]){
    const fields={filterLoan:status===null?'':status?'emprestado':'nao_emprestado',filterSeries:series,loan:status===null?'':String(status),series}
    const el=id=>({value:fields[id]||''})
    const result=runInNewContext(owner,{data,$:key=>el(key.slice(1))})
    const list=[]
    runInNewContext(visitor,{books:data,el,fold:s=>s,list})
    for(const rows of [result,list])assert.deepEqual(Array.from(rows,b=>b.id),expected)
  }
  assert.match(html,/clear'\)\.onclick=.*'filterLoan'/)
  assert.match(api,/const fields=.*'loan'.*map\(el\)/)
})
