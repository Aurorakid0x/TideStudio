export const stickers={
 'tide-ok':'收到','tide-love':'比心','tide-laugh':'哈哈','tide-cry':'泪目',
 'tide-shock':'震惊','tide-hmm':'疑问','tide-angry':'生气','tide-sleep':'晚安'
}
export const hasMedia=m=>!!(m?.images?.length||m?.sticker)
export const mediaLabel=m=>(m?.images?.length?'[图片]':'')+(m?.sticker?'[表情包]':'')
export const phoneText=n=>n.line||mediaLabel(n.mobile)
export const answerText=c=>c?.text||mediaLabel(c)
export const stickerName=(b,id)=>stickers[id]||b.stickers?.find(s=>s.id===id)?.name||'表情包'
export const allMedia=n=>[n.mobile,...(n.mobile?.history||[]),...n.choices].filter(Boolean)
export const imageURL=s=>typeof s==='string'&&/^data:image\/(jpeg|png|gif|webp);base64,[a-z0-9+/]+={0,2}$/i.test(s)
export function verifyMedia(b){
 const fail=()=>{throw Error('请检查图片或表情包，存在无效图片、重复编号或丢失的表情包。')}
 const known=new Set(Object.keys(stickers))
 if(b.stickers!==undefined&&!Array.isArray(b.stickers))fail()
 for(const s of b.stickers||[]){
   if(!s||typeof s.id!=='string'||!/^t_[a-z0-9_]+$/.test(s.id)||known.has(s.id)||typeof s.name!=='string'||!imageURL(s.src))fail()
   known.add(s.id)
 }
 const check=m=>{
   if(m.sticker!==undefined&&!known.has(m.sticker))fail()
   if(m.images!==undefined&&(!Array.isArray(m.images)||m.images.length>9||!m.images.every(imageURL)))fail()
 }
 if(b.lockMedia!==undefined){
   if(!b.lockMedia||typeof b.lockMedia!=='object'||Array.isArray(b.lockMedia)||b.lockMedia.images?.length>1)fail()
   check(b.lockMedia)
 }
 for(const n of b.nodes)allMedia(n).forEach(check)
}

// 保留 GIF 和动态 WebP 的原始帧。静态图片只在导入时生成一份压缩副本。
export async function encodeMedia(file,sticker){
 if(!['image/jpeg','image/png','image/webp','image/gif'].includes(file.type))throw Error('请选择 JPG、PNG、WebP 或 GIF 文件。')
 if(file.size>24*1024*1024)throw Error('单个文件请控制在 24 MB 以内。')
 const bitmap=await createImageBitmap(file)
 try{
   const webp=file.type==='image/webp'&&new TextDecoder().decode(await file.slice(12,16).arrayBuffer())==='VP8X'&&
     (new Uint8Array(await file.slice(20,21).arrayBuffer())[0]&2)
   if(file.type==='image/gif'||webp){
     if(file.size>5*1024*1024)throw Error('动图保留原文件，请使用 5 MB 以内的 GIF 或动态 WebP。')
     return await new Promise((resolve,reject)=>{
       const reader=new FileReader()
       reader.onload=()=>resolve(reader.result)
       reader.onerror=()=>reject(reader.error)
       reader.readAsDataURL(file)
     })
   }
   const canvas=document.createElement('canvas')
   const scale=Math.min(1,(sticker?512:1440)/Math.max(bitmap.width,bitmap.height))
   canvas.width=Math.max(1,Math.round(bitmap.width*scale))
   canvas.height=Math.max(1,Math.round(bitmap.height*scale))
   canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
   const src=canvas.toDataURL('image/webp',.88)
   if(!imageURL(src))throw Error('图片转换失败。')
   return src
 }finally{bitmap.close()}
}
