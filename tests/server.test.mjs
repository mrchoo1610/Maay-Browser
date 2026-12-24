import assert from 'node:assert/strict'
import {app,publicIP,readPage} from '../server/server.mjs'
import {once} from 'node:events'
for(const addr of ['::1','127.0.0.1','10.0.0.1','192.168.2.1','169.254.169.254','100.64.0.1','172.16.0.5','0.0.0.0','224.0.0.1'])assert.equal(publicIP(addr),false)
assert(publicIP('1.1.1.1'))
// Exercise the same DNS and redirect policy without external requests.
const signal=new AbortController().signal
const start=new URL('https://reader.example.org/chapter')
const dns=async host=>host===start.hostname?['1.1.1.1']:['8.8.8.8']
const calls=[]
const page=await readPage(start,signal,dns,async (url,signal,ip)=>{
 calls.push([url.hostname,ip])
 return calls.length===1?{location:'https://cdn.example.org/story/'}:{html:Buffer.from('<img src="1.jpg">')}
})
assert.equal(page.url,'https://cdn.example.org/story/')
assert.deepEqual(calls,[[start.hostname,'1.1.1.1'],['cdn.example.org','8.8.8.8']])
await assert.rejects(readPage(start,signal,async()=>['1.1.1.1','10.0.0.1'],()=>assert.fail()),{name:'Error'})
for(const location of ['http://example.org/','https://127.0.0.1/','https://user@example.org/','https://example.org:8443/','https://router.local/']){
 let requests=0
 await assert.rejects(readPage(start,signal,dns,async()=>{requests++;return {location}}))
 assert.equal(requests,1)
}
await assert.rejects(readPage(start,signal,dns,async()=>({location:'/loop'})),/Too many redirects/)
app.listen(0,'127.0.0.1')
await once(app,'listening')
try{
 const get=path=>fetch('http://127.0.0.1:'+app.address().port+path,{headers:{'X-Maay':'1'}})
 const html=await (await get('/')).text()
 assert(html.includes('Maay 3.5.0'))
 assert(html.includes('<footer class="version">Maay v3.5.0</footer>'))
 assert(html.includes('src="/app.js?v=3.5.0"'))
 assert(html.includes('href="/styles.css?v=3.5.0"'))
 const progress=await get('/progress.js?v=3.5.0')
 assert.equal(progress.status,200)
 const helpers=await progress.text()
 assert(html.indexOf('src="/progress.js?v=3.5.0"')>=0)
 const format=new Function(helpers+';return progressText')()
 assert.equal(format({index:1,seconds:3661.9}),'Video 2 · 01:01:01')
 assert.equal(format({page:7,count:12,fraction:0.35}),'Ảnh 8 / 12 · 35% ảnh')
 assert.equal(format({note:'Trang 3'}),'Mốc: Trang 3')
 const script=await get('/app.js')
 assert.match(script.headers.get('content-type'),/javascript/)
 const code=await script.text()
 assert.doesNotMatch(html + code, /id="sample"|I Have Five Older Sisters|#10107/i)
 assert.match(html, /id="embed">Nhúng cả trang/)
 const historyHelpers=new Function(code.slice(code.indexOf('function trimHistory'),code.indexOf('function renderRecent'))+';return {trimHistory,normalizeQuery}')()
 assert.equal(historyHelpers.normalizeQuery('Đọc-truyện/Chương_5'),'doc truyen chuong 5')
 const older={star:true,time:1}
 const retained=historyHelpers.trimHistory([...Array.from({length:55},(_,i)=>({time:80-i})),older])
 assert.equal(retained.length,51)
 assert.equal(retained.at(-1),older)
 assert.equal(retained[49].time,31)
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
