function bookCover(book, cover) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'open-cover'
  button.setAttribute('aria-label', 'Ver detalhes de ' + book.title)
  button.setAttribute('aria-haspopup', 'dialog')
  button.append(cover)
  button.onclick = () => showBookDetails(book, cover)
  return button
}

function showBookDetails(book, cover) {
  const dialog = document.createElement('dialog')
  dialog.id = 'book-details'
  dialog.setAttribute('aria-labelledby', 'detail-title')
  dialog.innerHTML = `
    <div class="detail-bar"><strong>Detalhes do livro</strong>
      <button type="button" autofocus>Fechar ×</button>
    </div>
    <div class="detail-body">
      <div class="detail-art"></div>
      <section><h2 id="detail-title"></h2><dl></dl></section>
    </div>`
  dialog.querySelector('h2').textContent = book.title
  const art = cover.cloneNode(true)
  art.removeAttribute('class')
  art.removeAttribute('loading')
  dialog.querySelector('.detail-art').append(art)
  const fields = dialog.querySelector('dl')
  function field(label, value) {
    const term = document.createElement('dt')
    const description = document.createElement('dd')
    term.textContent = label
    description.textContent = value
    fields.append(term, description)
  }
  const read = book.readStatus ? book.readStatus === 'lido' : book.read === true
  const loan = book.loanStatus ? book.loanStatus === 'emprestado' : book.loan === true
  field('Autor', book.author || 'Não informado')
  if (book.series) field('Coleção ou série', book.series)
  field('Avaliação', Number(book.rating) ? '★'.repeat(book.rating) + '  ' + book.rating + '/5' : 'Sem nota')
  field('Leitura', read ? 'Lido' : 'Não lido')
  field('Situação', loan ? 'Emprestado' : 'Na estante')
  if (loan && book.borrowerName) field('Emprestado para', book.borrowerName)
  dialog.querySelector('button').onclick = () => dialog.close()
  dialog.onclick = event => {
    if (event.target === dialog) dialog.close()
  }
  dialog.onclose = () => dialog.remove()
  document.body.append(dialog)
  dialog.showModal()
}

const detailStyle = document.createElement('style')
detailStyle.textContent = `
.open-cover{display:block;width:100%;padding:0;background:#edf4ee;border-radius:0;cursor:zoom-in;color:inherit}
.open-cover:focus-visible{outline:4px solid #d79a2c;outline-offset:-4px}
body:has(#book-details[open]){overflow:hidden}
#book-details{padding:0;width:min(94vw,860px);max-width:94vw;max-height:92vh;max-height:92dvh;border:0;border-radius:20px;color:#113e37;overscroll-behavior:contain}
#book-details::backdrop{background:rgba(7,29,27,.78)}
.detail-bar{display:flex;align-items:center;justify-content:space-between;padding:10px 18px;background:#113e37;color:white;position:sticky;top:0}
.detail-bar button{background:#eaf3ed;color:#113e37;padding:11px 16px}
.detail-body{display:grid;grid-template-columns:55% 1fr}
.detail-art{display:grid;place-items:center;background:#edf4ee;padding:16px;font-size:5rem}
.detail-art img{width:100%;height:min(70vh,600px);object-fit:contain}
.detail-body section{padding:24px;overflow-wrap:anywhere}
.detail-body h2{font:700 1.7rem/1.15 Georgia,serif;margin:0}
.detail-body dt{color:#526b61;font-size:.9rem;margin-top:14px}
.detail-body dd{font-weight:600;margin:3px 0 0}
@media(max-width:650px){
 .detail-body{display:block}
 .detail-art img{height:min(48vh,440px)}
 .detail-body section{padding:18px}
 .detail-body dl{display:grid;grid-template-columns:40% 1fr;gap:9px}
 .detail-body dt,.detail-body dd{margin:0}
}`
document.head.append(detailStyle)
