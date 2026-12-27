const remote = document.documentElement.hasAttribute('data-cloud')

let revisions = new Map()

async function request(method, id, book) {
  const headers = {'X-Library':'1','Content-Type':'application/json'}
  if (id && method !== 'GET') headers['If-Match'] = revisions.get(id) || ''
  const res = await fetch('/api/books'+(id ? '/'+id : ''), {
    method,headers,body:JSON.stringify(book),redirect:'error',cache:'no-store'
  })
  const value = await res.json()
  if (!res.ok) throw Error(value)
  return value
}

async function snapshot(track=false) {
  const list = await request('GET')
  const books = []
  for (let i=0;i<list.length;i+=6) {
    books.push(...await Promise.all(list.slice(i,i+6).map(async ({id,revision})=>{
    const row = await request('GET',id)
    if (revision !== row.revision) throw Error('Acervo alterado durante a leitura.')
    return row.book
    })))
  }
  if (JSON.stringify(list) !== JSON.stringify(await request('GET'))) throw Error('Acervo alterado. Tente novamente.')
  if (track) revisions = new Map(list.map(r=>[r.id,r.revision]))
  return books
}

async function all() {
  if (!remote) return localBooks()
  return snapshot(true)
}
const save = b => request(b.id ? 'PUT':'POST',b.id,b)
const erase = id => request('DELETE',id)

async function backup() {
  const books = remote ? await snapshot() : await localBooks()
  for (const b of books) {
    if (b.cover instanceof Blob) b.cover = await new Promise((resolve,reject)=>{
      const reader = new FileReader()
      reader.onload = ()=>resolve(reader.result)
      reader.onerror = ()=>reject(reader.error)
      reader.readAsDataURL(b.cover)
    })
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([JSON.stringify(books)],{type:'application/json'}))
  a.download = 'biblioteca-'+books.length+'-'+Date.now()+'.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}

async function restore(books, initial) {
  if (!Array.isArray(books) || !books.length || (initial && books.length !== 24) ||
      books.some(b=>!Number.isSafeInteger(b?.id) || b.id <= 0) ||
      new Set(books.map(b=>b.id)).size !== books.length) throw Error('Confira a quantidade e os IDs do backup.')
  const expected = [...books].sort((a,b)=>a.id-b.id)
  const existing = await snapshot()
  const missing = new Map(expected.map(b=>[b.id,b]))
  for (const b of existing) {
    if (JSON.stringify(missing.get(b.id)) !== JSON.stringify(b)) throw Error('Dados diferentes na nuvem. Nenhum livro foi substituído.')
    missing.delete(b.id)
  }
  for (const b of missing.values()) await request('POST',null,b)
  if (JSON.stringify(await snapshot()) !== JSON.stringify(expected)) throw Error('Verificação incompleta. Guarde o backup.')
}

function action(fn) {
  return async event=>{
    const button = event.currentTarget
    button.disabled = true
    try { await fn() } catch (e) { alert(e.message) }
    finally { button.disabled = false }
  }
}

async function start() {
  $('#backup').onclick = action(backup)
  await render()
  $('#cloud').hidden = false
  const status = $('#progress'), direct = $('#direct')
  $('#transfer').hidden = data.length >= 24
  let source
  direct.onclick = () => {
    source = window.open('https://brunormed15.github.io/minha-biblioteca/transferir.html','_blank')
    status.textContent = source ? 'Confira as capas e confirme a cópia na aba aberta.' : 'Permita abrir a aba da biblioteca original no Chrome.'
  }
  window.addEventListener('message', async event => {
    if (!source || event.source !== source || event.origin !== 'https://brunormed15.github.io' ||
        event.data?.type !== 'bruno-copia-24') return
    const books = event.data.books
    source.postMessage('bruno-recebido',event.origin)
    source = null
    direct.disabled = true
    $('#upload').disabled = true
    status.textContent = 'Conferindo 24 livros e capas… Mantenha esta página aberta.'
    try {
      if (!Array.isArray(books) || books.length !== 24) throw Error('A cópia exige 24 livros.')
      for (const b of books) {
        if (!b?.title?.trim() || !/^data:image\/(png|jpeg|gif|webp);base64,/.test(b.cover) ||
            new Blob([JSON.stringify(b)]).size > 1800000) throw Error('Confira o título e a capa de '+b?.title)
        const img = new Image()
        img.src = b.cover
        await img.decode()
      }
      status.textContent = 'Copiando e comparando cada livro com o original…'
      await restore(books,true)
      await render()
      direct.hidden = true
      status.textContent = '24 livros e 24 capas verificados na nuvem. A cópia do tablet foi preservada.'
    } catch(e) {
      status.textContent = 'Verificação incompleta. '+e.message+' A cópia do tablet continua intacta.'
    } finally {
      direct.disabled = false
      $('#upload').disabled = false
    }
  })
  $('#upload').onclick = action(async()=>{
    const file = $('#file').files[0]
    if (!file) throw Error('Escolha o backup JSON.')
    const books = JSON.parse(await file.text())
    const initial = $('#initial').checked
    if (!Array.isArray(books) || !books.length || (initial && books.length !== 24)) {
      throw Error('Confira o total de livros no backup. A migração inicial exige 24.')
    }
    let covers = 0
    for (const book of books) {
      if (!book.cover && !initial) continue
      if (!/^data:image\/(jpeg|png|gif|webp);base64,/.test(book.cover)) {
        throw Error('Capa ausente ou inválida em '+book.title)
      }
      const image = new Image()
      image.src = book.cover
      try { await image.decode() } catch { throw Error('Capa ilegível em '+book.title) }
      covers++
    }
    if (!confirm(books.length+' livros e '+covers+' capas. Importar e verificar sem substituir registros?\n\n'+books.map(b=>b.title).join('\n'))) return
    await restore(books,initial)
    await render()
    alert(books.length+' livros verificados com as capas. Guarde o arquivo e a cópia do tablet.')
  })
}
