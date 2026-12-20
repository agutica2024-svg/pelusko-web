/* Pelusko: reseñas de productos. Solo opinan clientes que compraron el producto (se comprueba en el servidor)
   y cada reseña se publica cuando la tienda la aprueba. */
(function(){
var C=window.PELUSKO_CFG||{}, URL_=C.supabaseUrl||'https://oaeclhljgzzsvpcxbkar.supabase.co', KEY=C.supabaseKey||'';
var R={}; /* producto -> [reseñas] */
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function stars(n){var s='';for(var i=1;i<=5;i++)s+=i<=Math.round(n)?'★':'☆';return s}
function media(a){return a.reduce(function(s,x){return s+x.estrellas},0)/a.length}
function fmt(n){return n.toFixed(1).replace('.',',')}
var css='.pk-rev{display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:0;font:inherit;font-size:14px;font-weight:700;color:#23305C;cursor:pointer;text-align:left}.pk-rev .st{color:#F2A900;letter-spacing:1px;font-size:15px}.pk-rev .n{text-decoration:underline;font-weight:600;color:#4E5676}'+
'.pk-rv{position:fixed;inset:0;z-index:2147482000;background:rgba(35,48,92,.45);display:flex;align-items:flex-start;justify-content:center;padding:5vh 14px;overflow:auto}.pk-rv .box{background:#fff;color:#23305C;border-radius:22px;max-width:560px;width:100%;padding:24px;box-shadow:0 20px 60px rgba(0,0,0,.25);position:relative}'+
'.pk-rv h2{font-family:Fredoka,system-ui,sans-serif;font-size:24px;margin:0 36px 4px 0}.pk-rv .x{position:absolute;top:14px;right:14px;width:38px;height:38px;border-radius:50%;border:0;background:#F5ECDF;font-size:20px;cursor:pointer;color:#23305C}'+
'.pk-rv .avg{display:flex;align-items:center;gap:8px;margin:6px 0 14px;font-weight:700}.pk-rv .avg .st{color:#F2A900;font-size:20px;letter-spacing:2px}'+
'.pk-rv .it{border-top:1px solid #EFEAE3;padding:12px 0}.pk-rv .it .st{color:#F2A900;letter-spacing:1px}.pk-rv .it b{margin-right:6px}.pk-rv .it small{color:#7a8099}.pk-rv .it p{margin:6px 0 0;color:#4E5676}'+
'.pk-rv .empty{color:#4E5676;margin:0 0 8px}.pk-rv form{border-top:2px solid #EFEAE3;margin-top:12px;padding-top:16px;display:flex;flex-direction:column;gap:10px}.pk-rv form h3{font-size:19px;margin:0}.pk-rv form .note{font-size:13.5px;color:#4E5676;margin:0}'+
'.pk-rv label{font-weight:700;font-size:14px;display:flex;flex-direction:column;gap:4px}.pk-rv input,.pk-rv textarea{font:inherit;font-size:16px;padding:10px 12px;border:2px solid #E3DED6;border-radius:12px;color:#23305C}.pk-rv textarea{min-height:96px;resize:vertical}'+
'.pk-rv .pick{display:flex;gap:4px}.pk-rv .pick button{font-size:30px;line-height:1;background:none;border:0;cursor:pointer;color:#D9D4CC;padding:0 2px}.pk-rv .pick button.on{color:#F2A900}'+
'.pk-rv .send{background:#23305C;color:#fff;border:0;border-radius:999px;font:inherit;font-weight:800;font-size:16px;padding:12px 20px;cursor:pointer;align-self:flex-start}.pk-rv .send:disabled{opacity:.6}.pk-rv .msg{font-weight:700;margin:0}.pk-rv .msg.err{color:#C0392B}';
function cards(){return document.querySelectorAll('article.prod[data-id]')}
function paint(){
  cards().forEach(function(c){
    var id=c.getAttribute('data-id'), a=R[id]||[], b=c.querySelector('.pk-rev');
    if(!b){b=document.createElement('button');b.type='button';b.className='pk-rev';b.onclick=function(){open(c)};
      var h=c.querySelector('h3');if(!h)return;h.insertAdjacentElement('afterend',b);}
    b.innerHTML=a.length?'<span class="st" aria-hidden="true">'+stars(media(a))+'</span><span>'+fmt(media(a))+'</span><span class="n">'+a.length+(a.length===1?' opinión':' opiniones')+'</span>':'<span class="st" aria-hidden="true">☆☆☆☆☆</span><span class="n">Opiniones de clientes</span>';
    b.setAttribute('aria-label',a.length?('Valoración '+fmt(media(a))+' de 5, '+a.length+' opiniones. Ver opiniones'):'Ver o escribir opiniones');
  });
}
function open(card){
  var id=card.getAttribute('data-id'), name=(card.querySelector('h3')||{}).textContent||'', a=R[id]||[], val=0;
  var d=document.createElement('div');d.className='pk-rv';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Opiniones de '+name);
  d.innerHTML='<div class="box"><button type="button" class="x" aria-label="Cerrar">×</button><h2>'+esc(name)+'</h2>'+
    (a.length?'<div class="avg"><span class="st">'+stars(media(a))+'</span>'+fmt(media(a))+' de 5 · '+a.length+(a.length===1?' opinión':' opiniones')+'</div>'+a.map(function(r){return'<div class="it"><b>'+esc(r.nombre)+'</b><span class="st">'+stars(r.estrellas)+'</span> <small>'+new Date(r.creada).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})+' · Compra verificada</small><p>'+esc(r.texto)+'</p></div>'}).join(''):'<p class="empty">Todavía no hay opiniones de este producto. ¿Lo has comprado? ¡Sé el primero en contarnos qué tal! 🐾</p>')+
    '<form novalidate><h3>Escribe tu opinión</h3><p class="note">Solo pueden opinar los clientes que han comprado este producto en peluskoshop.com. Usa el mismo correo con el que hiciste la compra (no se publica). Revisamos cada opinión antes de publicarla.</p>'+
    '<div><span style="font-weight:700;font-size:14px">Tu valoración</span><div class="pick" role="radiogroup" aria-label="Estrellas">'+[1,2,3,4,5].map(function(i){return'<button type="button" role="radio" aria-checked="false" aria-label="'+i+' estrella'+(i>1?'s':'')+'" data-v="'+i+'">★</button>'}).join('')+'</div></div>'+
    '<label>Correo de la compra<input type="email" name="email" autocomplete="email" required maxlength="120"></label>'+
    '<label>Tu nombre (como aparecerá)<input type="text" name="nombre" autocomplete="given-name" required maxlength="40" placeholder="Ej.: Laura y su perro Toby"></label>'+
    '<label>Tu opinión<textarea name="texto" required maxlength="800" placeholder="¿Qué tal le ha ido a tu peludo?"></textarea></label>'+
    '<button type="submit" class="send">Enviar opinión</button><p class="msg" aria-live="polite"></p></form></div>';
  document.body.appendChild(d);
  var prev=document.activeElement;
  function close(){d.remove();document.removeEventListener('keydown',k);if(prev&&prev.focus)prev.focus()}
  function k(e){if(e.key==='Escape')close()}
  document.addEventListener('keydown',k);
  d.querySelector('.x').onclick=close; d.addEventListener('click',function(e){if(e.target===d)close()});
  var pk=d.querySelectorAll('.pick button');
  pk.forEach(function(b){b.onclick=function(){val=+b.dataset.v;pk.forEach(function(o){var on=+o.dataset.v<=val;o.classList.toggle('on',on);o.setAttribute('aria-checked',+o.dataset.v===val)})}});
  var f=d.querySelector('form'), m=f.querySelector('.msg'), s=f.querySelector('.send');
  f.onsubmit=function(e){e.preventDefault();m.className='msg';
    var email=f.email.value.trim(), nombre=f.nombre.value.trim(), texto=f.texto.value.trim();
    var err=!val?'Elige cuántas estrellas le das.':!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)?'Revisa el correo.':nombre.length<2?'Escribe tu nombre.':texto.length<10?'Cuéntanos un poco más (mínimo 10 letras).':'';
    if(err){m.className='msg err';m.textContent=err;return}
    s.disabled=true;s.textContent='Enviando…';
    fetch(URL_+'/functions/v1/resena',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({producto:id,email:email,nombre:nombre,estrellas:val,texto:texto})})
      .then(function(r){return r.json().then(function(j){return{ok:r.ok,j:j}})})
      .then(function(x){if(!x.ok)throw new Error(x.j&&x.j.error||'error');f.innerHTML='<h3>¡Gracias! 💛</h3><p class="note">'+esc(x.j.mensaje||'Revisaremos tu opinión y la publicaremos en unos días.')+'</p>'})
      .catch(function(e2){s.disabled=false;s.textContent='Enviar opinión';m.className='msg err';m.textContent=(e2&&e2.message&&e2.message!=='error'?e2.message:'No se ha podido enviar. Inténtalo de nuevo o escríbenos a info@peluskoshop.com.')});
  };
  d.querySelector('.x').focus();
}
function load(){
  if(!cards().length)return;
  var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
  paint();
  fetch(URL_+'/rest/v1/resenas?select=producto_id,nombre,estrellas,texto,creada&order=creada.desc&limit=1000',{headers:{apikey:KEY,Authorization:'Bearer '+KEY}})
    .then(function(r){return r.ok?r.json():[]}).then(function(rows){R={};(rows||[]).forEach(function(x){(R[x.producto_id]=R[x.producto_id]||[]).push(x)});paint()}).catch(function(){});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',load);else load();
})();
