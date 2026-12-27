import {readFileSync as read,writeFileSync as write,mkdirSync,cpSync} from 'node:fs'
mkdirSync('dist/server',{recursive:true})
for(const path of ['.openai','drizzle']) cpSync(path,'dist/'+path,{recursive:true})
const html=read('migrar.html','utf8').replace('<script src="cloud.js"></script>',()=>'<script>'+read('cloud.js','utf8')+'</script>')
write('dist/server/index.js','const page='+JSON.stringify(html)+'\n'+read('api.mjs','utf8'))
