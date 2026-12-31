/* Pelusko: cuentas, favoritos y suscripción */
(function(){
var CFG=window.PELUSKO_CFG||{};
var FKEY='pelusko_favs';
var sb=null, user=null, ready=[];
function favs(){try{return JSON.parse(localStorage.getItem(FKEY)||'[]')}catch(e){return []}}
function saveFavs(a){try{localStorage.setItem(FKEY,JSON.stringify(a))}catch(e){}}
function onReady(f){sb!==undefined&&user!==undefined&&window.__pkReady?f():ready.push(f)}
function done(){window.__pkReady=1;ready.splice(0).forEach(function(f){f()})}
window.Pelusko={get sb(){return sb},get user(){return user},onReady:onReady,favs:favs,toggleFav:toggleFav,cfg:CFG};

/* ---- icono de cuenta en la cabecera ---- */
function headerIcon(){
  var cart=document.querySelector('.nav .cart'); if(!cart||document.querySelector('.nav .acct'))return;
  var a=document.createElement('a'); a.className='acct'; a.href='/cuenta/'; a.setAttribute('aria-label','Mi cuenta');
  a.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg><span class="dot" hidden></span>';
  cart.parentNode.insertBefore(a,cart);
  var f=document.createElement('a'); f.className='acct favlink'; f.href='/favoritos/'; f.setAttribute('aria-label','Mis favoritos');
  f.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg><span class="count" hidden>0</span>';
  cart.parentNode.insertBefore(f,a);
  var h=document.createElement('div'); h.className='pk-helpwrap';
  h.innerHTML='<button type="button" class="acct help" aria-label="Atención al cliente" aria-expanded="false"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19c0 1.5-2 2.5-5 2.5"/></svg></button>'+
    '<div class="pk-help" role="dialog" aria-label="Atención al cliente" hidden><strong>Atención al cliente</strong>'+
    '<a href="mailto:info@peluskoshop.com"><span>✉️</span>info@peluskoshop.com</a>'+
    '<a href="tel:+34672518746"><span>📞</span>672 518 746</a>'+
    '<p><span>🕘</span>Lunes a viernes<br>de 09:00 a 13:00 h</p></div>';
  f.parentNode.insertBefore(h,f);
  var hb=h.querySelector('button'),hp=h.querySelector('.pk-help');
  hb.addEventListener('click',function(e){e.stopPropagation();if(window.innerWidth<=820){var hd=document.querySelector('header');hp.style.top=((hd?hd.offsetHeight:70)+8)+'px'}else hp.style.top='';hp.hidden=!hp.hidden;hb.setAttribute('aria-expanded',!hp.hidden)});
  document.addEventListener('click',function(e){if(!h.contains(e.target)){hp.hidden=true;hb.setAttribute('aria-expanded','false')}});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){hp.hidden=true;hb.setAttribute('aria-expanded','false')}});
  updateFavCount();
}
function updateFavCount(){var c=document.querySelector('.favlink .count');if(!c)return;var n=favs().length;c.textContent=n;c.hidden=!n}


