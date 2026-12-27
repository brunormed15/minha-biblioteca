if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(()=>console.warn('Falha ao registrar o aplicativo.'))
}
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
  $('#upload').onclick = action(async()=>{
    const file = $('#file').files[0]
    if (!file) throw Error('Escolha o backup JSON.')
    const books = JSON.parse(await file.text())
    if (!Array.isArray(books) || !books.length) {
      throw Error('Confira o total de livros no backup.')
    }
    let covers = 0
    for (const book of books) {
      if (!book.cover) continue
      if (!/^data:image\/(jpeg|png|gif|webp);base64,/.test(book.cover)) {
        throw Error('Capa ausente ou inválida em '+book.title)
      }
      const image = new Image()
      image.src = book.cover
      try { await image.decode() } catch { throw Error('Capa ilegível em '+book.title) }
      covers++
    }
    if (!confirm(books.length+' livros e '+covers+' capas. Restaurar e verificar sem substituir registros?\n\n'+books.map(b=>b.title).join('\n'))) return
    await restore(books,false)
    await render()
    alert(books.length+' livros verificados com as capas. Guarde o arquivo e a cópia do tablet.')
  })
}
