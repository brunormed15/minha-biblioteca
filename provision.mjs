const name = 'biblioteca-bruno-db'
const marker = 'minha_biblioteca_bruno_8de79154'

export async function provision(cf, schema) {
  const databases = await cf('?name='+name)
  const previous = databases.find(d=>d.name===name)
  const db = previous || await cf('',{name})
  if (db.name !== name || !/^[a-f0-9-]{36}$/i.test(db.uuid)) throw Error('Banco não identificado')
  const query = sql => cf('/'+db.uuid+'/query',{sql})
  if (previous) {
    const [check] = await query("SELECT name FROM sqlite_master WHERE type='table' AND name='"+marker+"'")
    if (check.results?.[0]?.name !== marker) throw Error('Nome D1 ocupado por banco sem identificação da biblioteca. Operação interrompida.')
  } else {
    await query('CREATE TABLE '+marker+' (id INTEGER PRIMARY KEY)')
  }
  await query(schema)
  return db
}
