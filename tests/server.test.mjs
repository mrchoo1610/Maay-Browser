import assert from 'node:assert/strict'
import {app,publicIP} from '../server/server.mjs'
import {once} from 'node:events'
for(const addr of ['::1','127.0.0.1','10.0.0.1','192.168.2.1','169.254.169.254','100.64.0.1','172.16.0.5','0.0.0.0','224.0.0.1'])assert.equal(publicIP(addr),false)
assert(publicIP('1.1.1.1'))
app.listen(0,'127.0.0.1')
await once(app,'listening')
try{
 const get=path=>fetch('http://127.0.0.1:'+app.address().port+path,{headers:{'X-Maay':'1'}})
 const html=await (await get('/')).text()
 assert(html.includes('Maay 3.1.1'))
 assert(html.includes('<footer class="version">Maay v3.1.1</footer>'))
 assert(html.includes('src="/app.js?v=3.1.1"'))
 assert(html.includes('href="/styles.css?v=3.1.1"'))
 const script=await get('/app.js')
 assert.match(script.headers.get('content-type'),/javascript/)
 const code=await script.text()
 assert.doesNotMatch(html + code, /id="sample"|I Have Five Older Sisters|#10107/i)
 assert.match(html, /id="embed">Nhúng cả trang/)
 new Function(code)
 for (const [,id] of code.matchAll(/\$\('([^']+)'\)/g)) {
   assert(html.includes('id="'+id+'"') || html.includes('id='+id+'>') || html.includes('id='+id+' '), 'Missing element: '+id)
 }
 assert(code.includes('X-Maay'))
 assert.match((await get('/styles.css')).headers.get('content-type'),/^text\/css/)
 const manifest=await (await get('/manifest.webmanifest')).json()
 assert.equal(manifest.start_url,'/')
 assert.equal(manifest.short_name,'Maay')
 assert.equal((await get('/read?%')).status,400)
 assert.equal((await fetch('http://127.0.0.1:'+app.address().port+'/read?')).status,404)
 for(const path of ['/icon.png','/healthz'])assert.equal((await get(path)).status,200)
 for(const path of ['/server/server.mjs','/compose.yaml','/deploy/Caddyfile.example','/server.mjs','/.env','/gateway/Caddyfile'])assert.equal((await get(path)).status,404)
 for(const url of ['https://127.0.0.1/','http://example.com/','https://example.com:8123/','https://test.invalid/'])assert.equal((await get('/read?'+encodeURIComponent(url))).status,403)
 console.log('PASS')
}finally{app.close()}
