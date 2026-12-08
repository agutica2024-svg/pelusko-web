/* Pelusko: carrito de la tienda y pago con Stripe (función "checkout" de Supabase) */
(function(){
var KEY='pelusko_cart', CAT=null;
var CFG=window.PELUSKO_CFG||{};
function eur(n){return Number(n||0).toFixed(2).replace('.',',')+' €'}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function get(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}}
function save(a){try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}paint()}
function cat(){if(CAT)return Promise.resolve(CAT);return fetch('/productos.json?v=35').then(function(r){return r.json()}).then(function(d){CAT={};d.forEach(function(p){CAT[p.id]=p});return CAT})}
function line(it){var p=CAT&&CAT[it.id];if(!p)return null;var v=p.vars[it.v];if(!v||!v.precio)return null;var pr=it.s&&v.sub?v.sub:v.precio;return{p:p,v:v,pr:pr}}

function add(it){
  var a=get(),k=a.findIndex(function(x){return x.id===it.id&&x.v===it.v&&(x.o||'')===(it.o||'')&&!!x.s===!!it.s});
  if(k>-1)a[k].q=Math.min(20,a[k].q+(it.q||1));else a.push({id:it.id,v:it.v,o:it.o||'',s:!!it.s,q:it.q||1});
  save(a); open();
}
window.PeluskoCart={add:add,open:open};

/* ---- icono y panel ---- */
function setup(){
  var c=document.querySelector('.nav .cart');
  if(c){c.setAttribute('href','#carrito');c.setAttribute('aria-label','Carrito');
    if(!c.querySelector('.count')){var s=document.createElement('span');s.className='count';s.hidden=true;c.appendChild(s)}
    c.addEventListener('click',function(e){e.preventDefault();open()});}
  var d=document.createElement('div');d.id='pk-cart';d.hidden=true;
  d.innerHTML='<div class="pk-cart-bg"></div><aside role="dialog" aria-label="Tu carrito"><div class="hd"><strong>Tu carrito</strong><button type="button" class="x" aria-label="Cerrar">×</button></div><div class="list"></div><div class="ft"><div class="tot"><span>Total</span><strong>0,00 €</strong></div><p class="note">Envío gratis a península y Baleares. Si tienes un código de descuento, lo pones al pagar.</p><p class="msg"></p><button type="button" class="btn primary pay">Pagar</button></div></aside>';
  document.body.appendChild(d);
  d.querySelector('.pk-cart-bg').onclick=close;d.querySelector('.x').onclick=close;
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  d.querySelector('.pay').onclick=pay;
  d.querySelector('.list').addEventListener('click',function(e){var b=e.target.closest('button[data-i]');if(!b)return;var a=get(),i=+b.dataset.i;
    if(b.dataset.a==='mas')a[i].q=Math.min(20,a[i].q+1);else if(b.dataset.a==='menos')a[i].q--;else a[i].q=0;
    save(a.filter(function(x){return x.q>0}))});
  if(location.hash==='#carrito')open();
  paint();
}
function open(){var d=document.getElementById('pk-cart');if(!d)return;d.hidden=false;document.body.classList.add('cart-abierto');cat().then(paint)}
function close(){var d=document.getElementById('pk-cart');if(d)d.hidden=true;document.body.classList.remove('cart-abierto')}
function paint(){
  var a=get(),n=a.reduce(function(s,x){return s+x.q},0),c=document.querySelector('.nav .cart .count');
  if(c){c.textContent=n;c.hidden=!n}
  var d=document.getElementById('pk-cart');if(!d||d.hidden||!CAT)return;
  var tot=0,list=d.querySelector('.list');
  list.innerHTML=a.length?a.map(function(it,i){var l=line(it);if(!l)return'';tot+=l.pr*it.q;
    return '<div class="it"><img src="'+esc(l.p.img)+'" alt=""><div><strong>'+esc(l.p.nombre)+'</strong><small>'+esc([l.v.t,it.o].filter(Boolean).join(' · '))+(it.s?'<br><b class="sub">🔁 Cada mes</b>':'')+'</small>'+
      '<div class="q"><button type="button" data-i="'+i+'" data-a="menos" aria-label="Quitar uno">−</button><span>'+it.q+'</span><button type="button" data-i="'+i+'" data-a="mas" aria-label="Añadir uno">+</button><button type="button" class="del" data-i="'+i+'" data-a="del">Quitar</button></div></div><b>'+eur(l.pr*it.q)+'</b></div>'}).join('')
    :'<p class="empty">Tu carrito está vacío.</p><a class="btn" href="/tienda/">Ir a la tienda</a>';
  d.querySelector('.tot strong').textContent=eur(tot);
  d.querySelector('.pay').disabled=!a.length;
  var subs=a.some(function(x){return x.s});
  d.querySelector('.note').innerHTML='Envío gratis a península y Baleares. Si tienes un código de descuento, lo pones al pagar.'+(subs?'<br><b>🔁 Los productos con suscripción se cobran y se envían cada mes.</b> Puedes cancelarla cuando quieras.':'');
}
function pay(){
  var d=document.getElementById('pk-cart'),b=d.querySelector('.pay'),m=d.querySelector('.msg');
  var items=get().map(function(x){return{id:x.id,v:x.v,o:x.o,s:x.s,q:x.q}});if(!items.length)return;
  b.disabled=true;b.textContent='Abriendo el pago…';m.textContent='';
  var email=(window.Pelusko&&window.Pelusko.user&&window.Pelusko.user.email)||'';
  fetch(CFG.supabaseUrl+'/functions/v1/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:items,email:email})})
    .then(function(r){return r.json()}).then(function(j){if(j.url){location.href=j.url}else throw new Error(j.error||'error')})
    .catch(function(e){b.disabled=false;b.textContent='Pagar';m.textContent=(e&&e.message&&e.message!=='error'?e.message+'. ':'')+'No se ha podido abrir el pago. Inténtalo de nuevo o escríbenos a info@peluskoshop.com.'});
}
window.addEventListener('storage',function(e){if(e.key===KEY)paint()});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',setup);else setup();
})();
