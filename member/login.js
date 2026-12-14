'use strict';
const hosted=!window.PawNative&&location.protocol.startsWith('http');
let offlineState=hosted?'准备离线中…':'';
function offlineLabel(){
 return hosted?'<span id="offlineState" role="status">'+offlineState+'</span>':''
}
async function prepareOffline(){
 function status(text){
   offlineState=text;
   const el=document.getElementById('offlineState')||document.getElementById('loginStatus');
   if(el)el.textContent=text
 }
 try{localStorage.getItem('pm.member.space')}catch{return status('仅临时保存')}
 if(!('serviceWorker' in navigator))return status('仅在线可用');
 const sw=navigator.serviceWorker;
 // A parent scope may already control this page before this app's first install.
 const installed=()=>sw.controller?.scriptURL===new URL('sw.js',location.href).href;
 const failed=()=>{if(!installed())status('请联网重开')};
 const ready=()=>status('离线可用');
 if(installed())ready();
 sw.addEventListener('controllerchange',()=>{if(installed())ready()});
 if(navigator.standalone)navigator.storage?.persist?.().catch(()=>{});
 try{
   const registration=await sw.register('sw.js');
   const worker=registration.installing;
   if(worker)worker.addEventListener('statechange',()=>{if(worker.state==='redundant')failed()});
   if(!worker&&!registration.active&&!registration.waiting)failed()
 }catch{failed()}
}
if(hosted)prepareOffline();

(async()=>{
 const form=document.querySelector('#loginForm'), pair=document.querySelector('#pair');
 const error=document.querySelector('#loginError'), field=document.querySelector('#pairCode');
 const standalone=navigator.standalone||matchMedia('(display-mode:standalone)').matches;
 const name='pm_install_member', folder=new URL('./',location.href).pathname;
 const encoder=new TextEncoder();
 if(!window.isSecureContext||!crypto.subtle){
   error.textContent='请使用 Safari 打开 HTTPS 安装链接。';return
 }
 // iOS 17.2+ copies cookies, but not localStorage, into a new Home Screen app.
 const cookie=document.cookie.split('; ').find(v=>v.startsWith(name+'='))?.slice(name.length+1);
 const incoming=location.hash.slice(1);
 let device;
 async function enable(value){
   if(!value||!/^[-_a-zA-Z0-9]{32}$/.test(value))return false;
   const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
   if(btoa(String.fromCharCode(...hash))!=='JfyU5NmiNWODOdQIFcxEg3OUYRUwm/1j68OqjDJIIpQ=')return false;
   device=value;error.textContent='';field.value='';
   try{
     localStorage.setItem(name,device);
     if(!standalone)document.cookie=name+'='+device+'; Path='+folder+'; Secure; Max-Age=86400; SameSite=Strict';
   }catch{error.textContent='当前浏览器无法保存记录，请开启本机存储。'}
   pair.hidden=true;form.hidden=false;
   document.querySelector('#guide').hidden=standalone||navigator.standalone!==false;
   return true
 }
 let saved;
 try{saved=localStorage.getItem(name)}catch{}
 if(!await enable(incoming)&&!await enable(saved)&&!await enable(cookie)){
   pair.hidden=false;
   if(standalone)document.querySelector('#pairText').textContent='请在 Safari 重新扫码，点「复制安装码」，再回到这里粘贴。'
 }
 if(incoming)history.replaceState(null,'',location.pathname);
 pair.onsubmit=async e=>{
   e.preventDefault();
   if(!await enable(field.value.trim()))error.textContent='安装码无效，请重新扫码。'
 };
 document.querySelector('#copyCode').onclick=async e=>{
   const button=e.currentTarget;
   try{await navigator.clipboard.writeText(device);button.textContent='已复制，请回到主屏幕打开爪伴'}
   catch{field.value=device;pair.hidden=false;field.select();error.textContent='请长按安装码并复制。'}
 };
 form.onsubmit=async e=>{
   e.preventDefault();
   const button=form.querySelector('button');
   if(button.disabled||!device)return;
   button.disabled=true;button.textContent='正在登录…';error.textContent='';
   try{
     const input=encoder.encode(JSON.stringify([device,form.elements.account.value.trim(),form.elements.password.value]));
     const material=await crypto.subtle.importKey('raw',input,'PBKDF2',false,['deriveKey']);
     const res=await fetch('app.bin',{credentials:'omit'});
     if(!res.ok)throw Error('download');
     const data=new Uint8Array(await res.arrayBuffer());
     const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:data.slice(0,16),iterations:600000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);
     const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(16,28)},key,data.subarray(28));
     const code=document.createElement('script');
     code.textContent=new TextDecoder().decode(plain);
     document.head.append(code);code.remove();
     if(!document.querySelector('#page').childElementCount)throw Error('startup');
     document.querySelector('#startStyle').remove();
     document.querySelector('#signin').remove();
     document.querySelector('#content').hidden=false
   }catch(err){
     error.textContent=err.name==='OperationError'?'账号或密码不正确。':'加载失败，请联网后重新打开。';
     form.elements.password.value='';button.disabled=false;button.textContent='登录'
   }
 };
})();
