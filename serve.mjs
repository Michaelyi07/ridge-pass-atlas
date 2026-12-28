import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript'};
const pages=new Set(['/reference/index.html','/reference/pass.css','/reference/geo.js','/reference/pass.js','/inputs/terrain.js']);
const server=createServer(async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src data:; frame-ancestors 'none'; base-uri 'none'");
 if(req.headers.host!=='127.0.0.1:'+server.address().port){res.writeHead(403);res.end();return}
 if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return}
 if(req.url==='/'){res.writeHead(302,{Location:'/reference/index.html'});res.end();return}
 const path=req.url;
 if(!pages.has(path)){
  res.writeHead(404);res.end();return;
 }
 try{
  const bytes=await readFile(new URL('.'+path,import.meta.url),{signal:AbortSignal.timeout(4000)});
  res.writeHead(200,{'Content-Type':types[extname(path)]+'; charset=utf-8','Cache-Control':'no-store'});
  res.end(bytes);
 }catch{res.writeHead(404);res.end()}
});
server.requestTimeout=8000;
server.headersTimeout=6000;
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/reference/index.html'));
