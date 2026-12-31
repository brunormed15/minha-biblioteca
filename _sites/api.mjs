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

function isEditor(req,env) {
  return Boolean(env.LIBRARY_OWNER_ID && req.headers.get('oai-authenticated-user-id') === env.LIBRARY_OWNER_ID)
}

// Only the fields below may leave the owner's private collection.
async function catalogue(url, {DB, BUCKET, LIBRARY_OWNER_ID:owner}) {
  if (!owner) return reply('Acervo indisponível',503)
  if (url.pathname === '/api/catalogue') {
    const {results} = await DB.prepare('SELECT id,body,cover_key FROM books WHERE owner=? ORDER BY id').bind(owner).all()
    return reply(results.map(row=>{
      const b=JSON.parse(row.body)
      const loan=b.loanStatus ? b.loanStatus==='emprestado' : b.loan==='Sim'
      const borrowerName=(b.borrowerName ?? b.borrower ?? '').trim()
      return {title:b.title,author:b.author||'',series:b.series||'',rating:Number(b.rating)||0,
        read:b.readStatus ? b.readStatus==='lido' : b.read==='Sim',
        loan, ...(loan && borrowerName ? {borrowerName} : {}),
        cover:row.cover_key ? '/api/catalogue/'+row.id+'/cover' : null}
    }))
  }
  const match=url.pathname.match(/^\/api\/catalogue\/([1-9]\d*)\/cover$/)
  if (!match || !Number.isSafeInteger(Number(match[1]))) return reply('Capa ausente',404)
  const row=await DB.prepare('SELECT cover_key FROM books WHERE owner=? AND id=?').bind(owner,Number(match[1])).first()
  const file=row?.cover_key && await BUCKET.get(row.cover_key)
  if (!file) return reply('Capa ausente',404)
  const image=(await file.text()).match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([a-zA-Z0-9+/]+=*)$/)
  if (!image) return reply('Capa inválida',404)
  return new Response(Uint8Array.from(atob(image[2]),c=>c.charCodeAt(0)),{headers:{
    'Content-Type':image[1],'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'
  }})
}

