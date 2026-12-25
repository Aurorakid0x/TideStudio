const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const moduleApi={}
const source="export * from './studio/model';export * from './studio/mobile';export * from './studio/sim'"
new Function('module',require('esbuild').buildSync({stdin:{contents:source,resolveDir:process.cwd()},bundle:true,platform:'node',write:false}).outputFiles[0].text)(moduleApi)
const {book,choice,node,uid,settings,validate,inspect,script,startSession,advance}=moduleApi.exports
const b=book('海边的假期')
const intro=b.nodes[0],who=uid(),group=uid(),read=uid()
b.actors=[{name:'青禾',id:who,bio:'',initial:0}]
b.vars=[{name:'看过海边照片',id:read,initial:0}]
b.groups=[{id:group,name:'周末旅行群',members:[who]}]
intro.line='海岸车站';intro.choices=[{...choice('','收起手机'),silent:true}]
function post(name,channel,mode='hook'){
 const n={...node(intro.chapter),name,line:'先发一张照片。',kind:'phone',speaker:who,mobile:{...settings(mode,intro.id),group,channel}}
 b.nodes.push(n)
 return n
}
const dm=post('抵达海边','dm')
dm.mobile.history=[{who:'我',time:'昨天',text:'',readKey:read}]
dm.choices=[choice('','')]
post('旅途见闻','group')
const feed=post('海边日落','moments')
feed.choices=[choice('','')]
const out=post('主动分享','dm','outbound')
out.choices=[choice('','发送')]
out.line=''
const frame='21f904000a0000002c0000000001000100000202'
const gif=Buffer.from('47494638396101000100800000ffeeddaaddff'+frame+'440100'+frame+'4c01003b','hex')
const gifFile={name:'两帧.gif',mimeType:'image/gif',buffer:gif}
const tmp=structuredClone(b)
tmp.lockMedia={images:['file:///invalid']}
assert.throws(()=>validate(tmp))
delete tmp.lockMedia
tmp.nodes[1].choices[0].sticker='missing'
assert.throws(()=>validate(tmp))
delete tmp.nodes[1].choices[0].sticker
tmp.nodes[1].mobile.history[0].images=['data:image/svg+xml;base64,abc']
assert.throws(()=>validate(tmp))
;(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-gpu']})
 const p=await browser.newPage({viewport:{width:1460,height:936}})
 p.setDefaultTimeout(6500)
 const errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 const q=s=>p.locator(s).first(),click=(name,root=p)=>root.getByRole('button',{name,exact:true}).first().click()
 const save=name=>p.screenshot({path:'studio/'+name+'.local.png'})
 const sticker=async(root,name)=>{await click('表情包',root);await click('使用表情包 '+name,root)}
 const upload=async(root,files)=>{await root.getByLabel('添加图片',{exact:true}).setInputFiles(files);await root.locator('.media-strip img').first().waitFor()}
 const main=q('.compose .media-field'),mobile=q('.handset'),row=q('.past-line'),answer=q('.phone-choice')
 const select=name=>p.locator('.phone-list .letter').filter({hasText:name}).first().click()
 try{
 await p.goto(require('url').pathToFileURL(require('path').resolve('studio/index.html')).href)
 const data=await p.evaluate(d=>{
   localStorage.tideStudio=JSON.stringify(d)
   const canvas=document.createElement('canvas')
   canvas.width=480;canvas.height=325
   const c=canvas.getContext('2d')
   const sky=c.createLinearGradient(0,0,0,325)
   sky.addColorStop(0,'#31477d');sky.addColorStop(.7,'#f6a495');sky.addColorStop(1,'#495694')
   c.fillStyle=sky;c.fillRect(0,0,480,325)
   c.fillStyle='#fff1af';c.beginPath();c.arc(301,180,42,0,Math.PI*2);c.fill()
   c.fillStyle='#19586e';c.fillRect(0,218,480,107)
   for(let i=0;i<65;i++){c.fillStyle=i%2?'#83bcb5':'#e9b669';c.fillRect(30+(i*371)%420,220+(i*51)%102,22,2)}
   return canvas.toDataURL('image/png')
 },b)
 const image={name:'晚霞.png',mimeType:'image/png',buffer:Buffer.from(data.split(',')[1],'base64')}
 await p.reload()
 await click('手机')
 await p.getByLabel('消息内容').fill('')
 await p.getByLabel('消息内容').evaluate((el,src)=>{
   const clipboardData=new DataTransfer()
   const bytes=Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0))
   clipboardData.items.add(new File([bytes],'paste.png',{type:'image/png'}))
   el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,clipboardData}))
 },data)
 await main.locator('.media-strip img').waitFor()
 await click('移除图片 1',main)
 await upload(main,[image,gifFile])
 await click('前移图片 2',main)
 await click('后移图片 1',main)
 await sticker(main,'比心')
 await upload(row,image)
 await sticker(row,'收到')
 await click('表情包',answer)
 await answer.getByLabel('导入自定义表情包').setInputFiles(gifFile)
 await answer.locator('.media-strip img').waitFor()
 await click('表情包',main)
 await save('sticker-editor')
 await select('旅途见闻')
 await p.getByLabel('消息内容').fill('')
 await sticker(main,'两帧')
 await upload(main,image)
 await select('海边日落')
 await p.getByLabel('消息内容').fill('')
 await upload(main,image)
 await sticker(main,'晚安')
 await sticker(answer,'哈哈')
 await click('＋ NPC 评论')
 await sticker(main,'收到')
 await select('主动分享')
 await sticker(main,'疑问')
 await click('锁屏设置与预览')
 await upload(main,image)
 await sticker(main,'收到')
 await p.locator('.compose').getByLabel('以手机锁屏开场').check()
 for(const name of ['抵达海边','海边日落','旅途见闻'])await p.locator('.lock-entry').filter({hasText:name}).locator('input').check()
 await save('lock-editor')
 await click('关闭')
 await p.waitForTimeout(520)
 await p.reload()
 const saved=validate(await p.evaluate(()=>JSON.parse(localStorage.tideStudio)))
 assert.deepEqual(inspect(saved),[])
 assert.equal(saved.stickers.length,1)
 assert.equal(saved.stickers[0].src,'data:image/gif;base64,'+gif.toString('base64'))
 assert.equal(saved.nodes[1].mobile.images[1],saved.stickers[0].src)
 assert.match(script(saved),/表情包/)
 assert.equal(advance(saved,startSession(saved)).values[read],0)
 await click('保存')
 const download=p.waitForEvent('download')
 await click('另存完整备份')
 const backup=validate(JSON.parse(fs.readFileSync(await (await download).path(),'utf8')))
 assert.deepEqual(backup.stickers,saved.stickers)
 assert.deepEqual(backup.lockMedia,saved.lockMedia)
 await click('关闭')
 await click('试玩')
 const alert=p.locator('.notice-card').filter({hasText:'青禾'}).last()
 await save('lock')
 await click('查看通知图片',alert)
 await click('下一张')
 await p.keyboard.press('Escape')
 await click('查看通知表情包',alert)
 await click('关闭大图')
 await click('显示调试')
 assert.match(await q('.sim-stats').innerText(),/看过海边照片\s*0/)
 await alert.locator('.notice-main').click()
 await mobile.locator('.my-answer .pics img').first().waitFor()
 await mobile.locator('.my-answer .pics img').first().scrollIntoViewIfNeeded()
 await p.waitForFunction(()=>document.querySelector('.sim-stats').textContent.includes('看过海边照片 1'))
 await click('[表情包]',mobile)
 await mobile.locator('.reply-list .my-answer .sent-sticker').waitFor()
 await click('发送表情包 →',mobile)
 await mobile.locator('[aria-label="查看表情包 疑问"]').waitFor()
 await click('朋友圈',mobile)
 await click('评论 · [表情包]',mobile)
 await mobile.locator('.feed-post .my-answer .sent-sticker').waitFor()
 await save('sticker-moments')
 await click('微信',mobile)
 await click(/周末旅行群/,mobile)
 assert.equal(await mobile.locator('.pics img').count(),1)
 assert.equal(await mobile.locator('.sent-sticker img').count(),1)
 await click('关闭')
 await click('作品库')
 await click('图文与锁屏示例')
 await click('试玩')
 await save('lock-demo')
 await p.locator('.notice-main').filter({hasText:'门口亮起来了'}).click()
 await click('收到！',mobile)
 await mobile.locator('.my-answer .sent-sticker').waitFor()
 await click('关闭')
 await click('手机')
 await select('小林的照片')
 await click('表情包',main)
 await p.locator('.phone-list').evaluate(el=>el.scrollTop=0)
 await p.locator('.phone-body').evaluate(el=>el.scrollTop=0)
 await save('media-demo')
 assert.deepEqual(errors,[])
 console.log('PASS image-only messages and replies, sticker reuse, animated GIF, lock wallpaper and notifications, history, read gate, chat, moments, backup and reload')
 }catch(e){await save('media-error');throw e}finally{await browser.close()}
})()
