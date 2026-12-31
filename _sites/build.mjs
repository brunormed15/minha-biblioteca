import {readFileSync as read,writeFileSync as write,mkdirSync,cpSync} from 'node:fs'
mkdirSync('dist/server',{recursive:true})
for(const path of ['.openai','drizzle']) cpSync(path,'dist/'+path,{recursive:true})
const html=read('migrar.html','utf8').replace('<script src="cloud.js"></script>',()=>'<script>'+read('cloud.js','utf8')+'</script>')
const assets = {}
for (const path of ['details.js','sw.js','install.js','app.webmanifest','icons/books-180.png','icons/books-192.png','icons/books-512.png','icons/mask-512.png']) {
  assets['/'+path] = read(path).toString('base64')
}
// Keep previous icon URLs working for existing installations.
for (const size of [180,192,512]) assets['/icons/bruno-b-'+size+'.png']=assets['/icons/books-'+size+'.png']
assets['/icons/bruno-b-mask-512.png']=assets['/icons/mask-512.png']
const catalogue = {...JSON.parse(read('app.webmanifest','utf8')),
  id:'/catalogo', start_url:'/catalogo', scope:'/'}
assets['/catalogo.webmanifest']=Buffer.from(JSON.stringify(catalogue)).toString('base64')
write('dist/server/index.js','const assets='+JSON.stringify(assets)+'\nconst page='+JSON.stringify(html)+'\n'+read('api.mjs','utf8'))
