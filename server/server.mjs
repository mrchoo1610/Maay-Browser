import http from 'node:http'
import https from 'node:https'
import {resolve4} from 'node:dns/promises'
import {readFileSync} from 'node:fs'
import {isIPv4} from 'node:net'
import {pathToFileURL} from 'node:url'

const assets=new Map()
for(const [name,type] of Object.entries({'app.js':'text/javascript; charset=utf-8','styles.css':'text/css; charset=utf-8','index.html':'text/html; charset=utf-8','manifest.webmanifest':'application/manifest+json','icon.png':'image/png'})){
 assets.set(name==='index.html'?'/':'/'+name,[type,readFileSync(new URL("../public/"+name,import.meta.url))])
}
const hosts=new Set((process.env.READ_HOSTS||'').toLowerCase().split(',').map(s=>s.trim()).filter(Boolean))
export function publicIP(ip){
 if(!isIPv4(ip))return false
 const [a,b,c]=ip.split('.').map(Number)
 return a>0&&a<224&&![10,127].includes(a)&&!(a===100&&b>=64&&b<=127)&&!(a===169&&b===254)&&!(a===172&&b>=16&&b<=31)&&!(a===192&&(b===0||b===168||b===88&&c===99))&&!(a===198&&([18,19].includes(b)||b===51&&c===100))&&!(a===203&&b===0&&c===113)&&ip!=='168.63.129.16'
}
async function readPage(t,signal){
 const ips=await resolve4(t.hostname)
 if(!ips.length||!ips.every(publicIP))throw Error()
 return new Promise((ok,fail)=>{
 const req=https.get(t,{agent:false,signal,family:4,lookup:(_,options,cb)=>cb(null,ips[0],4),headers:{Accept:'text/html','Accept-Encoding':'identity'}},res=>{
 const reject=()=>{res.destroy();fail(Error())}
 if(res.statusCode!==200||!/^text\/html(?:;|$)/i.test(res.headers['content-type']||''))return reject()
 let size=0;const chunks=[]
 res.on('error',fail)
 res.on('data',b=>{if((size+=b.length)>5000000)return reject();chunks.push(b)})
 res.on('end',()=>ok(Buffer.concat(chunks)))
 })
 req.on('error',fail)
 })
}
let active=0
export const app=http.createServer(async(req,res)=>{
 const reply=(status,data='',type='text/plain; charset=utf-8')=>{
 res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'none'"})
 res.end(data)
 }
 if(!['GET','HEAD'].includes(req.method))return reply(405)
 const path=req.url.split('?')[0]
 if(path==='/healthz')return reply(200,'ok')
 if(assets.has(path)){const [type,body]=assets.get(path);return reply(200,body,type)}
 if(path!=='/read'||req.headers['x-maay']!=='1'||req.method!=='GET')return reply(404)
 let t
 try{t=new URL(decodeURIComponent(req.url.slice(6)))}catch{return reply(400)}
 if(t.protocol!=='https:'||t.port||t.username||t.password||!hosts.has(t.hostname)||!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(t.hostname))return reply(403)
 if(active>=5)return reply(429)
 active++
 const signal=AbortSignal.timeout(12000)
 try{
 const html=await Promise.race([readPage(t,signal),new Promise((_,fail)=>signal.addEventListener('abort',()=>fail(Error()),{once:true}))])
 reply(200,html)
 }catch{reply(signal.aborted?504:502)}finally{active--}
})
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)
 app.listen(Number(process.env.PORT||3000),process.env.HOST||'127.0.0.1',()=>console.log('Maay ready',app.address()))
