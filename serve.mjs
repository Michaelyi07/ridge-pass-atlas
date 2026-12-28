import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript'};
const server=createServer(async(req,res)=>{
 if(req.url==='/'){res.writeHead(302,{Location:'/reference/index.html'});res.end();return}
 const path=req.url;
 if(!/^\/(inputs|reference)\/[A-Za-z0-9_-]+\.(js|css|html)$/.test(path)){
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