function visitorPage(path) {
  const style=page.slice(page.indexOf('<style>'),page.indexOf('</style>')+8)
  return `<!doctype html><html lang="pt-BR"><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link rel="manifest" href="${path==='/'?'/app.webmanifest':'/catalogo.webmanifest'}" >
  <link rel="icon" sizes="192x192" href="/icons/bruno-b-192.png">
  <link rel="apple-touch-icon" sizes="180x180" href="/icons/bruno-b-180.png">
  <meta name="theme-color" content="#113e37">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-title" content="Biblioteca do Bruno">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="robots" content="noindex,nofollow"><meta property="og:title" content="Biblioteca do Bruno"><meta property="og:site_name" content="Biblioteca do Bruno"><meta name="application-name" content="Biblioteca do Bruno"><title>Biblioteca do Bruno</title>
  ${style}<script src="/details.js"></script><header><small>CATÁLOGO</small><h1>Biblioteca do Bruno</h1>
  <button id="install-catalogue" type="button" hidden style="margin:0 16px 12px 0">Instalar app Biblioteca do Bruno</button>
  <script>
  (() => {
    const button = document.getElementById('install-catalogue')
    if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js',{scope:'/'}).catch(()=>console.warn('Registro indisponível'))
    if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return
    window.addEventListener('beforeinstallprompt',event=>{
      event.preventDefault()
      button.hidden=false
      button.onclick=()=>{
        button.hidden=true
        button.onclick=null
        event.prompt()
      }
    })
    window.addEventListener('appinstalled',()=>{button.hidden=true})
  })()
  </script>
  <a href="/signin-with-chatgpt" target="_top">Acesso do Bruno</a></header>
  <main><section class="panel"><h2>Livros <span class="muted" id="count"></span></h2>
  <input class="search" id="search" type="search" aria-label="Buscar livros" placeholder="Buscar por título, autor ou coleção">
  <div class="tools"><select id="author" aria-label="Autor"><option value="">Todos os autores</option></select>
  <select id="series" aria-label="Coleção"><option value="">Todas as coleções</option></select>
  <select id="rating" aria-label="Nota"><option value="">Todas as notas</option></select>
  <select id="loan" aria-label="Empréstimo"><option value="">Empréstimo: todos</option><option value="true">Emprestado</option><option value="false">Não emprestado</option></select>
  <button id="clear" class="secondary">Limpar filtros</button></div>
  <p id="status" role="status">Carregando livros…</p><div id="books" class="books"></div></section></main>
  <script>
  const el=id=>document.getElementById(id)
  const message=el('status')
  const fold=s=>s.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').toLowerCase()
  function line(card,text,style){
    const p=document.createElement('p')
    p.textContent=text
    p.className=style
    card.append(p)
  }
  function show(books){
    const bySeries = new Intl.Collator('pt-BR',{sensitivity:'base'})
    const byTitle = new Intl.Collator('pt-BR',{sensitivity:'base',numeric:true})
    books.sort((a,b)=>bySeries.compare(a.series||'',b.series||'') || byTitle.compare(a.title,b.title))
    for(const key of ['author','series','rating']){
      const options=[...new Set(books.map(b=>b[key]).filter(x=>x!==''))].sort()
      for(const x of options) el(key).add(new Option(key==='rating'?x+' / 5':x,x))
    }
    function draw(){
      const list=el('books')
      list.replaceChildren()
      for(const b of books){
        if(!fold([b.title,b.author,b.series].join(' ')).includes(fold(el('search').value.trim())))continue
        if(['author','series','rating','loan'].some(k=>el(k).value && el(k).value!==String(b[k])))continue
        const card=document.createElement('article')
        card.className='book'
        if(b.cover){
          const img=new Image()
          img.loading='lazy'
          img.alt='Capa de '+b.title
          img.className='cover'
          img.src=b.cover
          card.append(bookCover(b,img))
        }
        const info=document.createElement('div')
        info.className='info'
        const title=document.createElement('h3')
        title.textContent=b.title
        info.append(title)
        if(b.author)line(info,b.author,'muted')
        if(b.series)line(info,'Coleção: '+b.series,'muted')
        line(info,b.rating?'★'.repeat(b.rating)+' '+b.rating+'/5':'Sem nota','stars')
        line(info,(b.read?'Lido':'Não lido')+' · '+(b.loan?'Emprestado':'Na estante'),'state')
        if(b.loan && b.borrowerName) line(info,'Emprestado para: '+b.borrowerName,'state')
        card.append(info)
        list.append(card)
      }
      el('count').textContent=list.childElementCount+' de '+books.length
      message.textContent=list.childElementCount?'':'Nenhum livro encontrado.'
    }
    const fields=['search','author','series','rating','loan'].map(el)
    fields.forEach(field=>field.oninput=draw)
    el('clear').onclick=()=>{fields.forEach(field=>field.value='');draw()}
    draw()
  }
  fetch('/api/catalogue',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error();return r.json()}).then(show).catch(()=>message.textContent='Não foi possível abrir o catálogo. Atualize a página.')
  </script></html>`
}

export async function api(req, env) {
  const {DB, BUCKET}=env
  const url = new URL(req.url)
  if (url.pathname==='/api/catalogue' || url.pathname.startsWith('/api/catalogue/')) {
    return req.method==='GET' ? catalogue(url,env) : reply('Somente consulta',405)
  }
  const owner = req.headers.get('oai-authenticated-user-id')
  if (!owner) return reply('Entre com sua conta do ChatGPT.',401)
  if (!isEditor(req,env)) return reply('Acesso restrito ao Bruno',403)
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
    const aliases = {'/favicon.ico':'/icons/bruno-b-192.png','/apple-touch-icon.png':'/icons/bruno-b-180.png','/apple-touch-icon-precomposed.png':'/icons/bruno-b-180.png'}
    const asset = assets[aliases[path] || path]
    if (asset && ['GET','HEAD'].includes(req.method)) {
      const bytes = Uint8Array.from(atob(asset),c=>c.charCodeAt(0))
      return new Response(req.method==='HEAD' ? null : bytes, {headers:{
        'Content-Type':path.endsWith('.js')?'text/javascript;charset=utf-8':path.endsWith('.webmanifest')?'application/manifest+json':'image/png',
        'Cache-Control':(path.endsWith('.js') || path.endsWith('.webmanifest'))?'private, no-cache':'private, max-age=3600'
      }})
    }
    if ((path==='/' || path==='/catalogo') && req.method==='GET') {
      const html = path==='/' && isEditor(req,env) ? page : visitorPage(path)
      return new Response(html,{headers:{'Content-Type':'text/html;charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Frame-Options':'DENY','Vary':'Cookie'}})
    }
    try { return await api(req,env) }
    catch { return reply('Falha ao acessar o acervo. Confira a conexão e tente novamente.',503) }
  }
}
