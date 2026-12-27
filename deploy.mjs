import {execFileSync} from 'node:child_process'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
const {CLOUDFLARE_ACCOUNT_ID:account,CLOUDFLARE_API_TOKEN:key,LIBRARY_TOKEN:token}=process.env
if (!account || !key || !/^[A-Za-z0-9_-]{32,128}$/.test(token || '')) throw Error('Credenciais de implantação ausentes ou inválidas')
const name = 'biblioteca-bruno-db'
const endpoint = 'https://api.cloudflare.com/client/v4/accounts/'+account+'/d1/database'
async function cf(path, data) {
  const response = await fetch(endpoint+path,{
    method:data?'POST':'GET',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
    body:JSON.stringify(data)
  })
  const json = await response.json()
  if (!response.ok || !json.success) throw Error('Falha no D1: '+response.status)
  return json.result
}
const databases = await cf('?name='+name)
const db = databases.find(d=>d.name===name) || await cf('',{name})
if (db.name!==name || !db.uuid) throw Error('Banco não identificado')
await cf('/'+db.uuid+'/query',{sql:readFileSync('schema.sql','utf8')})
mkdirSync('dist',{recursive:true})
writeFileSync('dist/index.html',readFileSync('migrar.html','utf8').replace('<html ', '<html data-cloud '))
copyFileSync('cloud.js','dist/cloud.js')
writeFileSync('dist/_headers','/*\n  X-Frame-Options: DENY\n  Referrer-Policy: no-referrer\n  Cache-Control: no-store\n')
writeFileSync('wrangler.json',JSON.stringify({
  name:'biblioteca-bruno',main:'worker.mjs',compatibility_date:'2025-09-01',workers_dev:true,
  assets:{directory:'./dist',run_worker_first:['/api/*']},
  d1_databases:[{binding:'DB',database_name:name,database_id:db.uuid}]
}))
writeFileSync('.deploy-secrets.json',JSON.stringify({LIBRARY_TOKEN:token}),{mode:0o600})
try {
  execFileSync('npx',['--yes','wrangler@4.177.0','deploy','--secrets-file','.deploy-secrets.json'],{stdio:'inherit'})
} finally {
  const {unlinkSync}=await import('node:fs')
  unlinkSync('.deploy-secrets.json')
}
