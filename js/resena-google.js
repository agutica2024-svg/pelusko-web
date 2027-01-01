/* Pelusko: encuesta de Reseñas de Clientes en Google tras la compra (página /gracias/) */
(function(){
  var MERCHANT=5937980626;
  var id=new URLSearchParams(location.search).get('pedido')||'';
  if(!/^cs_(live|test)_/.test(id))return;
  try{if(sessionStorage.getItem('pk_gcr_'+id))return;}catch(e){}
  function entrega(){ /* 7 días hábiles desde hoy (plazo máximo de entrega) */
    var d=new Date(),n=0;while(n<7){d.setDate(d.getDate()+1);var w=d.getDay();if(w!==0&&w!==6)n++;}
    var m=d.getMonth()+1,dd=d.getDate();return d.getFullYear()+'-'+(m<10?'0':'')+m+'-'+(dd<10?'0':'')+dd;}
  var url=(window.PELUSKO_CFG&&PELUSKO_CFG.supabaseUrl||'https://oaeclhljgzzsvpcxbkar.supabase.co')+'/functions/v1/pedido-resena?s='+encodeURIComponent(id);
  fetch(url).then(function(r){return r.ok?r.json():null}).then(function(p){
    if(!p||!p.email)return;
    window.renderOptIn=function(){window.gapi.load('surveyoptin',function(){
      window.gapi.surveyoptin.render({merchant_id:MERCHANT,order_id:id,email:p.email,delivery_country:p.pais||'ES',estimated_delivery_date:entrega(),opt_in_style:'CENTER_DIALOG'});
      try{sessionStorage.setItem('pk_gcr_'+id,'1')}catch(e){}
    })};
    window.___gcfg={lang:'es'};
    var s=document.createElement('script');s.src='https://apis.google.com/js/platform.js?onload=renderOptIn';s.async=true;s.defer=true;document.head.appendChild(s);
  }).catch(function(){});
})();
