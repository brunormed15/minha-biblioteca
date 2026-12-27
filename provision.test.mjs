import {test} from 'node:test'
import assert from 'node:assert/strict'
import {provision} from './provision.mjs'
import {DatabaseSync} from 'node:sqlite'

test('recusa banco homônimo e mantém o financeiro fora das consultas', async()=>{
  const library = {name:'biblioteca-bruno-db',uuid:crypto.randomUUID()}
  const list = [{name:'financeiro',uuid:crypto.randomUUID()},library]
  const sql = new DatabaseSync(':memory:')
  const cf = async (path,data)=>{
    if (!data) return list
    if (!path) {
      assert.equal(data.name,library.name)
      list.push(library)
      return library
    }
    assert.equal(path,'/'+library.uuid+'/query')
    return [{results:sql.prepare(data.sql).all()}]
  }
  const schema='CREATE TABLE IF NOT EXISTS books(id INTEGER)'
  await assert.rejects(provision(cf,schema),/ocupado/)
  assert.equal(sql.prepare('SELECT count(*) AS n FROM sqlite_master').get().n,0)
  list.pop()
  assert.equal(await provision(cf,schema),library)
  assert.equal(await provision(cf,schema),library)
})
