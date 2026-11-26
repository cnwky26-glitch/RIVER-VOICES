import http from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {stat} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {riverApi} from './api.mjs';

const client = fileURLToPath(new URL('../dist/client/',import.meta.url));
const mime = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf','.m4a':'audio/mp4','.ico':'image/x-icon'};
async function serve(req,res) {
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405);res.end();return;}
  let pathname;
  try {pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}
  catch {res.writeHead(400);res.end('Invalid URL');return;}
  let file=path.resolve(client,'.'+pathname);
  if(file!==path.resolve(client)&&!file.startsWith(client)){res.writeHead(403);res.end();return;}
  if(!path.extname(pathname))file=path.join(client,'index.html');
  let info;
  try {info=await stat(file);}
  catch(error){if(error.code!=='ENOENT')throw error;res.writeHead(404);res.end('Not found');return;}
  if(!info.isFile()){res.writeHead(404);res.end('Not found');return;}
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':info.size,'X-Content-Type-Options':'nosniff','Cache-Control':file.endsWith('index.html')?'no-cache':'public, max-age=3600'});
  if(req.method==='HEAD')res.end();else createReadStream(file).pipe(res);
}
const server=http.createServer((req,res)=>{
  riverApi(req,res,()=>serve(req,res)).catch(error=>{
    console.error('Website request failed:',error);
    if(!res.headersSent)res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'});
    res.end('网站服务暂时不可用，请稍后重试。');
  });
});
const port=Number(process.env.PORT||3000);
server.listen(port,process.env.HOST||'0.0.0.0',()=>console.log('River Voices website listening on port '+port));
