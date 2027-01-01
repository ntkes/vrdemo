const http=require('node:http')
const fs=require('node:fs')
const path=require('node:path')
const files=new Map([['/','index.html'],...['index.html','three.module.min.js','app.js','scene.js','river.js','city.js','toys.js','shark.js','THREE-LICENSE.txt'].map(name=>['/'+name,name])])
http.createServer((req,res)=>{
  const name=files.get(req.url.split('?')[0])
  if(!name)return res.writeHead(404).end()
  const type=name.endsWith('.js')?'text/javascript':name.endsWith('.html')?'text/html':'text/plain'
  res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'})
  res.end(fs.readFileSync(path.join(__dirname,name)))
}).listen(8080,'127.0.0.1',()=>console.log('Open http://localhost:8080 in Quest Browser. Ctrl+C to stop.'))
