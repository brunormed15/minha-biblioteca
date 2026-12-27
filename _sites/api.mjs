function reply(value, status = 200) {
  return Response.json(value, {status, headers: {'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
}

function valid(b) {
  if (!b || typeof b.title !== 'string' || !b.title.trim()) return false
  for (const key of ['author','series','borrower','borrowerName','readStatus','loanStatus']) {
    if (b[key] != null && typeof b[key] !== 'string') return false
  }
  const rating = Number(b.rating ?? 0)
  return Number.isInteger(rating) && rating >= 0 && rating <= 5 &&
    (!b.cover || (typeof b.cover === 'string' &&
      /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(b.cover)))
}

export async function api(req, {DB, BUCKET}) {
  const url = new URL(req.url)
  const owner = req.headers.get('oai-authenticated-user-id')
  if (!owner) return reply('Entre com sua conta do ChatGPT.',401)
  if (req.method !== 'GET' && (req.headers.get('Origin') !== url.origin || req.headers.get('X-Library') !== '1')) return reply('Origem inválida',403)
  const route = url.pathname.match(/^\/api\/books(?:\/([1-9]\d*))?$/)
  if (!route) return reply('Rota inválida',404)
  const id = Number(route[1] || 0)
  if (!Number.isSafeInteger(id)) return reply('ID inválido',400)
  const method = req.method
  const conflict = () => reply('Conflito. Atualize a biblioteca e confira os dados.',409)
  if (method === 'GET') {
    if (!id) {
      const {results} = await DB.prepare('SELECT id,revision FROM books WHERE owner=? ORDER BY id').bind(owner).all()
      return reply(results)
    }
    const row = await DB.prepare('SELECT * FROM books WHERE id=? AND owner=?').bind(id,owner).first()
    if (row?.cover_key) {
      const cover = await BUCKET.get(row.cover_key)
      if (!cover) return reply('Capa indisponível. Backup interrompido.',503)
      const book = JSON.parse(row.body)
      book.cover = await cover.text()
      return reply({book:{...book,id},revision:row.revision})
    }
    return row ? reply({book:{...JSON.parse(row.body),id},revision:row.revision}) : reply('Livro ausente',404)
  }
  const version = req.headers.get('If-Match') || ''
  const prior = id && await DB.prepare('SELECT cover_key FROM books WHERE id=? AND revision=? AND owner=?').bind(id,version,owner).first()
  if (id && !prior) return conflict()
  async function cleanup(key) {
    if (key) await BUCKET.delete(key).catch(()=>console.warn('Limpeza de capa pendente'))
  }
  if (id && method === 'DELETE') {
    const result = await DB.prepare('DELETE FROM books WHERE id=? AND revision=? AND owner=?').bind(id,version,owner).run()
    if (result.meta.changes) await cleanup(prior.cover_key)
    return result.meta.changes ? reply(true) : conflict()
  }
  if (method !== (id ? 'PUT' : 'POST')) return reply('Método inválido',405)
  if (!req.headers.get('content-type')?.startsWith('application/json')) return reply('Envie JSON',415)
  if (+req.headers.get('content-length') > 1800000) return reply('Livro ou capa muito grande',413)
  const bytes = await req.arrayBuffer()
  if (bytes.byteLength > 1800000) return reply('Livro ou capa muito grande',413)
  let book
  try { book = JSON.parse(new TextDecoder().decode(bytes)) } catch { return reply('JSON inválido',400) }
  if (!valid(book) || (book.id != null && (!Number.isSafeInteger(book.id) || book.id <= 0 || (id && id !== book.id)))) {
    return reply('Confira título, nota, ID e formato da capa.',400)
  }
  const revision = crypto.randomUUID()
  const key = book.cover ? 'covers/'+revision : null
  if (key) {
    await BUCKET.put(key,book.cover)
    book.cover = null
  }
  const body = JSON.stringify(book)
  const result = id
    ? await DB.prepare('UPDATE books SET body=?,revision=?,cover_key=? WHERE id=? AND revision=? AND owner=?').bind(body,revision,key,id,version,owner).run()
    : await DB.prepare('INSERT INTO books(id,body,revision,cover_key,owner) VALUES(?,?,?,?,?) ON CONFLICT(id) DO NOTHING').bind(book.id ?? null,body,revision,key,owner).run()
  await cleanup(result.meta.changes ? prior?.cover_key : key)
  return result.meta.changes ? reply({id:id || result.meta.last_row_id,revision},id ? 200 : 201) : conflict()
}

export default {
  async fetch(req,env) {
    const path = new URL(req.url).pathname
    const asset = assets[path === '/favicon.ico' ? '/icons/books-192.png' : path]
    if (asset && ['GET','HEAD'].includes(req.method)) {
      const bytes = Uint8Array.from(atob(asset),c=>c.charCodeAt(0))
      return new Response(req.method==='HEAD' ? null : bytes, {headers:{
        'Content-Type':path.endsWith('.js')?'text/javascript;charset=utf-8':path.endsWith('.webmanifest')?'application/manifest+json':'image/png',
        'Cache-Control':path.endsWith('.js')?'private, no-cache':'private, max-age=3600'
      }})
    }
    if (path==='/' && req.method==='GET') {
      return new Response(page,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer'}})
    }
    try { return await api(req,env) }
    catch { return reply('Falha ao acessar o acervo. Confira a conexão e tente novamente.',503) }
  }
}