/* ---- botón compartir / copiar enlace en cada producto ---- */
function shareUrl(card,id){
  var u=location.origin+location.pathname;
  if(card.tagName!=='ARTICLE'){var h=card.getAttribute('href');if(h)u=new URL(h.split('#')[0],location.href).href}
  return u+(u.indexOf('?')>-1?'&':'?')+'utm_source=compartido#'+id;
}
function copiar(txt){
  if(navigator.clipboard&&window.isSecureContext)return navigator.clipboard.writeText(txt);
  return new Promise(function(ok){var t=document.createElement('textarea');t.value=txt;t.style.position='fixed';t.style.opacity='0';document.body.appendChild(t);t.select();try{document.execCommand('copy')}catch(e){}t.remove();ok()});
}
function cerrarShare(){var m=document.querySelector('.share-pop');if(m)m.remove()}
function menuShare(btn,url,titulo){
  cerrarShare();
  var m=document.createElement('div');m.className='share-pop';m.setAttribute('role','menu');
  var txt=encodeURIComponent(titulo+' en Pelusko 🐾 '+url);
  m.innerHTML='<button type="button" data-a="copy">🔗 Copiar enlace</button>'+
    '<a href="https://wa.me/?text='+txt+'" target="_blank" rel="noopener">💬 WhatsApp</a>'+
    '<button type="button" data-a="ig">📸 Instagram</button>'+
    '<a href="https://www.facebook.com/sharer/sharer.php?u='+encodeURIComponent(url)+'" target="_blank" rel="noopener">📘 Facebook</a>'+
    '<a href="https://t.me/share/url?url='+encodeURIComponent(url)+'&text='+encodeURIComponent(titulo)+'" target="_blank" rel="noopener">✈️ Telegram</a>'+
    '<a href="mailto:?subject='+encodeURIComponent(titulo+' · Pelusko')+'&body='+txt+'">✉️ Email</a>';
  document.body.appendChild(m);
  var r=btn.getBoundingClientRect(), w=m.offsetWidth;
  m.style.top=(window.scrollY+r.bottom+6)+'px';
  m.style.left=Math.max(8,Math.min(window.scrollX+r.left,window.scrollX+document.documentElement.clientWidth-w-8))+'px';
  m.querySelector('[data-a="ig"]').addEventListener('click',function(){copiar(url).then(function(){toast('Enlace copiado: pégalo en tu mensaje o historia de Instagram 📸')});window.open('https://www.instagram.com/direct/inbox/','_blank','noopener');cerrarShare()});
  m.querySelector('[data-a="copy"]').addEventListener('click',function(){copiar(url).then(function(){toast('Enlace copiado ✅')});cerrarShare()});
  m.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){setTimeout(cerrarShare,100)})});
  setTimeout(function(){document.addEventListener('click',function f(e){if(!m.contains(e.target)){cerrarShare();document.removeEventListener('click',f)}})},0);
}
function shares(){
  document.querySelectorAll('[data-fav]').forEach(function(card){
    if(card.querySelector('.share-btn'))return;
    var id=card.getAttribute('data-fav'), ph=card.querySelector('.ph');if(!ph)return;
    var b=document.createElement('button');b.type='button';b.className='share-btn';b.setAttribute('aria-label','Compartir o copiar enlace');b.title='Compartir';
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.2M8.3 13.2l7.4 4.2"/></svg>';
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();
      var h=card.querySelector('h3,strong'), titulo=(h?h.textContent:'Mira este producto').trim(), url=shareUrl(card,id);
      if(navigator.share&&/mobi|android|iphone|ipad/i.test(navigator.userAgent)){navigator.share({title:titulo+' · Pelusko',text:titulo+' en Pelusko 🐾',url:url}).catch(function(){})}
      else menuShare(b,url,titulo);
      try{if(window.pkCount)pkCount('compartir',titulo)}catch(x){}
    });
    ph.appendChild(b);
  });
}
/* ---- corazones en las fotos ---- */
function hearts(){
  document.querySelectorAll('[data-fav]').forEach(function(card){
    if(card.querySelector('.heart'))return;
    var id=card.getAttribute('data-fav'), ph=card.querySelector('.ph')||card;
    var b=document.createElement('button'); b.type='button'; b.className='heart'; b.setAttribute('data-id',id);
    b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';
    b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();toggleFav(id)});
    ph.appendChild(b);
  });
  paintHearts(); shares();
}
function paintHearts(){var f=favs();document.querySelectorAll('.heart').forEach(function(b){var on=f.indexOf(b.getAttribute('data-id'))>-1;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Quitar de favoritos':'Añadir a favoritos')});updateFavCount()}
/* Aviso a Analytics cuando alguien guarda un favorito (anónimo) */
var favCat=null;
function gaFav(id){
  if(!window.pkGA)return;
  (favCat||(favCat=fetch('/productos.json').then(function(r){return r.json()}).catch(function(){return []}))).then(function(all){
    var p=(all||[]).filter(function(x){return x.id===id})[0]||{}, v=p.vars&&p.vars[0], pr=Number(v&&v.precio)||0;
    window.pkGA('add_to_wishlist',{currency:'EUR',value:pr,items:[{item_id:id,item_name:p.nombre||id,item_brand:p.marca||'',item_category:p.cat||'',price:pr,quantity:1}]});
  });
}
function toggleFav(id){
  var f=favs(),i=f.indexOf(id),on=i<0; if(on)f.push(id);else f.splice(i,1); saveFavs(f); paintHearts();
  if(on)toast('Añadido a tus favoritos ❤️');
  if(on)gaFav(id);
  if(sb&&user){ if(on)sb.from('favoritos').upsert({user_id:user.id,producto_id:id}); else sb.from('favoritos').delete().eq('user_id',user.id).eq('producto_id',id);}
  document.dispatchEvent(new CustomEvent('pk:favs'));
}
async function syncFavs(){
  if(!sb||!user)return;
  var r=await sb.from('favoritos').select('producto_id'); if(r.error)return;
  var remote=r.data.map(function(x){return x.producto_id}), local=favs();
  var toUp=local.filter(function(id){return remote.indexOf(id)<0});
  if(toUp.length)await sb.from('favoritos').upsert(toUp.map(function(id){return{user_id:user.id,producto_id:id}}));
  saveFavs(Array.from(new Set(remote.concat(local)))); paintHearts(); document.dispatchEvent(new CustomEvent('pk:favs'));
}
function toast(t){var d=document.createElement('div');d.className='pk-toast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.classList.add('in')},10);setTimeout(function(){d.classList.remove('in');setTimeout(function(){d.remove()},300)},2200)}
window.Pelusko.toast=toast;

/* ---- compra: rellenar el correo del cliente en Stripe ---- */
document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[href^="https://buy.stripe.com/"]'); if(!a||!user||!user.email)return;
  var u=new URL(a.href); u.searchParams.set('prefilled_email',user.email); a.href=u.toString();
},true);

/* ---- suscripción (Brevo) ---- */
function newsletter(){
  document.querySelectorAll('form.pk-news').forEach(function(f){
    f.querySelectorAll('.pets button').forEach(function(b){b.addEventListener('click',function(){b.classList.toggle('on');b.setAttribute('aria-pressed',b.classList.contains('on'))})});
    f.addEventListener('submit',async function(e){
      e.preventDefault(); var msg=f.querySelector('.msg');
      if(!f.privacidad.checked){msg.textContent='Marca la casilla de la política de privacidad.';return}
      var pets=[].map.call(f.querySelectorAll('.pets button.on'),function(b){return b.dataset.pet}).join(', ');
      var btn=f.querySelector('[type=submit]'); btn.disabled=true; msg.textContent='Enviando…';
      try{ await subscribe(f.nombre.value.trim(),f.email.value.trim(),pets);
        f.innerHTML='<div class="ok"><strong>¡Ya eres de la familia Pelusko! 🐾</strong><p>Revisa tu correo: te hemos enviado tu código de descuento para tu primera compra. Si no lo ves, mira en promociones o spam.</p></div>';
      }catch(err){btn.disabled=false; msg.textContent='No se ha podido enviar. Inténtalo de nuevo en un momento.'}
    });
  });
}
async function subscribe(nombre,email,pets){
  if(!CFG.brevoForm)throw new Error('sin formulario');
  var fd=new FormData(); fd.append('EMAIL',email); fd.append('NOMBRE',nombre); if(pets)fd.append('MASCOTA',pets); fd.append('email_address_check',''); fd.append('locale','es');
  await fetch(CFG.brevoForm,{method:'POST',body:fd,mode:'no-cors'});
}
window.Pelusko.subscribe=subscribe;


/* ---- buscador de productos ---- */
function searchBox(){
  var help=document.querySelector('.nav .pk-helpwrap'); if(!help||document.querySelector('.nav .pk-searchbtn'))return;
  var b=document.createElement('button'); b.type='button'; b.className='acct pk-searchbtn'; b.setAttribute('aria-label','Buscar productos');
  b.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
  help.parentNode.insertBefore(b,help);
  var st=document.createElement('style');
  st.textContent='.pk-search{position:fixed;inset:0;z-index:2147483000;background:rgba(20,26,52,.55);display:flex;justify-content:center;align-items:flex-start;padding:70px 16px 16px}.pk-search[hidden]{display:none}'+
  '.pk-search .box{background:#fff;width:100%;max-width:640px;border-radius:22px;box-shadow:0 20px 50px rgba(0,0,0,.25);overflow:hidden;display:flex;flex-direction:column;max-height:calc(100vh - 100px)}'+
  '.pk-search .bar{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid #eee}.pk-search .bar svg{flex:0 0 auto;color:#23305C}'+
  '.pk-search input::-webkit-search-cancel-button{display:none}.pk-search input{flex:1;border:0;outline:0;font-size:18px;font-family:inherit;color:#23305C;background:transparent;min-width:0}'+
  '.pk-search .x{border:0;background:#f3f1ec;width:34px;height:34px;border-radius:50%;font-size:22px;line-height:30px;cursor:pointer;color:#23305C}'+
  '.pk-search .res{overflow-y:auto;padding:6px}.pk-search .res a{display:flex;gap:12px;align-items:center;padding:8px 10px;border-radius:14px;text-decoration:none;color:#23305C}'+
  '.pk-search .res a:hover,.pk-search .res a.on{background:#f7f3ec}.pk-search .res img{width:56px;height:56px;object-fit:contain;border-radius:10px;background:#fff;border:1px solid #eee;flex:0 0 auto}'+
  '.pk-search .res b{display:block;font-size:15px;line-height:1.3}.pk-search .res small{color:#7a7f95;font-size:13px}.pk-search .res .pr{margin-left:auto;font-weight:800;color:#C8323C;white-space:nowrap;padding-left:8px}'+
  '.pk-search .hint{padding:16px 18px;color:#7a7f95;font-size:15px}.pk-search .hint .tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.pk-search .hint button{border:1.5px solid #23305C;background:#fff;color:#23305C;border-radius:20px;padding:6px 12px;font:inherit;font-size:14px;cursor:pointer}'+
  '@media(max-width:820px){.nav .pk-searchbtn{margin-left:auto}.nav .pk-helpwrap{margin-left:0}.pk-search{padding-top:12px}}';
  document.head.appendChild(st);
  var o=document.createElement('div'); o.className='pk-search'; o.hidden=true; o.setAttribute('role','dialog'); o.setAttribute('aria-label','Buscar productos');
  o.innerHTML='<div class="box"><div class="bar"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input type="search" placeholder="Busca camas, arneses, pienso, rascadores…" autocomplete="off" aria-label="Buscar"><button type="button" class="x" aria-label="Cerrar">&times;</button></div><div class="res" aria-live="polite"></div></div>';
  document.body.appendChild(o);
  var inp=o.querySelector('input'), res=o.querySelector('.res'), data=null, sel=-1;
  function norm(t){return (t||'').toString().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
  function eur(n){return n==null?'':n.toFixed(2).replace('.',',')+' €'}
  function load(){if(data)return Promise.resolve(data);return fetch('/productos.json').then(function(r){return r.json()}).then(function(d){d=Array.isArray(d)?d:(d.productos||[]);data=d.map(function(p){var v=(p.opcion&&p.opcion.valores||[]).join(' ');p._s=norm([p.nombre,p.marca,p.cat,p.desc,p.tag,v].join(' '));p._n=norm(p.nombre);return p});return data})}
  var TAGS=['Cama','Arnés','Pienso','Rascador','Jersey','Alfombra de lamer','Comedero','Juguete gato'];
  function hint(){res.innerHTML='<div class="hint">Escribe lo que buscas y te lo enseñamos al momento 🐾<div class="tags">'+TAGS.map(function(t){return '<button type="button">'+t+'</button>'}).join('')+'</div></div>';res.querySelectorAll('.hint button').forEach(function(bt){bt.onclick=function(){inp.value=bt.textContent;run();inp.focus()}})}
  function run(){var q=norm(inp.value.trim());sel=-1;if(q.length<2){hint();return}
    load().then(function(d){var ws=q.split(/\s+/);var out=[];
      d.forEach(function(p){if(ws.every(function(w){return p._s.indexOf(w)>-1})){var sc=(p._n.indexOf(q)===0?3:0)+(p._n.indexOf(q)>-1?2:0)+ws.filter(function(w){return p._n.indexOf(w)>-1}).length;out.push([sc,p])}});
      out.sort(function(a,b){return b[0]-a[0]});
      if(!out.length){res.innerHTML='<div class="hint">No hemos encontrado «'+inp.value.replace(/[<>&]/g,'')+'». Prueba con otra palabra o escríbenos a <a href="mailto:info@peluskoshop.com">info@peluskoshop.com</a> y te ayudamos.</div>';return}
      res.innerHTML=out.slice(0,12).map(function(x){var p=x[1];var cat=(p.cat||'').split('/').pop();return '<a href="'+p.url+'"><img src="'+p.img+'" alt="" loading="lazy"><span><b>'+p.nombre+'</b><small>'+(cat?cat.charAt(0).toUpperCase()+cat.slice(1):'')+'</small></span><span class="pr">'+(p.vars&&p.vars.length>1?'desde ':'')+eur(p.precio)+'</span></a>'}).join('')+(out.length>12?'<div class="hint">Y '+(out.length-12)+' más… sigue escribiendo para afinar.</div>':'');
      res.querySelectorAll('a').forEach(function(a){a.addEventListener('click',close)});
    }).catch(function(){res.innerHTML='<div class="hint">No se ha podido cargar el buscador. Prueba en <a href="/tienda/">la tienda</a>.</div>'})}
  function open(){o.hidden=false;document.body.style.overflow='hidden';if(!inp.value)hint();setTimeout(function(){inp.focus()},30);load()}
  function close(){o.hidden=true;document.body.style.overflow=''}
  b.addEventListener('click',open); o.querySelector('.x').addEventListener('click',close);
  o.addEventListener('click',function(e){if(e.target===o)close()});
  var t; inp.addEventListener('input',function(){clearTimeout(t);t=setTimeout(run,120)});
  inp.addEventListener('keydown',function(e){var as=res.querySelectorAll('a');if(e.key==='Escape')close();
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(!as.length)return;sel=(sel+(e.key==='ArrowDown'?1:-1)+as.length)%as.length;as.forEach(function(a,i){a.classList.toggle('on',i===sel)});as[sel].scrollIntoView({block:'nearest'})}
    else if(e.key==='Enter'&&as.length){e.preventDefault();location.href=(as[sel>=0?sel:0]).href}});
  document.addEventListener('keydown',function(e){if((e.key==='/'&&!/input|textarea/i.test((e.target.tagName||'')))){e.preventDefault();open()}});
}

/* Promo: quitapelos de regalo en los 9 primeros pedidos de 25 € o más */
function regalo(){
  var u=((window.PELUSKO_CFG&&PELUSKO_CFG.supabaseUrl)||'https://oaeclhljgzzsvpcxbkar.supabase.co')+'/functions/v1/regalos';
  fetch(u).then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j)return; window.PK_REGALOS=j.quedan;
    if(window.PeluskoCartRender)try{window.PeluskoCartRender()}catch(e){}
    /* Portada: el regalo se anuncia en el banner. Al agotarse, vuelve el banner general */
    var hb=document.getElementById('hero-b');
    if(hb){
      if(j.quedan>0){hb.textContent=j.quedan===1?'🎁 ¡Queda 1!':'🎁 ¡Quedan '+j.quedan+'!';hb.hidden=false}
      else{document.getElementById('hero-t').textContent='Esta Navidad, regala mimos y no pelos';
        document.getElementById('hero-p').textContent='Camas, casitas y accesorios para perros y gatos con envío gratis a península y Baleares.';
        var hi=document.getElementById('hero-i');hi.src='/img/rodillo-pelusko.png';hi.alt='Perrito con gorro de Papá Noel en el sofá junto al quitapelos Pelusko';hb.textContent='🎄 Próximamente';hb.hidden=false}
      return;
    }
    if(j.quedan<=0)return;
    var st=document.createElement('style');st.textContent='.pk-regalo{display:flex;align-items:center;justify-content:center;gap:10px;background:#23305C;color:#fff;font-weight:700;font-size:14.5px;padding:7px 14px;text-align:center;line-height:1.3}.pk-regalo img{width:34px;height:34px;object-fit:contain;background:#fff;border-radius:8px;padding:2px;flex:none}.pk-regalo a{color:#F2C14E;text-decoration:underline;white-space:nowrap}.pk-regalo b{color:#F2C14E}';document.head.appendChild(st);
    var b=document.createElement('div');b.className='pk-regalo';
    b.innerHTML='<img src="/img/regalo-quitapelos.png" alt=""><span>🎁 Quitapelos reutilizable <b>DE REGALO</b> en los 9 primeros pedidos de +25 € · <b>¡Quedan '+j.quedan+'!</b> <a href="/condiciones-de-venta#regalo">Condiciones</a></span>';
    var x=document.querySelector('.xmasbar'); if(x)x.insertAdjacentElement('afterend',b); else document.body.insertAdjacentElement('afterbegin',b);
  }).catch(function(){});
}
/* ---- arranque ---- */
function start(){
  headerIcon(); searchBox(); regalo(); hearts(); shares(); newsletter();
  if(!CFG.supabaseUrl||!window.supabase){user=null;done();return}
  sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,detectSessionInUrl:true}});
  sb.auth.getSession().then(function(r){user=r.data.session?r.data.session.user:null; mark(); if(user)syncFavs(); done()});
  sb.auth.onAuthStateChange(function(ev,s){var was=user;user=s?s.user:null;mark();if(user&&!was)syncFavs();document.dispatchEvent(new CustomEvent('pk:auth'))});
}
function mark(){var d=document.querySelector('.acct:not(.favlink) .dot');if(d)d.hidden=!user}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
