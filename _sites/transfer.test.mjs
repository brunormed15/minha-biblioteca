import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read = path => readFileSync(new URL(path,import.meta.url),'utf8')

test('acervo após a migração mantém cadastro manual e backup recolhido',()=>{
  const html=read('migrar.html')
  assert.doesNotMatch(html,/install-app|install\.js|Buscar os 24 livros|Importar|Migração inicial/)
  assert.match(html,/id="add">＋ Cadastrar novo livro/)
  assert.match(html,/<details id="cloud" hidden[^>]*>\s*<summary>Backup<\/summary>/)
  assert.match(html,/id="backup"/)
  assert.match(html,/id="upload"/)
  assert.doesNotMatch(read('cloud.js'),/transferir\.html|#initial|#direct/)
})
