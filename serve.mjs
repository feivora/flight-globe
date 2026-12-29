import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'

const types = {'index.html':'text/html','flight-globe.js':'text/javascript','README.md':'text/plain','LICENSE':'text/plain','SOURCES.md':'text/plain','preview.gif':'image/gif'}
createServer(async (req,res)=>{
  const path = req.url.split('?')[0].slice(1) || 'index.html'
  if (Object.hasOwn(types,path)) {
    try {
      const file = await readFile(new URL(path,import.meta.url))
      res.writeHead(200,{'Content-Type':types[path]+'; charset=utf-8','Cache-Control':'no-store'})
      return res.end(file)
    } catch {}
  }
  res.writeHead(404).end()
}).listen(4783,'127.0.0.1',()=>console.log('http://127.0.0.1:4783/'))
