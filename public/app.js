const $=id=>document.getElementById(id)
let movie=false,seq=0,blobs=[],width=innerWidth
function reset(){
 if(document.body.classList.contains('series')){
 document.body.classList.remove('series');$('catalog').hidden=true
 $('p1').replaceChildren();$('p2').replaceChildren()
 history.replaceState(null,'',location.pathname+location.search)
 }
 $('stage').classList.remove('embedded');document.body.classList.remove("focus");
 seq++;$('stage').replaceChildren();blobs.forEach(x=>URL.revokeObjectURL(x));blobs=[]
 $('bar').style.display='none';$('msg').textContent=''
}
function mode(m){
 reset();movie=m;$('embedTools').hidden=!m
 $('film').classList.toggle('on',m);$('book').classList.toggle('on',!m)
 $('title').textContent=m?'Xem phim toàn màn hình':'Đọc liền mạch từng chương'
 $('hint').textContent=m?'Dán link phim, MP4 hoặc HLS. Chọn nhúng cả trang để đổi tập và máy chủ.':'Dán link chương truyện hoặc link ảnh trực tiếp.'
 $('files').accept=m?'video/*':'image/*';$('files').multiple=!m
 $('pick').textContent=m?'Chọn phim từ thiết bị':'Chọn ảnh từ thiết bị'
}
$('film').onclick=()=>mode(true);$('book').onclick=()=>mode(false);$('closeBtn').onclick=()=>{if(document.body.classList.contains('focus'))document.body.classList.remove('focus');else reset()}
for(let [id,d] of [['minus',-100],['plus',100]])$(id).onclick=()=>{$('stage').style.setProperty('--w',(width=Math.min(1600,Math.max(300,width+d)))+'px')}
$('full').onclick=()=>{if(!movie||$('stage').classList.contains("embedded")){document.body.classList.add('focus');return}let e=movie?$('stage').firstChild:$('stage');if(e.requestFullscreen)e.requestFullscreen().catch(()=>{});else e.webkitEnterFullscreen?.()}
function extract(html,base){
 const t=document.createElement('template');t.innerHTML=html
 const root=t.content
 root.querySelectorAll('script,iframe,aside,nav,header,footer,.ads,.advertisement,.banner,.ad,[id^="google_ads"]').forEach(n=>n.remove())
 const area=movie?root:root.querySelector('.reading-content,.chapter-content,#chapter-content,.reader-area,#readerarea,.page-chapter,article,main')||root
 let urls=[]
 for(const n of area.querySelectorAll(movie?'video,video source':'img')){
 const raw=['data-original','data-lazy-src','data-src','src'].map(k=>n.getAttribute(k)?.trim()).find(Boolean)
 if(!raw||/doubleclick|googlesyndication|\/ads?\/|banner|logo|avatar|quangcao|tracking/i.test(raw))continue
 try{let u=new URL(raw,base);if(u.protocol==='https:'&&!u.username&&!u.password)urls.push(u.href)}catch{}
 }
 return [...new Set(urls)]
}
function show(list){
 if(!list.length)throw Error('Không tìm thấy nội dung trực tiếp. Hãy thử link ảnh, MP4 hoặc tệp trên máy.')
 let token=seq,i=0,stage=$('stage');requestAnimationFrame(()=>$('bar').scrollIntoView())
 $('bar').style.display='flex'
 for(let id of ['minus','plus'])$(id).hidden=movie
 for(let id of ['prev','next'])$(id).hidden=!movie||list.length<2
 function draw(){
 stage.replaceChildren();$('msg').textContent=movie?'Video '+(i+1)+' / '+list.length:list.length+' ảnh · Cuộn xuống để đọc'
 for(let src of movie?[list[i]]:list){
 const el=document.createElement(movie?'video':'img')
 if(movie){el.controls=true;el.playsInline=true}else{el.loading='lazy';el.alt='Không tải được ảnh'}
 el.onerror=()=>{if(seq===token&&el.isConnected)$('msg').textContent='Có nội dung không tải được. Nguồn có thể chặn nhúng hoặc định dạng chưa được hỗ trợ.'}
 el.src=src;stage.append(el)
 }
 $('prev').disabled=i===0;$('next').disabled=i===list.length-1
 }
 $('prev').onclick=()=>{i--;draw()};$('next').onclick=()=>{i++;draw()};draw()
}
$('files').onchange=e=>{
 reset();blobs=Array.from(e.target.files).sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true})).map(f=>URL.createObjectURL(f));e.target.value='';if(blobs.length)show(blobs)
}
const example='https://moviekhhd.biz/watch?id=10107'
const episodes='l_4renuZQ zm1UsFx86 AfMrN_fRM IrHCfg83c 1AnbI-wPn IKFHHxxrA DuidWlXXz J1mbSg5VA gXJbKmL3H ghgny5onv UfQk1LJip tn55ENBZs adWsm1kV4a 7PBBvPWgs sQJSNaq4e Q6xtuBikX3 jdH8cBEw8 KCCJ-SPmp FXeLGK-lO aim37M04V cANL1Cb-B'.split(' ')
let alternate=location.hash.endsWith('-alt')
function series(ep=1){
 if(!Number.isInteger(ep)||ep<1||ep>episodes.length)ep=1
 mode(true);$('url').value=example
 document.body.classList.add('series')
 $('catalog').hidden=false
 $('bar').style.display='flex'
 $('minus').hidden=$('plus').hidden=true
 $('prev').hidden=$('next').hidden=false
 $('prev').disabled=ep===1;$('next').disabled=ep===episodes.length
 $('prev').onclick=()=>series(ep-1);$('next').onclick=()=>series(ep+1)
 $('msg').textContent='I Have Five Older Sisters'
 $('episode').textContent='Phần '+(ep<=11?1:2)+'  ·  Tập '+ep+' / 21'
 $('stage').classList.add('embedded')
 const f=document.createElement('iframe')
 f.title='Tập '+ep
 f.setAttribute('sandbox','allow-scripts allow-same-origin')
 f.allow='fullscreen; picture-in-picture';f.allowFullscreen=true
 f.referrerPolicy='no-referrer'
 f.src=(alternate?'https://moviekhhd.biz/player_code.php?v=':'https://abyssplayer.com/?v=')+episodes[ep-1]
 const notice=$('notice')
 notice.textContent='Đang mở trình phát…'
 const help=()=>{if(f.isConnected)notice.textContent='Nếu khung trống, chọn “'+(alternate?'Trực tiếp':'Qua MovieKHHD')+'” để thử lại cùng tập.'}
 f.addEventListener('load',help)
 setTimeout(help,7000)
 for(const [id,alt] of [['original',false],['alternate',true]]){
 const btn=$(id)
 btn.classList.toggle('on',alt===alternate)
 btn.setAttribute('aria-pressed',String(alt===alternate))
 btn.onclick=()=>{alternate=alt;series(ep)}
 }
 $('stage').append(f)
 for(let i=0;i<episodes.length;i++){
 const b=document.createElement('button')
 b.textContent=String(i+1).padStart(2,'0');b.setAttribute('aria-label','Tập '+(i+1))
 b.setAttribute('aria-pressed',String(i+1===ep))
 if(i+1===ep)b.className='on'
 b.onclick=()=>series(i+1)
 $(i<11?'p1':'p2').append(b)
 }
 $('refresh').onclick=()=>series(ep)
 history.replaceState(null,'','#10107-'+ep+(alternate?'-alt':''))
 window.scrollTo(0,0)
}
function embedPage(){
 if($('url').value.trim()===example)return series()

 reset()
 let u
 try{u=new URL($('url').value.trim())}catch{}
 if(!u||u.protocol!=='https:'||u.origin===location.origin||u.username||u.password){
 $('msg').textContent='Hãy dán link HTTPS của trang phim bên ngoài.';return
 }
 const f=document.createElement('iframe')
 f.title='Trang phim · '+u.hostname
 f.setAttribute('sandbox','allow-scripts allow-same-origin')
 f.allow='fullscreen; picture-in-picture'
 f.allowFullscreen=true
 f.referrerPolicy='no-referrer'
 f.src=u.href
 $('msg').textContent=u.hostname+' · Chọn tập và máy chủ trong khung. Khung chặn mở tab và chuyển trang chính, nhưng vẫn có thể hiện quảng cáo bên trong. Nếu khung trống, nguồn có thể từ chối nhúng.'
 for(const k of ['prev','next','minus','plus'])$(k).hidden=true
 $('bar').style.display='flex'
 $('stage').classList.add('embedded');$('stage').append(f)
 $('msg').scrollIntoView()
}
$('embed').onclick=embedPage
$('sample').onclick=()=>{$('url').value=example;embedPage()}
if(/^#10107(-[0-9]+)?(-alt)?$/.test(location.hash))series(Number(location.hash.split('-')[1])||1)
$('form').onsubmit=async e=>{
 e.preventDefault();reset();let token=seq
 try{
 const u=new URL($('url').value.trim())
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Hãy dùng link HTTPS công khai.')
 if(movie&&u.hostname==='moviekhhd.biz'&&u.pathname==='/watch')return embedPage()
 if((movie?/\.(m3u8|mp4|webm|m4v|mov)$/i:/\.(png|jpe?g|webp|gif|avif)$/i).test(u.pathname))return show([u.href])
 $('msg').textContent='Đang lọc nội dung…'
 let r=await fetch('/read?'+encodeURIComponent(u.href),{headers:{'X-Maay':'1'}})
 if(r.status===403)throw Error('Máy chủ chưa cho phép đọc tên miền này. Kiểm tra READ_HOSTS và địa chỉ HTTPS.')
 if(!r.ok)throw Error('Không đọc được trang. Hãy dùng URL cuối sau chuyển hướng hoặc link nội dung trực tiếp.')
 let html=await r.text();if(token===seq){
 const items=extract(html,u.href)
 if(movie&&!items.length){$('msg').textContent='Không thấy video trực tiếp. Chọn “Nhúng cả trang” để dùng trình phát của nguồn.';return}
 show(items)
 }
 }catch(err){if(token===seq)$('msg').textContent=err.message}
}
