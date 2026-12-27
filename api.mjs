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

export async function api(req, {DB, LIBRARY_TOKEN}) {
  const url = new URL(req.url)
  if (!LIBRARY_TOKEN || LIBRARY_TOKEN.length < 32) return reply('API indisponível',503)
  if (req.headers.get('Authorization') !== 'Bearer '+LIBRARY_TOKEN) return reply('Chave inválida',401)
  const route = url.pathname.match(/^\/api\/books(?:\/([1-9]\d*))?$/)
  if (!route) return reply('Rota inválida',404)
  const id = Number(route[1] || 0)
  if (!Number.isSafeInteger(id)) return reply('ID inválido',400)
  const method = req.method
  const conflict = () => reply('Conflito. Atualize a biblioteca e confira os dados.',409)
  if (method === 'GET') {
    if (!id) {
      const {results} = await DB.prepare('SELECT id,revision FROM books ORDER BY id').all()
      return reply(results)
    }
    const row = await DB.prepare('SELECT * FROM books WHERE id=?').bind(id).first()
    return row ? reply({book:{...JSON.parse(row.body),id},revision:row.revision}) : reply('Livro ausente',404)
  }
  const version = req.headers.get('If-Match') || ''
  if (id && method === 'DELETE') {
    const result = await DB.prepare('DELETE FROM books WHERE id=? AND revision=?').bind(id,version).run()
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
  const body = JSON.stringify(book)
  const result = id
    ? await DB.prepare('UPDATE books SET body=?,revision=? WHERE id=? AND revision=?').bind(body,revision,id,version).run()
    : await DB.prepare('INSERT INTO books(id,body,revision) VALUES(?,?,?) ON CONFLICT(id) DO NOTHING').bind(book.id ?? null,body,revision).run()
  return result.meta.changes ? reply({id:id || result.meta.last_row_id,revision},id ? 200 : 201) : conflict()
}
