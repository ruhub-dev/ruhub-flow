// RUHUB Flow HTTP API. This application uses its own existing credentials
// and per-project session + capability checks; Supabase JWT verification is disabled.
import {db} from './db.ts';
import {corsOptions,corsResponse,allowedOrigin} from './lib/api-cors.ts';
import {authResponse} from './lib/auth-response.ts';
import {handleAccount} from './lib/account-service.ts';
import {handleLibrary} from './lib/library-service.ts';
import {projectHandler} from './lib/project-service.ts';
const FRONTEND='https://ruhub-dev.github.io';
const project=projectHandler(db);
const fail=(status:number,error:string)=>Response.json({error},{status,headers:{'Cache-Control':'no-store'}});
Deno.serve(async req=>{
 const origin=req.headers.get('Origin');
 if(req.method==='OPTIONS')return corsOptions(req,FRONTEND);
 if(origin&&origin!==FRONTEND)return fail(403,'Недопустимый источник запроса');
 if(!['GET','POST'].includes(req.method))return corsResponse(req,fail(405,'Метод недоступен'),FRONTEND);
 const original=new URL(req.url);
 // The Edge gateway may pass either the external URL or a route-relative URL.
 const prefix='/ruhub-flow';
 const index=original.pathname.lastIndexOf(prefix);
 const path=index>=0?original.pathname.slice(index+prefix.length):original.pathname;
 if(path==='/healthz')return corsResponse(req,Response.json({ok:true,service:'ruhub-flow-supabase'}),FRONTEND);
 if(!path.startsWith('/api/'))return corsResponse(req,fail(404,'Адрес не найден'),FRONTEND);
 try{
  const max=path.startsWith('/api/auth/')?4096:600000;
  if(req.method==='POST'&&!/^application\/json(?:;|$)/i.test(req.headers.get('Content-Type')||''))return corsResponse(req,fail(415,'Нужен JSON-запрос'),FRONTEND);
  const body=req.method==='POST'?await req.arrayBuffer():undefined;
  if(body&&body.byteLength>max)return corsResponse(req,fail(413,'Слишком большой запрос'),FRONTEND);
  const url=new URL('https://api.ruhub-flow.local'+path+original.search);
  const headers=new Headers(req.headers);
  // Headers that convey peer identity must be derived by the platform, not the browser.
  headers.set('CF-Connecting-IP',req.headers.get('x-real-ip')||req.headers.get('x-forwarded-for')?.split(',')[0]||'unknown');
  const internal=new Request(url,{method:req.method,headers,body:body?body:undefined});
  let response:Response;
  const action=/^\/api\/auth\/(register|login|recover)$/.exec(path)?.[1];
  if(action)response=await authResponse(internal,db,FRONTEND,action as 'register'|'login'|'recover');
  else if(path==='/api/account')response=await handleAccount(internal,db);
  else if(path==='/api/project')response=await project(internal);
  else if(path==='/api/library')response=await handleLibrary(internal,db);
  else response=fail(404,'Адрес не найден');
  return corsResponse(req,response,FRONTEND);
 }catch(e){
  console.error('RUHUB Flow API request failed',e instanceof Error?e.name:'unknown');
  return corsResponse(req,fail(503,'Сервер временно недоступен'),FRONTEND);
 }
});
