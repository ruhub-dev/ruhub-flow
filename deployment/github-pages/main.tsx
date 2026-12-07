import React from 'react';
import {createRoot} from 'react-dom/client';
import {readBackend,setBackend} from '../../app/backend-runtime.ts';
import '../../app/globals.css';
import './connection.css';

const root=createRoot(document.getElementById('root')!);
const configured=import.meta.env.VITE_FLOW_API_ORIGIN||'auto';
const modulePromise=import('../../app/page');

async function boot(){
 if(configured!=='auto'){
  // New cloud deployment: bypass the Windows PC and the dynamic Cloudflare tunnel.
  if(!/^https:\/\/[^/]+\/functions\/v1\/ruhub-flow\/?$/.test(configured))
   throw Error('Invalid Supabase API URL');
  const {default:App}=await modulePromise;
  root.render(<App/>);
  return;
 }
 // Legacy Windows deployment is supported until the cloud migration is verified.
 const rootElement=()=>{
  root.render(<main className="flow-connect"><section><header><img src={import.meta.env.BASE_URL+'ruhub-logo.png'} alt="RUHUB"/><span>Flow<small>AV SYSTEM DESIGN</small></span></header><h1>Подключаемся к RUHUB Flow…</h1><p>Проверяем соединение с сервером на компьютере.</p><button onClick={()=>location.reload()}>Повторить</button></section></main>);
 };
 rootElement();
 try{
  const next=await readBackend(fetch,AbortSignal.timeout(8000));
  if(!next.online)throw Error('Компьютер с сервером недоступен');
  setBackend(next);
  const {default:App}=await modulePromise;
  root.render(<App/>);
  setInterval(async()=>{try{setBackend(await readBackend())}catch{}},10000);
 }catch(e){
  root.render(<main className="flow-connect"><section><h1>Нет подключения</h1><p>{e instanceof Error?e.message:'Сервер недоступен'}</p><button onClick={()=>location.reload()}>Повторить</button></section></main>);
 }
}
void boot().catch(e=>root.render(<main role="alert">Ошибка запуска: {String(e)}</main>));
