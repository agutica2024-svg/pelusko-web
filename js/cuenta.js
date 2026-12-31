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
  if(ADMIN.indexOf(String(P.user.email).toLowerCase())>-1){try{localStorage.setItem('pk_admin','1')}catch(e){}}
  if(ADMIN.indexOf(String(P.user.email).toLowerCase())>-1&&side&&!$('a[href="#resenas"]',side)){var a=document.createElement('a');a.href='#resenas';a.textContent='⭐ Reseñas (tienda)';side.insertBefore(a,$('a[href="#salir"]',side));var v=document.createElement('a');v.href='#visitas';v.textContent='📈 Visitas (tienda)';side.insertBefore(v,a)}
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
  }else if(h==='visitas'&&ADMIN.indexOf(String(P.user.email).toLowerCase())>-1){
    var desde=new Date(Date.now()-29*864e5);desde.setHours(0,0,0,0);
    var vv=await P.sb.from('visitas').select('creada,ruta,origen,disp,tipo,producto,provincia,ciudad').gte('creada',desde.toISOString()).order('creada',{ascending:false}).limit(20000);
    if(vv.error){p.innerHTML='<h2>Visitas</h2><p class="empty">No se han podido cargar las visitas.</p>';return}
    var ALL=vv.data||[],V=ALL.filter(function(x){return!x.tipo||x.tipo==='visita'}),CA=ALL.filter(function(x){return x.tipo==='carrito'}),PG=ALL.filter(function(x){return x.tipo==='pago'});
    function dkey(t){var d=new Date(t);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
    var hoy=dkey(Date.now()), ent=V.filter(function(x){return x.origen!=='interno'});
    function cnt(arr,f){var m={};arr.forEach(function(x){var k=f(x);m[k]=(m[k]||0)+1});return Object.keys(m).map(function(k){return[k,m[k]]}).sort(function(a,b){return b[1]-a[1]})}
    function since(n){var t=Date.now()-n*864e5;return function(x){return new Date(x.creada).getTime()>=t}}
    var dias=[];for(var i=13;i>=0;i--){dias.push(dkey(Date.now()-i*864e5))}
    var porDia={},pvDia={};ent.forEach(function(x){var k=dkey(x.creada);porDia[k]=(porDia[k]||0)+1});V.forEach(function(x){var k=dkey(x.creada);pvDia[k]=(pvDia[k]||0)+1});
    var mx=Math.max.apply(null,dias.map(function(k){return porDia[k]||0}).concat([1]));
    function tabla(t,rows){return'<h3 style="margin:22px 0 8px">'+t+'</h3>'+(rows.length?'<table style="width:100%;border-collapse:collapse">'+rows.slice(0,10).map(function(r){return'<tr><td style="padding:6px 0;border-bottom:1px solid #eee">'+esc(r[0])+'</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right"><strong>'+r[1]+'</strong></td></tr>'}).join('')+'</table>':'<p class="empty">Sin datos todavía.</p>')}
    var ON={directo:'Directo (escriben la web o enlace guardado)',instagram:'Instagram',facebook:'Facebook',google:'Google',tiktok:'TikTok',temu:'Temu',pinterest:'Pinterest',whatsapp:'WhatsApp',buscadores:'Otros buscadores',compartido:'🔗 Enlace compartido por un cliente'};
    var e7=ent.filter(since(7)), v7=V.filter(since(7)), c7=CA.filter(since(7)), g7=PG.filter(since(7)), cHoy=CA.filter(function(x){return dkey(x.creada)===hoy}), gHoy=PG.filter(function(x){return dkey(x.creada)===hoy});
    function zona(x){return x.provincia?(x.ciudad?x.ciudad+' ('+x.provincia+')':x.provincia):'Sin dato'}
    function hora(t){var d=new Date(t);return('0'+d.getDate()).slice(-2)+'/'+('0'+(d.getMonth()+1)).slice(-2)+' '+('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}
    function soloHora(t){var d=new Date(t);return('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)}
    var DISP={movil:'📱 Móvil',tablet:'Tablet',ordenador:'💻 Ordenador'};
    function pagina(r){r=r||'/';if(r==='/'||r==='/index.html')return'Portada';return r.replace(/^\//,'').replace(/\.html$/,'').replace(/\/$/,'').replace(/[-\/]/g,' › ')||'Portada'}
    /* Recorridos: agrupa la entrada y lo que hace después la misma persona (misma zona y dispositivo, sin parar más de 30 min) */
    var asc=ALL.slice().reverse(), RS=[], abiertos={};
    asc.forEach(function(x){var k=zona(x)+'|'+(x.disp||''), t=new Date(x.creada).getTime(), r=abiertos[k];
      var entrada=(!x.tipo||x.tipo==='visita')&&x.origen!=='interno';
      if(entrada||!r||t-r.fin>30*60000){r={ini:t,fin:t,origen:entrada?x.origen:(x.origen||'interno'),zona:zona(x),disp:x.disp,pags:[],carro:[],pago:0};RS.push(r);abiertos[k]=r}
      r.fin=t;
      if(!x.tipo||x.tipo==='visita'){var pg=pagina(x.ruta);if(r.pags[r.pags.length-1]!==pg)r.pags.push(pg)}
      else if(x.tipo==='carrito')r.carro.push(x.producto||'Producto');
      else if(x.tipo==='pago')r.pago++;
    });
    RS.reverse();
    window._pkVis={RS:RS,ALL:ALL};
    function pintarRegistro(dias,n){
      var t0=dias?Date.now()-dias*864e5:0, lista=RS.filter(function(r){return r.ini>=t0});
      var html='<p style="font-size:14px;margin:4px 0 10px"><strong>'+lista.length+'</strong> visitas en este periodo. Cada fila es una persona: cuándo entró, desde dónde, qué páginas vio y qué añadió al carrito.</p>';
      if(!lista.length)return html+'<p class="empty">Sin visitas en este periodo.</p>';
      var dia='';
      html+='<div style="font-size:14px">'+lista.slice(0,n).map(function(r){
        var d=dkey(r.ini), cab='';
        if(d!==dia){dia=d;var f=new Date(r.ini);cab='<div style="margin:16px 0 6px;font-weight:700;color:#23305C">'+f.toLocaleDateString('es-ES',{weekday:'long',day:'numeric',month:'long'})+'</div>'}
        var mins=Math.round((r.fin-r.ini)/60000);
        return cab+'<div style="border:1px solid #eee;border-radius:12px;padding:10px 12px;margin:0 0 8px;background:#fff">'+
          '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><strong>🕒 '+soloHora(r.ini)+(mins>0?' <small style="font-weight:400">('+mins+' min)</small>':'')+'</strong><span>📍 '+esc(r.zona)+' · '+(DISP[r.disp]||esc(r.disp||''))+'</span></div>'+
          '<div style="margin-top:4px">🔗 Viene de: <strong>'+esc(ON[r.origen]||(r.origen==='interno'?'Ya estaba en la web':r.origen))+'</strong></div>'+
          '<div style="margin-top:4px">👀 Páginas ('+r.pags.length+'): '+(r.pags.length?r.pags.map(function(p){return'<span style="display:inline-block;background:#F4EEE4;border-radius:8px;padding:1px 7px;margin:2px 3px 0 0">'+esc(p)+'</span>'}).join(''):'—')+'</div>'+
          (r.carro.length?'<div style="margin-top:4px;color:#C2410C">🛒 Añadió al carrito: <strong>'+r.carro.map(esc).join(', ')+'</strong></div>':'')+
          (r.pago?'<div style="margin-top:4px;color:#15803D">💳 Fue a pagar</div>':'')+
          '</div>'}).join('')+'</div>'+
        (lista.length>n?'<button type="button" class="btn" id="pkVerMas" style="margin-top:8px">Ver más visitas</button>':'');
      return html;
    }
    p.innerHTML='<h2>Visitas de la tienda</h2><p style="font-size:14px;margin-top:-6px">Contador propio y anónimo: cuenta a <strong>todos</strong> los que entran, acepten o no las cookies. Una «visita» es cada vez que alguien llega desde fuera; «páginas vistas» son todas las páginas que miran. La zona es aproximada (sale de la conexión a internet; en el móvil a veces marca la capital). Tus propias visitas no cuentan.</p>'+
      '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:14px 0">'+[['Hoy',porDia[hoy]||0,pvDia[hoy]||0,cHoy.length,gHoy.length],['Últimos 7 días',e7.length,v7.length,c7.length,g7.length],['Últimos 30 días',ent.length,V.length,CA.length,PG.length]].map(function(c){return'<div class="order" style="flex:1;min-width:150px;margin:0"><small>'+c[0]+'</small><div style="font-size:30px;font-weight:700">'+c[1]+'</div><small>visitas · '+c[2]+' páginas vistas</small><div style="margin-top:6px;font-size:14px">🛒 <strong>'+c[3]+'</strong> al carrito · 💳 <strong>'+c[4]+'</strong> fueron a pagar</div></div>'}).join('')+'</div>'+
      '<h3 style="margin:18px 0 8px">Visitas por día (últimas 2 semanas)</h3><div style="display:flex;align-items:flex-end;gap:4px;height:130px;border-bottom:1px solid #ddd">'+dias.map(function(k){var n=porDia[k]||0;return'<div title="'+k+': '+n+' visitas" style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center"><small style="font-size:11px">'+(n||'')+'</small><div style="width:100%;background:#23305C;border-radius:4px 4px 0 0;height:'+Math.round(100*n/mx)+'px"></div></div>'}).join('')+'</div><div style="display:flex;gap:4px">'+dias.map(function(k){return'<small style="flex:1;text-align:center;font-size:10px">'+k.slice(8)+'/'+k.slice(5,7)+'</small>'}).join('')+'</div>'+
      '<h3 style="margin:26px 0 6px">📋 Registro de visitas: cuándo, desde dónde y qué miran</h3>'+
      '<div id="pkRango" style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0">'+[['Hoy',1],['7 días',7],['30 días',30]].map(function(b,i){return'<button type="button" data-d="'+b[1]+'" style="border:1px solid #23305C;border-radius:999px;padding:5px 12px;background:'+(i===1?'#23305C':'#fff')+';color:'+(i===1?'#fff':'#23305C')+';cursor:pointer">'+b[0]+'</button>'}).join('')+'</div>'+
      '<div id="pkRegistro">'+pintarRegistro(7,40)+'</div>'+
      tabla('¿Desde dónde entran? Zona aproximada (7 días)',cnt(e7,zona))+
      tabla('🛒 Productos añadidos al carrito (7 días)',cnt(c7,function(x){return x.producto||'Producto'}))+
      '<h3 style="margin:22px 0 8px">🛒 Últimos añadidos al carrito</h3>'+(CA.length?'<table style="width:100%;border-collapse:collapse;font-size:14px">'+CA.slice(0,30).map(function(x){return'<tr><td style="padding:6px 8px 6px 0;border-bottom:1px solid #eee;white-space:nowrap">'+hora(x.creada)+'</td><td style="padding:6px 8px 6px 0;border-bottom:1px solid #eee">'+esc(x.producto||'Producto')+'</td><td style="padding:6px 0;border-bottom:1px solid #eee;text-align:right">'+esc(zona(x))+(x.origen&&x.origen!=='interno'?' · '+esc(ON[x.origen]||x.origen):'')+'</td></tr>'}).join('')+'</table>':'<p class="empty">Nadie ha añadido nada todavía.</p>')+
      tabla('¿De qué web vienen? (7 días)',cnt(e7,function(x){return ON[x.origen]||x.origen}))+
      tabla('Páginas más vistas (7 días)',cnt(v7,function(x){return pagina(x.ruta)}))+
      tabla('Dispositivo (7 días)',cnt(e7,function(x){return DISP[x.disp]||x.disp}));
    (function(){var rd=7,n=40,box=document.getElementById('pkRegistro'),rg=document.getElementById('pkRango');
      function upd(){box.innerHTML=pintarRegistro(rd,n);var b=document.getElementById('pkVerMas');if(b)b.onclick=function(){n+=40;upd()}}
      rg.addEventListener('click',function(e){var b=e.target.closest('button[data-d]');if(!b)return;rd=+b.dataset.d;n=40;[].forEach.call(rg.children,function(x){var on=x===b;x.style.background=on?'#23305C':'#fff';x.style.color=on?'#fff':'#23305C'});upd()});
      upd();})();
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
