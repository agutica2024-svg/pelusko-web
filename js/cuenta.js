(function(){
var P=window.Pelusko, $=function(s,r){return (r||document).querySelector(s)}, perfil=null, pedidos=null, PRODS=null;
var ESTADOS=['Pagado','Preparando','Enviado','Entregado'];
var ADMIN=['agutica2024@gmail.com'];
function show(id){['pk-loading','pk-off','pk-auth','pk-dash'].forEach(function(x){$('#'+x).hidden=x!==id})}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function eur(n){return Number(n||0).toLocaleString('es-ES',{style:'currency',currency:'EUR'})}
function fecha(d){return new Date(d).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}
async function prods(){if(!PRODS){PRODS=await fetch('/productos.json').then(function(r){return r.json()}).catch(function(){return[]})}return PRODS}

P.onReady(function(){
  if(!P.sb){show('pk-off');return}
  P.sb.auth.onAuthStateChange(function(ev){if(ev==='PASSWORD_RECOVERY'){setTimeout(newPass,300)}});
  render(); document.addEventListener('pk:auth',function(){if(!window.__pkRecovery)render()});
});
function newPass(){window.__pkRecovery=1;show('pk-auth');var box=$('#pk-auth');box.innerHTML='<h1>Nueva contraseña</h1><form class="pk-form" id="f-new"><input type="password" name="pass" placeholder="Nueva contraseña (mínimo 8 caracteres)" minlength="8" autocomplete="new-password" required><p class="msg"></p><button class="btn primary" type="submit">Guardar contraseña</button></form>';
  $('#f-new').onsubmit=async function(e){e.preventDefault();var r=await P.sb.auth.updateUser({password:e.target.pass.value});if(r.error){$('.msg',e.target).textContent='No se ha podido cambiar: '+r.error.message;return}window.__pkRecovery=0;P.toast('Contraseña cambiada');location.hash='#pedidos';render()}}
async function render(){
  if(!P.user){show('pk-auth');return}
  show('pk-dash');
  var r=await P.sb.from('perfiles').select('*').eq('id',P.user.id).maybeSingle(); perfil=r.data||{};
  $('#d-name').textContent=perfil.nombre||(P.user.user_metadata&&P.user.user_metadata.nombre)||'';
  $('#d-mail').textContent=P.user.email;
  var side=$('.side');
  if(ADMIN.indexOf(String(P.user.email).toLowerCase())>-1&&side&&!$('a[href="#resenas"]',side)){var a=document.createElement('a');a.href='#resenas';a.textContent='⭐ Reseñas (tienda)';side.insertBefore(a,$('a[href="#salir"]',side))}
  route();
}
window.addEventListener('hashchange',function(){if(P.user)route()});
document.addEventListener('pk:favs',function(){if(location.hash==='#favoritos')route()});
async function route(){
  var h=(location.hash||'#pedidos').slice(1);
  if(h==='salir'){await P.sb.auth.signOut();location.hash='';return}
  document.querySelectorAll('.side a').forEach(function(a){a.classList.toggle('on',a.hash==='#'+h)});
  var p=$('#panel'); p.innerHTML='<p class="empty">Cargando…</p>';
  if(h==='pedidos'||h==='seguimiento'){
    if(!pedidos){var r=await P.sb.from('pedidos').select('*').order('fecha',{ascending:false});pedidos=r.data||[]}
    if(!pedidos.length){p.innerHTML='<h2>'+(h==='pedidos'?'Mis pedidos':'Seguimiento')+'</h2><p class="empty">Todavía no tienes pedidos. Cuando compres con el e-mail '+esc(P.user.email)+' aparecerán aquí.</p><a class="btn primary" href="/tienda/">Ir a la tienda</a>';return}
    p.innerHTML='<h2>'+(h==='pedidos'?'Mis pedidos':'Seguimiento de envíos')+'</h2>'+pedidos.map(function(o){
      var i=Math.max(0,ESTADOS.indexOf(o.estado)), track='';
      if(h==='seguimiento'||o.seguimiento){track='<div class="steps-track">'+ESTADOS.map(function(e,k){return'<span class="'+(k<=i?'on':'')+'" title="'+e+'"></span>'}).join('')+'</div><small>'+ESTADOS.join(' · ')+'</small>'+(o.seguimiento?'<p style="margin:10px 0 0">Nº de seguimiento Correos: <strong>'+esc(o.seguimiento)+'</strong> · <a target="_blank" rel="noopener" href="https://www.correos.es/es/es/herramientas/localizador/envios/detalle?tracking-number='+encodeURIComponent(o.seguimiento)+'">Ver dónde está mi paquete</a></p>':'<p style="margin:10px 0 0" class="empty">Te avisaremos con el número de seguimiento en cuanto salga.</p>')}
      return '<div class="order"><div class="top"><span>Pedido del '+fecha(o.fecha)+'</span><span class="state">'+esc(o.estado||'Pagado')+'</span></div><p style="margin:8px 0 0">'+esc(o.productos||'')+'</p><p style="margin:4px 0 0"><strong>'+eur(o.total)+'</strong></p>'+track+'</div>'}).join('');
  }else if(h==='descuentos'){
    var r2=await P.sb.from('cupones').select('*').eq('activo',true);
    var cs=r2.data||[], html='<h2>Mis descuentos</h2>';
    if(cs.length&&perfil.newsletter){html+=cs.map(function(c){return'<div class="coupon"><div><strong>'+esc(c.titulo)+'</strong><p style="margin:4px 0 0;font-size:14px">'+esc(c.condiciones)+'</p></div><code>'+esc(c.codigo)+'</code></div>'}).join('')+'<p style="font-size:14px">Escribe el código al pagar, en «Añadir código de promoción».</p>'}
    else{html+='<p>Suscríbete a las novedades de Pelusko y te regalamos un <strong>10 % de descuento en tu primera compra</strong>.</p><button class="btn primary" id="b-sub">Quiero mi cupón</button><p class="msg" id="m-sub"></p>'}
    p.innerHTML=html;
    var b=$('#b-sub'); if(b)b.onclick=async function(){b.disabled=true;
      try{await P.subscribe(perfil.nombre||'',P.user.email,perfil.mascota||'')}catch(e){}
      await P.sb.from('perfiles').upsert({id:P.user.id,newsletter:true}); perfil.newsletter=true; P.toast('¡Cupón activado! También te lo hemos enviado por e-mail'); route()};
  }else if(h==='resenas'&&ADMIN.indexOf(String(P.user.email).toLowerCase())>-1){
    var rr=await P.sb.from('resenas').select('id,producto_id,nombre,estrellas,texto,creada,aprobada').order('creada',{ascending:false}).limit(300);
    var all=await prods(), nm={}; all.forEach(function(x){nm[x.id]=x.nombre});
    var rs=rr.data||[], pend=rs.filter(function(x){return!x.aprobada}), pub=rs.filter(function(x){return x.aprobada});
    function st(n){var t='';for(var i=1;i<=5;i++)t+=i<=n?'★':'☆';return t}
    function card(x){return'<div class="order" data-r="'+x.id+'"><div class="top"><span><strong>'+esc(nm[x.producto_id]||x.producto_id)+'</strong></span><span class="state">'+(x.aprobada?'Publicada':'Pendiente')+'</span></div><p style="margin:8px 0 0"><span style="color:#F2A900;letter-spacing:1px">'+st(x.estrellas)+'</span> · <strong>'+esc(x.nombre)+'</strong> · '+fecha(x.creada)+'</p><p style="margin:6px 0 10px">'+esc(x.texto)+'</p>'+
      (x.aprobada?'<button class="btn" data-act="ocultar">Ocultar</button> ':'<button class="btn primary" data-act="aprobar">✅ Aprobar y publicar</button> ')+'<button class="btn" data-act="borrar">🗑️ Borrar</button></div>'}
    p.innerHTML='<h2>Reseñas de productos</h2>'+(rr.error?'<p class="empty">No se han podido cargar las reseñas.</p>':'')+'<h3 style="margin:10px 0">Pendientes ('+pend.length+')</h3>'+(pend.length?pend.map(card).join(''):'<p class="empty">No hay reseñas pendientes.</p>')+'<h3 style="margin:22px 0 10px">Publicadas ('+pub.length+')</h3>'+(pub.length?pub.map(card).join(''):'<p class="empty">Todavía no hay reseñas publicadas.</p>');
    p.querySelectorAll('[data-act]').forEach(function(b){b.onclick=async function(){
      var id=+b.closest('[data-r]').dataset.r, act=b.dataset.act, res;
      if(act==='borrar'&&!confirm('¿Borrar esta reseña para siempre?'))return;
      b.disabled=true;
      if(act==='borrar')res=await P.sb.from('resenas').delete().eq('id',id);
      else res=await P.sb.from('resenas').update({aprobada:act==='aprobar'}).eq('id',id);
      if(res.error){b.disabled=false;P.toast('No se ha podido guardar');return}
      P.toast(act==='aprobar'?'Reseña publicada':act==='ocultar'?'Reseña ocultada':'Reseña borrada');route()}});
  }else if(h==='favoritos'){
    var all=await prods(), f=P.favs(), list=all.filter(function(x){return f.indexOf(x.id)>-1});
    p.innerHTML='<h2>Mis favoritos</h2>'+(list.length?'<div class="favgrid">'+list.map(function(x){return'<a class="it" href="'+x.url+'" data-fav="'+x.id+'"><div class="ph"><img src="'+x.img+'" alt="'+esc(x.nombre)+'" loading="lazy"></div><div class="b"><strong>'+esc(x.nombre)+'</strong><br>'+(x.precio?eur(x.precio):'Próximamente')+'</div></a>'}).join('')+'</div>':'<p class="empty">Aún no tienes favoritos. Pulsa el ❤️ en las fotos de la tienda para guardarlos aquí.</p><a class="btn primary" href="/tienda/">Ir a la tienda</a>');
    document.querySelectorAll('.favgrid [data-fav]').forEach(function(card){var b=document.createElement('button');b.type='button';b.className='heart on';b.innerHTML='<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>';b.setAttribute('aria-label','Quitar de favoritos');b.onclick=function(e){e.preventDefault();P.toggleFav(card.dataset.fav)};card.querySelector('.ph').appendChild(b)});
  }else if(h==='datos'){
    p.innerHTML='<h2>Mis datos</h2><form class="pk-form" id="f-datos" style="max-width:520px"><input name="nombre" placeholder="Nombre y apellidos" value="'+esc(perfil.nombre)+'"><input name="telefono" placeholder="Teléfono" value="'+esc(perfil.telefono)+'"><textarea name="direccion" placeholder="Dirección de envío">'+esc(perfil.direccion)+'</textarea><input name="mascota" placeholder="Tu mascota (nombre, perro o gato…)" value="'+esc(perfil.mascota)+'"><label style="font-size:14px;display:flex;gap:8px;align-items:center"><input type="checkbox" name="newsletter" style="width:auto" '+(perfil.newsletter?'checked':'')+'> Quiero recibir novedades y descuentos</label><p class="msg"></p><button class="btn primary">Guardar</button></form>';
    $('#f-datos').onsubmit=async function(e){e.preventDefault();var f=e.target,wasNews=!!perfil.newsletter;
      var d={id:P.user.id,nombre:f.nombre.value.trim(),telefono:f.telefono.value.trim(),direccion:f.direccion.value.trim(),mascota:f.mascota.value.trim(),newsletter:f.newsletter.checked};
      var r=await P.sb.from('perfiles').upsert(d); if(r.error){$('.msg',f).textContent='No se ha podido guardar.';return}
      if(d.newsletter&&!wasNews){try{await P.subscribe(d.nombre,P.user.email,d.mascota)}catch(e){}}
      perfil=Object.assign(perfil,d); $('#d-name').textContent=d.nombre; P.toast('Datos guardados')};
  }else{location.hash='#pedidos'}
}

/* login / registro */
document.querySelectorAll('.pk-tabs button').forEach(function(b){b.onclick=function(){document.querySelectorAll('.pk-tabs button').forEach(function(x){x.classList.toggle('on',x===b)});$('#f-login').hidden=b.dataset.tab!=='login';$('#f-signup').hidden=b.dataset.tab!=='signup'}});
$('#f-login').onsubmit=async function(e){e.preventDefault();var f=e.target,m=$('.msg',f);m.textContent='';
  var r=await P.sb.auth.signInWithPassword({email:f.email.value.trim(),password:f.pass.value});
  if(r.error)m.textContent=/confirm/i.test(r.error.message)?'Confirma primero tu e-mail con el enlace que te hemos enviado.':'E-mail o contraseña incorrectos.'};
$('#b-forgot').onclick=async function(){var f=$('#f-login'),m=$('.msg',f),em=f.email.value.trim();if(!em){m.textContent='Escribe tu e-mail y vuelve a pulsar.';return}
  await P.sb.auth.resetPasswordForEmail(em,{redirectTo:location.origin+'/cuenta/'});m.style.color='#1f7a5a';m.textContent='Te hemos enviado un enlace para cambiar la contraseña.'};
$('#f-signup').onsubmit=async function(e){e.preventDefault();var f=e.target,m=$('.msg',f);m.style.color='';m.textContent='';
  var nombre=f.nombre.value.trim(),email=f.email.value.trim(),news=f.news.checked;
  var r=await P.sb.auth.signUp({email:email,password:f.pass.value,options:{data:{nombre:nombre,newsletter:news},emailRedirectTo:location.origin+'/cuenta/'}});
  if(r.error){m.textContent=/registered|exists/i.test(r.error.message)?'Ya hay una cuenta con ese e-mail. Entra con tu contraseña.':'No se ha podido crear la cuenta: '+r.error.message;return}
  if(news){try{await P.subscribe(nombre,email,'')}catch(e){}}
  f.innerHTML='<div class="ok" style="text-align:center"><strong>¡Cuenta creada! 🎉</strong><p>Te hemos enviado un e-mail para confirmar tu cuenta. Pulsa el enlace y ya podrás entrar.'+(news?' También te llegará tu cupón de bienvenida.':'')+'</p></div>'};
})();
