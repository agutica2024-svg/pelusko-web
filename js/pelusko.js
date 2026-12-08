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
  var f=document.createElement('a'); f.className='acct favlink'; f.href='/cuenta/#favoritos'; f.setAttribute('aria-label','Mis favoritos');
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
  paintHearts();
}
function paintHearts(){var f=favs();document.querySelectorAll('.heart').forEach(function(b){var on=f.indexOf(b.getAttribute('data-id'))>-1;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'Quitar de favoritos':'Añadir a favoritos')});updateFavCount()}
function toggleFav(id){
  var f=favs(),i=f.indexOf(id),on=i<0; if(on)f.push(id);else f.splice(i,1); saveFavs(f); paintHearts();
  if(on)toast('Añadido a tus favoritos ❤️');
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

/* ---- arranque ---- */
function start(){
  headerIcon(); hearts(); newsletter();
  if(!CFG.supabaseUrl||!window.supabase){user=null;done();return}
  sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:true,detectSessionInUrl:true}});
  sb.auth.getSession().then(function(r){user=r.data.session?r.data.session.user:null; mark(); if(user)syncFavs(); done()});
  sb.auth.onAuthStateChange(function(ev,s){var was=user;user=s?s.user:null;mark();if(user&&!was)syncFavs();document.dispatchEvent(new CustomEvent('pk:auth'))});
}
function mark(){var d=document.querySelector('.acct:not(.favlink) .dot');if(d)d.hidden=!user}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
