const fs=require("node:fs")
const out=require("esbuild").buildSync({entryPoints:["studio/editor.jsx"],bundle:true,write:false,outdir:"dist",minify:true,legalComments:"inline",define:{"process.env.NODE_ENV":'"production"'}}).outputFiles
const file=ext=>out.find(f=>f.path.endsWith(ext)).text
fs.writeFileSync("studio/index.html",'<!DOCTYPE html><html lang="zh-CN"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>潮汐 · 剧情工作台</title><style>'+file(".css")+'</style><div id="root"></div><script>'+file(".js").replace(/<\/script/gi,"<\\/script")+'</script></html>')
