function progressText(p){
 if(!p)return ''
 if(p.note)return 'Mốc: '+p.note
 if(Number.isFinite(p.seconds)){
  const seconds=Math.floor(p.seconds)
  const time=[Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60]
  return 'Video '+(p.index+1)+' · '+time.map(n=>String(n).padStart(2,'0')).join(':')
 }
 if(Number.isInteger(p.page))return 'Ảnh '+(p.page+1)+' / '+p.count+' · '+Math.round(p.fraction*100)+'% ảnh'
 return ''
}

function trackProgress(stage,movie,index,saved,write){
 const controller=new AbortController()
 const {signal}=controller
 let timer,read,observer
 function flush(){
  clearTimeout(timer)
  timer=null
  const position=read()
  if(position)write(position)
 }
 function schedule(){
  if(!timer)timer=setTimeout(flush,500)
 }
 if(movie){
  const video=stage.firstElementChild
  video.preload='metadata'
  const resume=()=>{
   if(saved?.index===index&&saved.seconds>0){
    try{
     video.currentTime=Number.isFinite(video.duration)?Math.min(saved.seconds,video.duration):saved.seconds
    }catch{}
   }
  }
  if(video.readyState>=1)resume()
  else video.addEventListener('loadedmetadata',resume,{signal,once:true})
  read=()=>video.readyState>=1&&!video.error?{index,seconds:video.ended?0:video.currentTime}:null
  video.addEventListener('timeupdate',schedule,{signal})
  for(const event of ['pause','seeked','ended'])video.addEventListener(event,flush,{signal})
 }else{
  const images=Array.from(stage.children)
  const target=images[saved?.page]
  let restoring=!!target
  let expected=0
  stage.scrollTop=0
  const top=()=>stage.getBoundingClientRect().top+parseFloat(getComputedStyle(stage).paddingTop)
  function align(){
   if(!restoring)return
   const rect=target.getBoundingClientRect()
   stage.scrollTop+=rect.top-top()+rect.height*saved.fraction
   expected=stage.scrollTop
  }
  function release(){
   restoring=false
   observer?.disconnect()
  }
  if(target){
   // Earlier lazy images may change height after the saved page becomes visible.
   target.loading='eager'
   observer=new ResizeObserver(align)
   images.forEach(image=>observer.observe(image))
   align()
   for(const event of ['wheel','touchstart','pointerdown','keydown']){
    stage.addEventListener(event,release,{signal,passive:true})
   }
  }
  stage.addEventListener('scroll',()=>{
   if(restoring&&Math.abs(stage.scrollTop-expected)<2)return
   release()
   schedule()
  },{signal})
  read=()=>{
   if(restoring)return null
   const y=top()
   const page=images.findIndex(image=>image.getBoundingClientRect().bottom>y)
   if(page<0||!images[page].naturalWidth)return null
   const rect=images[page].getBoundingClientRect()
   return {page,count:images.length,fraction:Math.max(0,(y-rect.top)/rect.height)}
  }
 }
 window.addEventListener('pagehide',flush,{signal})
 document.addEventListener('visibilitychange',()=>{
  if(document.hidden)flush()
 },{signal})
 return ()=>{
  flush()
  observer?.disconnect()
  controller.abort()
 }
}
