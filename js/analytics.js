/* Pelusko: Google Analytics 4 con aviso de cookies.
   Analytics solo se carga si el cliente pulsa "Aceptar". */
(function(){
var GA_ID='G-XVYT2E83BM', KEY='pelusko_cookies', loaded=false;
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments)}
window.gtag=window.gtag||gtag;

function choice(){try{return localStorage.getItem(KEY)}catch(e){return null}}
function setChoice(v){try{localStorage.setItem(KEY,v)}catch(e){}}

function load(){
  if(loaded)return;loaded=true;
  gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
  gtag('js',new Date());
  gtag('config',GA_ID,{anonymize_ip:true});
  var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;
  document.head.appendChild(s);
  flush();
}

/* Eventos de la tienda: se guardan y se envían solo si hay permiso */
var queue=[];
function flush(){while(queue.length){var q=queue.shift();gtag('event',q[0],q[1])}}
window.pkGA=function(ev,params){
  if(choice()!=='si')return;
  queue.push([ev,params||{}]);
  if(loaded)flush();
};

/* ---- aviso de cookies ---- */
var css='#pk-cookies{position:fixed;left:16px;right:16px;bottom:16px;z-index:3000;max-width:560px;margin:0 auto;background:#fff;color:#23305C;border:2px solid #23305C;border-radius:20px;box-shadow:0 12px 40px rgba(35,48,92,.22);padding:18px 20px;font-size:15px;line-height:1.45}'+
'#pk-cookies b{display:block;font-size:17px;margin-bottom:4px}#pk-cookies p{margin:0 0 12px}#pk-cookies a{color:#23305C}'+
'#pk-cookies .bt{display:flex;gap:10px;flex-wrap:wrap}#pk-cookies button{flex:1;min-width:120px;font:inherit;font-weight:700;padding:11px 16px;border-radius:999px;cursor:pointer;border:2px solid #23305C}'+
'#pk-cookies .ok{background:#23305C;color:#fff}#pk-cookies .no{background:#fff;color:#23305C}';
function banner(){
  if(document.getElementById('pk-cookies'))return;
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  var d=document.createElement('div');d.id='pk-cookies';d.setAttribute('role','dialog');d.setAttribute('aria-label','Aviso de cookies');
  d.innerHTML='<b>🍪 ¿Nos dejas medir las visitas?</b><p>Usamos Google Analytics para saber cuánta gente entra y qué productos gustan más, y así mejorar la tienda. Solo se activa si aceptas. <a href="/privacidad#cookies">Más información</a></p><div class="bt"><button type="button" class="no">Rechazar</button><button type="button" class="ok">Aceptar</button></div>';
  document.body.appendChild(d);
  d.querySelector('.ok').onclick=function(){setChoice('si');d.remove();load()};
  d.querySelector('.no').onclick=function(){setChoice('no');d.remove();borrar()};
}
/* Si rechaza después de haber aceptado, borramos las cookies de Analytics */
function borrar(){
  var host=location.hostname.replace(/^www\./,'');
  document.cookie.split(';').forEach(function(c){var n=c.split('=')[0].trim();
    if(/^_ga/.test(n)){['', '.'+host, host].forEach(function(dm){document.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+(dm?'; domain='+dm:'')})}});
}
/* Enlace "Configurar cookies" en el pie para cambiar de opinión */
function footerLink(){
  var f=document.querySelector('footer .wrap span:last-child');if(!f||f.querySelector('.pk-ck'))return;
  var a=document.createElement('a');a.href='#';a.className='pk-ck';a.textContent='Configurar cookies';
  a.onclick=function(e){e.preventDefault();banner()};
  f.appendChild(document.createTextNode(' · '));f.appendChild(a);
}

function start(){
  footerLink();
  var c=choice();
  if(c==='si')load();else if(c!=='no')banner();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
