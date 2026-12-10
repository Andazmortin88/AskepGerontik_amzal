(function(root){
 'use strict';let overlay,timer,previous;
 function show(message='Memeriksa akun Google Anda…'){
  if(!overlay){overlay=document.createElement('div');overlay.className='gerontik-transition';overlay.hidden=true;
   overlay.innerHTML='<div class="gerontik-transition-card"><div class="gerontik-orbit" aria-hidden="true"><span>AG</span><svg viewBox="0 0 180 80"><path d="M5 42h38l12-22 18 43 18-51 18 30h66"/></svg></div><p class="gerontik-kicker">RUANG PRAKTIK DIGITAL</p><h1>Askep <em>Gerontik</em></h1><p class="gerontik-loading-message" role="status" aria-live="polite"></p><div class="gerontik-loading-track" aria-hidden="true"><i></i></div><p class="gerontik-loading-help" hidden>Proses memerlukan waktu lebih lama. Periksa koneksi Anda. <a href="">Coba muat ulang</a> · <a href="portal.html?masuk=1">Halaman masuk</a></p></div>';
   document.body.append(overlay);
  }
  if(overlay.hidden){previous=document.activeElement;overlay.hidden=false;document.body.classList.add('gerontik-is-loading');}
  overlay.querySelector('[role=status]').textContent=message;clearTimeout(timer);overlay.querySelector('.gerontik-loading-help').hidden=true;
  timer=setTimeout(()=>{overlay.querySelector('.gerontik-loading-help').hidden=false;},25000);
 }
 function hide(){clearTimeout(timer);if(overlay)overlay.hidden=true;document.body.classList.remove('gerontik-is-loading');try{sessionStorage.removeItem('gerontik-login-pending');}catch{}if(previous?.isConnected&&previous!==document.body)previous.focus({preventScroll:true});}
 root.GerontikLoading={show,hide};
 let pending=false;try{pending=sessionStorage.getItem('gerontik-login-pending')==='1';}catch{}
 if(location.pathname.endsWith('/learning-v6.html')||new URLSearchParams(location.search).has('code')||pending)show();
})(globalThis);
