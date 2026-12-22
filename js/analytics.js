/* Pelusko: Google Analytics 4 con aviso de cookies.
   Analytics solo se carga si el cliente pulsa "Aceptar". */
(function(){
var GA_ID='G-XVYT2E83BM', GTM_ID='GTM-TVKTSHCX', PIXEL_ID='1697227275128001', KEY='pelusko_cookies', loaded=false;
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments)}
window.gtag=window.gtag||gtag;

function choice(){try{return localStorage.getItem(KEY)}catch(e){return null}}
function setChoice(v){try{localStorage.setItem(KEY,v)}catch(e){}}

function load(){
  if(loaded)return;loaded=true;
  gtag('consent','default',{analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'denied'});
  gtag('js',new Date());
  gtag('config',GA_ID,{anonymize_ip:true});
  var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id='+GA_ID;
  document.head.appendChild(s);
  /* Etiqueta de Google Ads (contenedor creado por Google Ads) */
  dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});
  var g=document.createElement('script');g.async=true;g.src='https://www.googletagmanager.com/gtm.js?id='+GTM_ID;document.head.appendChild(g);
  /* Píxel de Meta (solo Pelusko) */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
  fbq('init',PIXEL_ID);fbq('track','PageView');
  flush();
}

/* Eventos de la tienda: se guardan y se envían solo si hay permiso */
var queue=[];
var FB={add_to_cart:'AddToCart',add_to_wishlist:'AddToWishlist',begin_checkout:'InitiateCheckout',purchase:'Purchase',view_cart:null,remove_from_cart:null};
function fbSend(ev,p){var n=FB[ev];if(!n||!window.fbq)return;
  var o={currency:p.currency||'EUR',value:p.value||0,content_type:'product',contents:(p.items||[]).map(function(i){return{id:i.meta_id||i.item_id,quantity:i.quantity,item_price:i.price}}),content_ids:(p.items||[]).map(function(i){return i.meta_id||i.item_id})};
  if(n==='Purchase'&&p.transaction_id)fbq('track',n,o,{eventID:p.transaction_id});else fbq('track',n,o)}
function flush(){while(queue.length){var q=queue.shift();gtag('event',q[0],q[1]);fbSend(q[0],q[1])}}
window.pkGA=function(ev,params){
  try{if(ev==='add_to_cart'){var it=(params&&params.items||[])[0]||{};window.pkCount('carrito',String(it.item_name||it.item_id||'').slice(0,120))}else if(ev==='begin_checkout')window.pkCount('pago','')}catch(e){}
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
  d.innerHTML='<b>🍪 ¿Nos dejas medir las visitas?</b><p>Usamos Google Analytics, Google Ads y el píxel de Meta para saber cuánta gente entra, qué productos gustan más y si nuestros anuncios funcionan. Solo se activan si aceptas. <a href="/privacidad#cookies">Más información</a></p><div class="bt"><button type="button" class="no">Rechazar</button><button type="button" class="ok">Aceptar</button></div>';
  document.body.appendChild(d);
  d.querySelector('.ok').onclick=function(){setChoice('si');d.remove();load()};
  d.querySelector('.no').onclick=function(){setChoice('no');d.remove();borrar()};
}
/* Si rechaza después de haber aceptado, borramos las cookies de Analytics */
function borrar(){
  var host=location.hostname.replace(/^www\./,'');
  document.cookie.split(';').forEach(function(c){var n=c.split('=')[0].trim();
    if(/^_ga|^_gcl|^_fbp|^_fbc/.test(n)){['', '.'+host, host].forEach(function(dm){document.cookie=n+'=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'+(dm?'; domain='+dm:'')})}});
}
/* Enlace "Configurar cookies" en el pie para cambiar de opinión */
function footerLink(){
  var f=document.querySelector('footer .wrap span:last-child');if(!f||f.querySelector('.pk-ck'))return;
  var a=document.createElement('a');a.href='#';a.className='pk-ck';a.textContent='Configurar cookies';
  a.onclick=function(e){e.preventDefault();banner()};
  f.appendChild(document.createTextNode(' · '));f.appendChild(a);
}

/* Contador propio: no guarda nada en el navegador ni datos personales */
function enviar(datos){
  try{
    var ua=navigator.userAgent||'';
    if(navigator.webdriver||/bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(ua))return;
    try{if(localStorage.getItem('pk_admin')==='1')return}catch(e){}
    var cfg=window.PELUSKO_CFG;if(!cfg||!cfg.supabaseUrl)return;
    datos.disp=/ipad|tablet/i.test(ua)?'tablet':(/mobi|android|iphone/i.test(ua)?'movil':'ordenador');
    datos.ruta=(location.pathname||'/').slice(0,200);
    fetch(cfg.supabaseUrl+'/functions/v1/visita',{method:'POST',keepalive:true,credentials:'omit',headers:{'Content-Type':'text/plain'},body:JSON.stringify(datos)}).catch(function(){});
  }catch(e){}
}
var origenVisita='directo';
window.pkCount=function(tipo,producto){enviar({tipo:tipo,producto:producto||'',origen:origenVisita})};
function contar(){
  try{
    var ua=navigator.userAgent||'';
    if(navigator.webdriver||/bot|crawl|spider|slurp|lighthouse|headless|preview/i.test(ua))return;
    var cfg=window.PELUSKO_CFG;if(!cfg||!cfg.supabaseUrl)return;
    var q=new URLSearchParams(location.search), o=q.get('utm_source')||'', r='';
    try{r=document.referrer?new URL(document.referrer).hostname.replace(/^www\./,''):''}catch(e){}
    if(!o){
      if(!r)o='directo';
      else if(r.indexOf(location.hostname.replace(/^www\./,''))>-1)o='interno';
      else if(/instagram/.test(r))o='instagram';
      else if(/facebook|fb\.com|messenger/.test(r))o='facebook';
      else if(/google\./.test(r))o='google';
      else if(/tiktok/.test(r))o='tiktok';
      else if(/temu/.test(r))o='temu';
      else if(/pinterest/.test(r))o='pinterest';
      else if(/whatsapp|wa\.me/.test(r))o='whatsapp';
      else if(/bing|duckduckgo|yahoo|ecosia/.test(r))o='buscadores';
      else o=r.slice(0,40);
    }
    o=String(o).toLowerCase().slice(0,40);
    origenVisita=o;
    enviar({tipo:'visita',origen:o});
  }catch(e){}
}

function start(){
  contar();
  footerLink();
  var c=choice();
  if(c==='si')load();else if(c!=='no')banner();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
