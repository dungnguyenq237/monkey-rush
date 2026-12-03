import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=fileURLToPath(new URL("../",import.meta.url));
const mime={".html":"text/html; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".webp":"image/webp",".json":"application/json; charset=utf-8"};
const server=http.createServer(async(req,res)=>{
 try{
  if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405);res.end();return;}
  const pathname=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
  const file=path.resolve(root,"."+ (pathname==="/" ? "/index.html":pathname));
  if(!file.startsWith(root)||!mime[path.extname(file)]){res.writeHead(404);res.end();return;}
  const data=await readFile(file);
  res.writeHead(200,{"Content-Type":mime[path.extname(file)],"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});
  res.end(req.method==="HEAD"?undefined:data);
 }catch{res.writeHead(404);res.end("Not found");}
});
const port=Number(process.env.PORT)||4173;
server.listen(port,"127.0.0.1",()=>console.log("Monkey Rush: http://127.0.0.1:"+port));
