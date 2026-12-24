const $=id=>document.getElementById(id)
let movie=false,seq=0,blobs=[],width=innerWidth
let stopTracking=()=>{}
function reset(){
 stopTracking()
 stopTracking=()=>{}
 $('bookmark').hidden=true
 $('jump').hidden=true
 $('stage').classList.remove('embedded');document.body.classList.remove("focus");
 seq++;$('stage').replaceChildren();blobs.forEach(x=>URL.revokeObjectURL(x));blobs=[]
 $('bar').style.display='none';$('msg').textContent=''
}
function mode(m){
 reset();movie=m;$('embedInfo').hidden=!m;$('embedTools').hidden=!m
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
function show(list,source,chapterURL){
 if(!list.length)throw Error('Không tìm thấy nội dung trực tiếp. Hãy thử link ảnh, MP4 hoặc tệp trên máy.')
 const entry=remember(source,false)
 let token=seq,i=movie&&Number.isInteger(entry.progress?.index)&&list[entry.progress.index]?entry.progress.index:0,stage=$('stage');requestAnimationFrame(()=>$('bar').scrollIntoView())
 $('bar').style.display='flex'
 $('jump').hidden=movie||list.length<2
 $('jump').onclick=()=>{
  const page=Number(prompt('Đến ảnh số mấy? (1–'+list.length+')'))
  if(Number.isInteger(page)&&page>=1&&page<=list.length){
   stage.children[page-1].scrollIntoView({block:'start'})
  }
 }
 for(let id of ['minus','plus'])$(id).hidden=movie
 for(let id of ['prev','next'])$(id).hidden=!movie||list.length<2
 function draw(){
 stopTracking()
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
 stopTracking=trackProgress(stage,movie,i,entry.progress,p=>updateProgress(entry,p))
 $('prev').disabled=i===0;$('next').disabled=i===list.length-1
 }
 $('prev').onclick=()=>{i--;draw()};$('next').onclick=()=>{i++;draw()};draw()
}
$('files').onchange=e=>{
 const files=Array.from(e.target.files).sort((a,b)=>a.name.localeCompare(b.name,'vi',{numeric:true}))
 if(!files.length)return
 reset()
 const first=files[0],last=files.at(-1)
 const key=JSON.stringify([first.name,last.name,files.length,first.lastModified,files.reduce((sum,f)=>sum+f.size,0)])
 blobs=files.map(f=>URL.createObjectURL(f))
 e.target.value=''
 show(blobs,{href:'file:///maay/'+encodeURIComponent(key),fileName:first.name})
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
 const entry=remember(u,true)
 f.src=u.href
 $('msg').textContent=movie?u.hostname+' · Chọn tập và máy chủ trong khung. Khung chặn mở tab và chuyển trang chính, nhưng vẫn có thể hiện quảng cáo bên trong. Nếu khung trống, nguồn có thể từ chối nhúng.': 'TruyenQQ · Cuộn trong khung để đọc truyện. Trang gốc có thể hiển thị quảng cáo.'
 const message=$('msg').textContent
 const showNote=()=>{$('msg').textContent=message+(entry.progress?.note?' · Mốc đã lưu: '+entry.progress.note:' · Dùng Ghi mốc để lưu vị trí thủ công.')}
 showNote()
 $('bookmark').hidden=false
 $('bookmark').onclick=()=>{
  const note=prompt(movie?'Ghi tập và thời gian đã xem (ví dụ: Tập 2, 12:35)':'Ghi chương và vị trí đã đọc (ví dụ: Chương 1, trang 12)',entry.progress?.note||'')
  if(note===null)return
  updateProgress(entry,{note:note.trim().slice(0,120)})
  showNote()
 }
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
 if((movie?/\.(m3u8|mp4|webm|m4v|mov)$/i:/\.(png|jpe?g|webp|gif|avif)$/i).test(u.pathname)){show([u.href],u);return}
 $('msg').textContent='Đang lọc nội dung…'
 let r=await fetch('/read?'+encodeURIComponent(u.href),{headers:{'X-Maay':'1'}})
 if(r.status===403)throw Error('Hãy dùng tên miền HTTPS công khai, không kèm thông tin đăng nhập hoặc cổng riêng.')
 if(!r.ok)throw Error('Không đọc được trang. Hãy dùng URL cuối sau chuyển hướng hoặc link nội dung trực tiếp.')
 let html=await r.text();if(token===seq){
 const chapterURL=r.headers.get('Content-Location')||u.href
 const items=extract(html,chapterURL)
 if(movie&&!items.length){$('msg').textContent='Không thấy video trực tiếp. Chọn “Nhúng cả trang” để dùng trình phát của nguồn.';return}
 show(items,u,chapterURL)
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
    return Number.isFinite(item.time)&&((u.protocol==='https:'&&!u.username&&!u.password)||(u.protocol==='file:'&&typeof item.fileName==='string'))
   }catch{return false}
  }).slice(0,100)
 }catch{return []}
}
function saveRecent(items,refresh=true){
 try{
  if(items.length)localStorage.setItem(recentKey,JSON.stringify(items))
  else localStorage.removeItem(recentKey)
  if(refresh)renderRecent()
 }catch{
  $('recentInfo').textContent='Trình duyệt không cho phép cập nhật lịch sử.'
 }
}
function trimHistory(items){
 let count=0
 return items.filter(item=>item.star||++count<=50)
}
function remember(url,embedded){
 const items=loadRecent()
 const old=items.find(item=>item.url===url.href&&item.movie===movie&&item.embedded===embedded)
 const entry={url:url.href,star:!!items.find(item=>item.url===url.href)?.star,fileName:url.fileName,movie,embedded,time:Date.now(),progress:old?.progress}
 saveRecent(trimHistory([entry,...items.filter(item=>item.url!==entry.url)]))
 return entry
}
function updateProgress(entry,progress){
 const items=loadRecent()
 const saved=items.find(item=>item.url===entry.url&&item.time===entry.time)
 if(!saved)return
 saved.progress=entry.progress=progress
 saveRecent(items,false)
 const label=progressLabels.get(entry.url)
 if(label)label.textContent=progressText(progress)
 if(items[0]===saved)$('resumeAt').textContent=progressText(progress)
}
const progressLabels=new Map()
function displayName(item){
 if(item.fileName)return 'Thiết bị · '+item.fileName
 const url=new URL(item.url)
 try{return url.host+decodeURIComponent(url.pathname)}catch{return url.host+url.pathname}
}
function reopen(item){
 mode(!!item.movie)
 $('recent').open=false
 if(item.fileName){
  $('msg').textContent='Chọn lại cùng tệp để tiếp tục: '+item.fileName
  $('files').click()
  return
 }
 $('url').value=item.url
 if(item.movie&&item.embedded)embedPage()
 else $('form').requestSubmit()
}
function normalizeQuery(text){
 return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/[-_/]+/g,' ').trim()
}
function toggleStar(url){
 const items=loadRecent()
 const item=items.find(row=>row.url===url)
 if(!item)return
 if(!item.star&&items.filter(row=>row.star).length>=50){
  $('recentInfo').textContent='Đã đủ 50 mục yêu thích. Bỏ một dấu sao để thêm mục mới.'
  return
 }
 item.star=!item.star
 const trimmed=trimHistory(items)
 if(!trimmed.includes(item)&&!confirm('Mục này đã ngoài 50 mục gần nhất. Bỏ sao sẽ xóa cả tiến độ. Tiếp tục?'))return
 saveRecent(trimmed)
}
function renderRecent(){
 const items=loadRecent()
 const latest=items[0]
 $('resume').hidden=!latest
 if(latest){
  $('resumeKind').textContent=latest.movie?'▶  Xem tiếp':'▤  Đọc tiếp'
  $('resumeTitle').textContent=displayName(latest)
  $('resumeAt').textContent=progressText(latest.progress)
  $('resume').onclick=()=>reopen(latest)
 }else{
  $('resume').onclick=null
  $('resumeTitle').textContent=$('resumeAt').textContent=''
  $('search').value=''
  $('filter').value='all'
 }
 $('filters').hidden=!items.length
 const filter=$('filter').value
 const words=normalizeQuery($('search').value).split(/\s+/)
 const matches=items.filter(item=>{
  if(filter==='star'&&!item.star||filter==='book'&&item.movie||filter==='film'&&!item.movie)return false
  const text=normalizeQuery(displayName(item)+' '+(item.progress?.note||''))
  return words.every(word=>text.includes(word))
 })
 $('emptySearch').hidden=!items.length||!!matches.length
 $('recentCount').textContent='('+items.length+')'
 $('recentInfo').textContent=items.length?recentInfo:'Chưa có liên kết nào trên trình duyệt này.'
 $('clearRecent').hidden=!items.length
 progressLabels.clear()
 $('recentList').replaceChildren()
 for(const item of matches){
  const row=document.createElement('li')
  const open=document.createElement('button')
  const meta=document.createElement('small')
  const address=document.createElement('span')
  const remove=document.createElement('button')
  meta.textContent=(item.movie?'Xem phim':'Đọc truyện')+' · '+new Date(item.time).toLocaleString('vi-VN',{dateStyle:'short',timeStyle:'short'})
  address.textContent=displayName(item)
  const label=document.createElement('span')
  label.className='progress'
  label.textContent=progressText(item.progress)
  progressLabels.set(item.url,label)
  open.append(meta,address,label)
  open.onclick=()=>reopen(item)
  const star=document.createElement('button')
  star.className='star'
  star.textContent=item.star?'★':'☆'
  star.setAttribute('aria-pressed',String(!!item.star))
  star.setAttribute('aria-label',(item.star?'Bỏ yêu thích ':'Yêu thích ')+address.textContent)
  star.onclick=()=>toggleStar(item.url)
  remove.textContent='Xóa'
  remove.setAttribute('aria-label','Xóa '+address.textContent)
  remove.onclick=()=>{
   if(item.star&&!confirm('Xóa mục yêu thích này cùng tiến độ đã lưu?'))return
   saveRecent(loadRecent().filter(other=>other.url!==item.url))
  }
  row.append(open,star,remove)
  $('recentList').append(row)
 }
}
$('clearRecent').onclick=()=>{
 if(confirm('Xóa toàn bộ lịch sử, yêu thích và tiến độ trên trình duyệt này?'))saveRecent([])
}
window.addEventListener('storage',e=>{if(!e.key||e.key===recentKey)renderRecent()})
renderRecent()

$('filter').onchange=renderRecent
$('search').oninput=renderRecent
$('paste').onclick=async()=>{
 const field=$('url')
 field.focus()
 field.select()
 try{
  const text=(await navigator.clipboard.readText()).trim()
  const url=new URL(text)
  if(url.protocol!=='https:'||url.username||url.password)throw Error()
  field.value=url.href
  $('msg').textContent='Đã dán liên kết. Chọn Mở ngay để tiếp tục.'
 }catch{
  $('msg').textContent='Hãy dán liên kết HTTPS vào ô địa chỉ bằng tay.'
 }
}
document.addEventListener('keydown',event=>{
 if(event.key==='Escape'&&document.body.classList.contains('focus'))$('closeBtn').click()
})
