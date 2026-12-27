import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
const read = path => readFileSync(new URL(path,import.meta.url),'utf8')
test('instalação, ajuda e janela independente', async()=>{
  const elements = {installation:{hidden:true},'install-app':{setAttribute(){}},'install-help':{hidden:true}}
  const events = {}
  const start = matches => runInNewContext(read('install.js'),{
    window:{addEventListener:(key,fn)=>events[key]=fn},
    document:{getElementById:id=>elements[id]},matchMedia:()=>({matches}),navigator:{}
  })
  start(true)
  assert.equal(elements.installation.hidden,true)
  start(false)
  assert.equal(elements.installation.hidden,false)
  await elements['install-app'].onclick()
  assert.equal(elements['install-help'].hidden,false)
  let calls=0
  events.beforeinstallprompt({preventDefault(){},prompt(){calls++},userChoice:{outcome:'accepted'}})
  await elements['install-app'].onclick()
  assert.equal(calls,1)
  assert.equal(elements.installation.hidden,true)
  assert.equal(JSON.parse(read('app.webmanifest')).display,'standalone')
})
