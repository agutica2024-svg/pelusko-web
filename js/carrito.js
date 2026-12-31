/* Pelusko: carrito de la tienda y pago con Stripe (función "checkout" de Supabase) */
(function(){
var KEY='pelusko_cart', CAT=null;
var CFG=window.PELUSKO_CFG||{};
function eur(n){return Number(n||0).toFixed(2).replace('.',',')+' €'}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function get(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}paint()}
function cat(){if(CAT)return Promise.resolve(CAT);return fetch('/productos.json?v=48').then(function(r){return r.json()}).then(function(d){CAT={};d.forEach(function(p){CAT[p.id]=p});return CAT})}
function gaItem(it){var p=CAT&&CAT[it.id];var v=p&&p.vars[it.v];var pr=v?(it.s&&v.sub?v.sub:v.precio):0;
  var mid=p&&p.vars&&p.vars.length>1?it.id+'-'+((it.v|0)+1):it.id;
  return{meta_id:mid,item_id:it.id,item_name:p?p.nombre:it.id,item_brand:p?p.marca:'',item_category:p?p.cat:'',item_variant:[v&&v.t,it.o].filter(Boolean).join(' · '),price:Number(pr)||0,quantity:it.q||1}}
function ga(ev,items){if(!window.pkGA)return;cat().then(function(){var its=items.map(gaItem);
  window.pkGA(ev,{currency:'EUR',value:Math.round(its.reduce(function(s,x){return s+x.price*x.quantity},0)*100)/100,items:its})})}
function line(it){var p=CAT&&CAT[it.id];if(!p)return null;var v=p.vars[it.v];if(!v||!v.precio)return null;var pr=it.s&&v.sub?v.sub:v.precio;return{p:p,v:v,pr:pr}}

function add(it){
  var a=get(),k=a.findIndex(function(x){return x.id===it.id&&x.v===it.v&&(x.o||'')===(it.o||'')&&!!x.s===!!it.s});
  if(k>-1)a[k].q=Math.min(20,a[k].q+(it.q||1));else a.push({id:it.id,v:it.v,o:it.o||'',s:!!it.s,q:it.q||1});
  save(a); open();
  ga('add_to_cart',[{id:it.id,v:it.v,o:it.o||'',s:!!it.s,q:it.q||1}]);
}
window.PeluskoCart={add:add,open:open};window.PeluskoCartRender=function(){paint()};

/* ---- icono y panel ---- */
function setup(){
  var c=document.querySelector('.nav .cart');
  if(c){c.setAttribute('href','#carrito');c.setAttribute('aria-label','Carrito');
    if(!c.querySelector('.count')){var s=document.createElement('span');s.className='count';s.hidden=true;c.appendChild(s)}
    c.addEventListener('click',function(e){e.preventDefault();open()});}
  var d=document.createElement('div');d.id='pk-cart';d.hidden=true;
  d.innerHTML='<div class="pk-cart-bg"></div><aside role="dialog" aria-label="Tu carrito"><div class="hd"><strong>Tu carrito</strong><button type="button" class="x" aria-label="Cerrar">×</button></div><div class="list"></div><div class="ft"><div class="tot"><span>Total</span><strong>0,00 €</strong></div><p class="note">Envío gratis a península y Baleares. Si tienes un código de descuento, al pagar escribe primero tu correo y luego el código.</p><p class="msg"></p><button type="button" class="btn primary pay">Pagar</button></div></aside>';
  document.body.appendChild(d);
  d.querySelector('.pk-cart-bg').onclick=close;d.querySelector('.x').onclick=close;
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  d.querySelector('.pay').onclick=pay;
  d.querySelector('.list').addEventListener('click',function(e){var b=e.target.closest('button[data-i]');if(!b)return;var a=get(),i=+b.dataset.i;
    var it=a[i],antes=it.q;
    if(b.dataset.a==='mas')a[i].q=Math.min(20,a[i].q+1);else if(b.dataset.a==='menos')a[i].q--;else a[i].q=0;
    if(a[i].q>antes)ga('add_to_cart',[{id:it.id,v:it.v,o:it.o,s:it.s,q:1}]);else if(a[i].q<antes)ga('remove_from_cart',[{id:it.id,v:it.v,o:it.o,s:it.s,q:antes-a[i].q}]);
    save(a.filter(function(x){return x.q>0}))});
  if(location.hash==='#carrito')open();
  paint();
}
function open(){var d=document.getElementById('pk-cart');if(!d)return;var ya=!d.hidden;d.hidden=false;document.body.classList.add('cart-abierto');cat().then(paint);if(!ya&&get().length)ga('view_cart',get())}
function close(){var d=document.getElementById('pk-cart');if(d)d.hidden=true;document.body.classList.remove('cart-abierto')}
function paint(){
  var a=get(),n=a.reduce(function(s,x){return s+x.q},0),c=document.querySelector('.nav .cart .count');
  if(c){c.textContent=n;c.hidden=!n}
  var d=document.getElementById('pk-cart');if(!d||d.hidden||(!CAT&&a.length))return;
  var tot=0,list=d.querySelector('.list');
  list.innerHTML=a.length?a.map(function(it,i){var l=line(it);if(!l)return'';tot+=l.pr*it.q;
    return '<div class="it"><img src="'+esc(l.p.img)+'" alt=""><div><strong>'+esc(l.p.nombre)+'</strong><small>'+esc([l.v.t,it.o].filter(Boolean).join(' · '))+(it.s?'<br><b class="sub">🔁 Cada mes</b>':'')+'</small>'+
      '<div class="q"><button type="button" data-i="'+i+'" data-a="menos" aria-label="Quitar uno">−</button><span>'+it.q+'</span><button type="button" data-i="'+i+'" data-a="mas" aria-label="Añadir uno">+</button><button type="button" class="del" data-i="'+i+'" data-a="del">Quitar</button></div></div><b>'+eur(l.pr*it.q)+'</b></div>'}).join('')
    :'<div class="pk-empty"><div style="font-size:54px;line-height:1">🛒</div><p class="empty"><strong>Tu carrito está vacío</strong><br>Todavía no has añadido nada. ¡Echa un vistazo a camas, juguetes y más para tu peludo!</p><a class="btn primary" href="/tienda/">Ir a la tienda</a></div>';
  d.querySelector('.tot strong').textContent=eur(tot);
  d.querySelector('.pay').disabled=!a.length;
  var subs=a.some(function(x){return x.s});
  d.querySelector('.note').innerHTML='Envío gratis a península y Baleares. Si tienes un código de descuento, al pagar escribe primero tu correo y luego el código.'+(subs?'<br><b>🔁 Los productos con suscripción se cobran y se envían cada mes.</b> Puedes cancelarla cuando quieras.':'');
  var q=window.PK_REGALOS;
  if(a.length&&q>0){var falta=25-tot;d.querySelector('.note').innerHTML+='<br><b style="color:#C8102E">'+(falta<=0?'🎁 ¡Tu pedido entra en el regalo del quitapelos! Quedan '+q+'.':'🎁 Te faltan '+eur(falta)+' para llevarte el quitapelos de regalo (quedan '+q+').')+'</b>';}
}
function pay(){
  var d=document.getElementById('pk-cart'),b=d.querySelector('.pay'),m=d.querySelector('.msg');
  var items=get().map(function(x){return{id:x.id,v:x.v,o:x.o,s:x.s,q:x.q}});if(!items.length)return;
  b.disabled=true;b.textContent='Abriendo el pago…';m.textContent='';
  ga('begin_checkout',get());
  cat().then(function(){var its=get().map(gaItem);try{localStorage.setItem('pelusko_ga_co',JSON.stringify({t:Date.now(),items:its,value:Math.round(its.reduce(function(s,x){return s+x.price*x.quantity},0)*100)/100}))}catch(e){}});
  var email=(window.Pelusko&&window.Pelusko.user&&window.Pelusko.user.email)||'';
  fetch(CFG.supabaseUrl+'/functions/v1/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:items,email:email})})
    .then(function(r){return r.json()}).then(function(j){if(j.url){location.href=j.url}else throw new Error(j.error||'error')})
    .catch(function(e){b.disabled=false;b.textContent='Pagar';m.textContent=(e&&e.message&&e.message!=='error'?e.message+'. ':'')+'No se ha podido abrir el pago. Inténtalo de nuevo o escríbenos a info@peluskoshop.com.'});
}
/* Compra terminada: en /gracias/ enviamos la compra a Analytics una sola vez */
(function(){if(!/^\/gracias/.test(location.pathname)||!window.pkGA)return;
  try{var co=JSON.parse(localStorage.getItem('pelusko_ga_co')||'null');localStorage.removeItem('pelusko_ga_co');
    if(co&&co.items&&co.items.length&&Date.now()-co.t<864e5){var id=new URLSearchParams(location.search).get('pedido')||('pk-'+co.t);
      window.pkGA('purchase',{transaction_id:id,currency:'EUR',value:co.value,shipping:0,items:co.items})}}catch(e){}})();
window.addEventListener('storage',function(e){if(e.key===KEY)paint()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();

/* Nieve de Navidad (del 1 de diciembre al 7 de enero) */
(function(){
  var d=new Date(),m=d.getMonth(),day=d.getDate();
  if(!((m===11)||(m===0&&day<=7)))return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  function start(){
    var c=document.createElement('canvas');c.id='pk-nieve';c.setAttribute('aria-hidden','true');
    c.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:150';
    document.body.appendChild(c);
    var x=c.getContext('2d'),W,H,dpr=Math.min(window.devicePixelRatio||1,2),F=[];
    function size(){W=innerWidth;H=innerHeight;c.width=W*dpr;c.height=H*dpr;x.setTransform(dpr,0,0,dpr,0,0)}
    size();addEventListener('resize',size);
    var N=W<700?22:45;
    function nuevo(top){return{x:Math.random()*W,y:top?-20:Math.random()*H,r:9+Math.random()*12,v:.4+Math.random()*.9,o:Math.random()*6.28,a:.5+Math.random()*.5,g:Math.random()<.55}}
    for(var i=0;i<N;i++)F.push(nuevo(false));
    var on=true;document.addEventListener('visibilitychange',function(){on=!document.hidden;if(on)requestAnimationFrame(loop)});
    function loop(){
      if(!on)return;
      x.clearRect(0,0,W,H);
      for(var i=0;i<F.length;i++){var f=F[i];f.y+=f.v;f.o+=.012;f.x+=Math.sin(f.o)*.5;
        if(f.y>H+20){F[i]=nuevo(true);continue}
        x.globalAlpha=f.a;
        if(f.g){x.font=f.r*1.8+'px sans-serif';x.fillStyle='#9CC8EC';x.shadowColor='rgba(35,48,92,.25)';x.shadowBlur=3;x.fillText('❄',f.x,f.y)}
        else{x.beginPath();x.arc(f.x,f.y,f.r/4,0,6.28);x.fillStyle='#fff';x.shadowColor='rgba(35,48,92,.35)';x.shadowBlur=4;x.fill()}
      }
      x.globalAlpha=1;x.shadowBlur=0;requestAnimationFrame(loop);
    }
    requestAnimationFrame(loop);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();

/* Enlaces de Google Shopping: /tienda/x#ID-N abre el producto con la talla N ya elegida */
(function(){var m=location.hash.match(/^#([a-z]\d+)(?:-(\d+))?$/i);if(!m)return;
function go(){var a=document.getElementById(m[1]);if(!a)return;var s=a.querySelector('select[data-sel]');
var op=m[2]&&s&&s.querySelector('option[value="'+(+m[2]-1)+'"]');if(op){s.value=op.value;s.dispatchEvent(new Event('change',{bubbles:true}))}
a.scrollIntoView({block:'center'});a.style.outline='3px solid #EE6B4D';a.style.outlineOffset='4px';setTimeout(function(){a.style.outline=''},3000)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(go,50)});else setTimeout(go,50)})();

/* App instalable: service worker + botón «Instalar Pelusko» */
(function(){
if(!('serviceWorker' in navigator))return;
window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});
var std=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;if(std)return;
var KEY='pelusko_app_oculta';try{if(localStorage.getItem(KEY)&&Date.now()-(+localStorage.getItem(KEY))<7*864e5)return}catch(e){}
var ios=/iphone|ipad|ipod/i.test(navigator.userAgent),mov=/android|iphone|ipad|ipod/i.test(navigator.userAgent),ev=null;
function bar(txt,btn,fn){if(document.getElementById('pk-app'))return;if(document.getElementById('pk-cookies')){setTimeout(function(){bar(txt,btn,fn)},3000);return}var d=document.createElement('div');d.id='pk-app';
d.innerHTML='<img src="/icon-192.png" alt=""><div><b>App de Pelusko</b><span>'+txt+'</span></div>'+(btn?'<button type="button" class="ok">'+btn+'</button>':'')+'<button type="button" class="x" aria-label="Cerrar">×</button>';
var s=document.createElement('style');s.textContent='#pk-app{position:fixed;left:12px;right:12px;bottom:12px;z-index:9998;display:flex;align-items:center;gap:10px;background:#fff;color:#1F2A5C;border-radius:18px;padding:10px 12px;box-shadow:0 8px 30px rgba(31,42,92,.25);font-size:14px;max-width:520px;margin:0 auto}#pk-app img{width:42px;height:42px;border-radius:10px}#pk-app div{flex:1;display:flex;flex-direction:column;line-height:1.25}#pk-app span{font-size:12.5px;color:#5A6380}#pk-app .ok{background:#EE6B4D;color:#fff;border:0;border-radius:999px;padding:9px 14px;font-weight:700;font-size:14px;cursor:pointer}#pk-app .x{background:none;border:0;font-size:22px;color:#8C93AD;cursor:pointer;padding:0 4px}';
document.head.appendChild(s);document.body.appendChild(d);
d.querySelector('.x').onclick=function(){d.remove();try{localStorage.setItem(KEY,Date.now())}catch(e){}};
if(btn)d.querySelector('.ok').onclick=fn}
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;
  setTimeout(function(){bar('Instálala gratis en tu móvil','Instalar',function(){ev.prompt();ev.userChoice.finally(function(){var d=document.getElementById('pk-app');if(d)d.remove()})})},4000)});
if(ios&&mov)setTimeout(function(){bar('Pulsa <b>Compartir</b> ⬆️ y luego <b>«Añadir a pantalla de inicio»</b>')},5000);
})();

/* «También por unidad»: elige la opción de una unidad en la tarjeta */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-ud]');if(!b)return;var s=document.querySelector('select[data-sel="'+b.getAttribute('data-ud')+'"]');if(!s)return;s.value=b.getAttribute('data-v');s.dispatchEvent(new Event('change',{bubbles:true}));s.focus()});
/* Stock según Yagu: tallas/colores agotados */
(function(){
  var ST=null;
  function agot(pid,v,col){var s=ST&&ST[pid];if(!s)return false;if(s.v&&s.v.indexOf(v)>-1)return true;if(s.c&&col&&s.c[col]&&s.c[col].indexOf(v)>-1)return true;return false}
  function colOf(pid){var o=document.querySelector('select[data-opt="'+pid+'"]');return o?(o.options[o.selectedIndex]||{}).text:''}
  function upd(pid){var sel=document.querySelector('select[data-sel="'+pid+'"]'),btn=document.querySelector('[data-add="'+pid+'"]'),col=colOf(pid),hay=false;
    if(sel){[].forEach.call(sel.options,function(op){if(!op.hasAttribute('data-t0'))op.setAttribute('data-t0',op.textContent);var a=agot(pid,+op.value,col);op.disabled=a;op.textContent=op.getAttribute('data-t0')+(a?' · agotado':'');if(!a)hay=true});
      if(sel.options[sel.selectedIndex]&&sel.options[sel.selectedIndex].disabled){var f=[].find.call(sel.options,function(o){return !o.disabled});if(f){sel.value=f.value;sel.dispatchEvent(new Event('change',{bubbles:true}))}}
      document.querySelectorAll('[data-ud="'+pid+'"]').forEach(function(u){u.style.display=agot(pid,+u.getAttribute('data-v'),col)?'none':'block'})}
    else hay=!agot(pid,0,col);
    if(btn){if(!btn.hasAttribute('data-l0'))btn.setAttribute('data-l0',btn.textContent);btn.disabled=!hay;btn.textContent=hay?btn.getAttribute('data-l0'):'Agotado';btn.style.opacity=hay?'':'.5'}}
  function ini(){if(!ST)return;Object.keys(ST).forEach(upd)}
  document.addEventListener('change',function(e){var t=e.target;if(t&&t.matches&&t.matches('select[data-opt]'))upd(t.getAttribute('data-opt'))});
  document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-add]');if(!b||!ST)return;var pid=b.getAttribute('data-add'),sel=document.querySelector('select[data-sel="'+pid+'"]');if(agot(pid,sel?+sel.value:0,colOf(pid))){e.stopImmediatePropagation();e.preventDefault();alert('Lo sentimos, esta talla está agotada ahora mismo.')}},true);
  fetch('/stock.json?v=1',{cache:'no-cache'}).then(function(r){return r.json()}).then(function(j){ST=j;window.PeluskoStock=j;if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',ini);else ini()}).catch(function(){});
})();
