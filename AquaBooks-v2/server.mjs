import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {randomBytes} from 'node:crypto'
import {handle} from './api.mjs'
if(!process.env.ADMIN_PASSWORD){
 process.env.ADMIN_PASSWORD=randomBytes(14).toString('hex')
 console.log('Mật khẩu admin phiên này:',process.env.ADMIN_PASSWORD)
}
const db=new DatabaseSync('shop.sqlite')
db.exec('create table if not exists kv(k text primary key,v text,e text)')
const store={
 getWithMetadata(k){const r=db.prepare('select * from kv where k=?').get(k);return r?{data:JSON.parse(r.v),etag:r.e}:null},
 setJSON(k,v,o){let r=this.getWithMetadata(k);if(o.onlyIfNew?r:r?.etag!==o.onlyIfMatch)return {modified:false}
 db.prepare('insert or replace into kv values(?,?,?)').run(k,JSON.stringify(v),crypto.randomUUID());return {modified:true}},
 list({prefix}){return {blobs:db.prepare('select k as key from kv where k like ?').all(prefix+'%')}}
}
createServer(async(req,res)=>{
 try{
 const url=new URL(req.url,'http://localhost')
 if(url.pathname==='/.netlify/functions/shop'){
 let data=[],n=0;for await(const b of req){if((n+=b.length)>4200000){res.writeHead(413).end();return}data.push(b)}
 const out=await handle(new Request(url,{method:req.method,headers:req.headers,body:req.method==='POST'?Buffer.concat(data):undefined}),store)
 res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()));return}
 let path=url.pathname==='/'?'/index.html':url.pathname
 if(!/^\/(index.html|admin.html|app.js|style.css)$/.test(path))throw Error()
 res.setHeader('Content-Type',(path.endsWith('js')?'text/javascript':path.endsWith('css')?'text/css':'text/html')+'; charset=utf-8')
 res.end(readFileSync('public'+path))
 }catch{res.writeHead(404).end()}
}).listen(8787,'127.0.0.1',()=>console.log('http://127.0.0.1:8787   /admin.html'))
