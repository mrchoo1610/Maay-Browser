const $=id=>document.getElementById(id)
let movie=false,seq=0,blobs=[],width=innerWidth
function reset(){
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
 root.querySelectorAll('script,iframe,aside,nav,header,footer,.productafs,.ads,.advertisement,.banner,.ad,[id^="google_ads"]').forEach(n=>n.remove())
 const area=movie?root:root.querySelector('.reading-content,.chapter-content,#chapter-content,.reader-area,#readerarea,.page-chapter')||root.querySelector('article,main')||root
 let urls=[]
 for(const n of area.querySelectorAll(movie?'video,video source':'img')){
 const raw=['data-original','data-lazy-src','data-src','src'].map(k=>n.getAttribute(k)?.trim()).find(Boolean)
 if(!raw||/doubleclick|googlesyndication|\/ads?\/|banner|logo|avatar|quangcao|tracking/i.test(raw))continue
 try{let u=new URL(raw,base);if(u.protocol==='https:'&&!u.username&&!u.password)urls.push(u.href)}catch{}
 }
 return [...new Set(urls)]
}
function show(list,chapterURL){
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
 el.onerror=()=>{
  if(seq!==token||!el.isConnected)return
  const msg=$('msg')
  msg.textContent='Có nội dung không tải được. Nguồn có thể chặn nhúng hoặc định dạng chưa được hỗ trợ. '
  if(!movie&&chapterURL){
   const link=document.createElement('a')
   link.href=chapterURL;link.rel='noopener noreferrer';link.target='_blank'
   link.textContent='Mở chương trên trang gốc'
   msg.append(link)
  }
 }
 el.src=src;stage.append(el)
 }
 $('prev').disabled=i===0;$('next').disabled=i===list.length-1
 }
 $('prev').onclick=()=>{i--;draw()};$('next').onclick=()=>{i++;draw()};draw()
}
$('files').onchange=e=>{
 reset();blobs=Array.from(e.target.files).sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true})).map(f=>URL.createObjectURL(f));e.target.value='';if(blobs.length)show(blobs)
}
function isTruyenQQ(u){
 return ['truyenqq.com.vn','www.truyenqq.com.vn'].includes(u.hostname)&&!u.port
}
function embedPage(){

 reset()
 let u
 try{u=new URL($('url').value.trim())}catch{}
 if(!u||u.protocol!=='https:'||u.origin===location.origin||u.username||u.password){
 $('msg').textContent='Hãy dán link HTTPS của trang phim bên ngoài.';return
 }
 const f=document.createElement('iframe')
 f.title=(movie?'Trang phim · ':'Đọc truyện · ')+u.hostname
 f.setAttribute('sandbox','allow-scripts allow-same-origin')
 f.allow='fullscreen; picture-in-picture'
 f.allowFullscreen=true
 f.referrerPolicy='no-referrer'
 remember(u,true)
 f.src=u.href
 $('msg').textContent=movie?u.hostname+' · Chọn tập và máy chủ trong khung. Khung chặn mở tab và chuyển trang chính, nhưng vẫn có thể hiện quảng cáo bên trong. Nếu khung trống, nguồn có thể từ chối nhúng.': 'TruyenQQ · Cuộn trong khung để đọc truyện. Trang gốc có thể hiển thị quảng cáo.'
 for(const k of ['prev','next','minus','plus'])$(k).hidden=true
 $('bar').style.display='flex'
 $('stage').classList.add('embedded');$('stage').append(f)
 $('msg').scrollIntoView()
}
$('embed').onclick=embedPage
$('form').onsubmit=async e=>{
 e.preventDefault();reset();let token=seq
 try{
 const u=new URL($('url').value.trim())
 if(u.protocol!=='https:'||u.username||u.password)throw Error('Hãy dùng link HTTPS công khai.')
 if(!movie&&isTruyenQQ(u)&&!/\.(png|jpe?g|webp|gif|avif)$/i.test(u.pathname))return embedPage()
 if(movie&&u.hostname==='moviekhhd.biz'&&u.pathname==='/watch')return embedPage()
 if((movie?/\.(m3u8|mp4|webm|m4v|mov)$/i:/\.(png|jpe?g|webp|gif|avif)$/i).test(u.pathname)){show([u.href]);remember(u,false);return}
 $('msg').textContent='Đang lọc nội dung…'
 let r=await fetch('/read?'+encodeURIComponent(u.href),{headers:{'X-Maay':'1'}})
 if(r.status===403)throw Error('Hãy dùng tên miền HTTPS công khai, không kèm thông tin đăng nhập hoặc cổng riêng.')
 if(!r.ok)throw Error('Không đọc được trang. Hãy dùng URL cuối sau chuyển hướng hoặc link nội dung trực tiếp.')
 let html=await r.text();if(token===seq){
 const chapterURL=r.headers.get('Content-Location')||u.href
 const items=extract(html,chapterURL)
 if(movie&&!items.length){$('msg').textContent='Không thấy video trực tiếp. Chọn “Nhúng cả trang” để dùng trình phát của nguồn.';return}
 show(items,chapterURL)
 remember(u,false)
 }
 }catch(err){if(token===seq)$('msg').textContent=err.message}
}

const recentKey='maay.recent.v1'
const recentInfo=$('recentInfo').textContent
function loadRecent(){
 try{
  const saved=JSON.parse(localStorage.getItem(recentKey)||'[]')
  if(!Array.isArray(saved))return []
  return saved.filter(item=>{
   try{
    const u=new URL(item.url)
    return u.protocol==='https:'&&!u.username&&!u.password&&Number.isFinite(item.time)
   }catch{return false}
  }).slice(0,50)
 }catch{return []}
}
function saveRecent(items){
 try{
  if(items.length)localStorage.setItem(recentKey,JSON.stringify(items))
  else localStorage.removeItem(recentKey)
  renderRecent()
 }catch{
  $('recentInfo').textContent='Trình duyệt không cho phép cập nhật lịch sử.'
 }
}
function remember(url,embedded){
 const entry={url:url.href,movie,embedded,time:Date.now()}
 saveRecent([entry,...loadRecent().filter(item=>item.url!==entry.url)].slice(0,50))
}
function renderRecent(){
 const items=loadRecent()
 $('recentCount').textContent='('+items.length+')'
 $('recentInfo').textContent=items.length?recentInfo:'Chưa có liên kết nào trên trình duyệt này.'
 $('clearRecent').hidden=!items.length
 $('recentList').replaceChildren()
 for(const item of items){
  const row=document.createElement('li')
  const open=document.createElement('button')
  const meta=document.createElement('small')
  const address=document.createElement('span')
  const remove=document.createElement('button')
  const url=new URL(item.url)
  meta.textContent=(item.movie?'Xem phim':'Đọc truyện')+' · '+new Date(item.time).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'})
  address.textContent=url.host+url.pathname
  open.append(meta,address)
  open.onclick=()=>{
   mode(!!item.movie)
   $('url').value=item.url
   $('recent').open=false
   if(item.movie&&item.embedded)embedPage()
   else $('form').requestSubmit()
  }
  remove.textContent='Xóa'
  remove.setAttribute('aria-label','Xóa '+address.textContent)
  remove.onclick=()=>saveRecent(loadRecent().filter(other=>other.url!==item.url))
  row.append(open,remove)
  $('recentList').append(row)
 }
}
$('clearRecent').onclick=()=>{
 if(confirm('Xóa toàn bộ lịch sử Maay trên trình duyệt này?'))saveRecent([])
}
window.addEventListener('storage',e=>{if(!e.key||e.key===recentKey)renderRecent()})
renderRecent()
