import {readFileSync as read,writeFileSync as write,mkdirSync,cpSync} from 'node:fs'
mkdirSync('dist/server',{recursive:true})
for(const path of ['.openai','drizzle']) cpSync(path,'dist/'+path,{recursive:true})
const html=read('migrar.html','utf8').replace('<script src="cloud.js"></script>',()=>'<script>'+read('cloud.js','utf8')+'</script>')
const assets = {}
for (const path of ['sw.js','install.js','app.webmanifest','icons/books-180.png','icons/books-192.png','icons/books-512.png','icons/mask-512.png']) {
  assets['/'+path] = read(path).toString('base64')
}
const catalogue = {...JSON.parse(read('app.webmanifest','utf8')),
  id:'/catalogo', start_url:'/catalogo', scope:'/', name:'Catálogo da Biblioteca do Bruno', short_name:'Biblioteca'}
assets['/catalogo.webmanifest']=Buffer.from(JSON.stringify(catalogue)).toString('base64')
write('dist/server/index.js','const assets='+JSON.stringify(assets)+'\nconst page='+JSON.stringify(html)+'\n'+read('api.mjs','utf8'))
