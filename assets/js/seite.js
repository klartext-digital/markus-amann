/* Unterseiten: weiches Scrollen, Einblenden, Bild-Mitschwimmen. Ohne Bewegung ist alles sofort sichtbar. */
(function(){
  var html=document.documentElement;
  var kopf=document.getElementById('kopf');
  var bewegt=html.classList.contains('bewegt') && window.gsap && window.ScrollTrigger && window.Lenis;

  /* Kopfleiste bekommt beim Scrollen eine feine Kante */
  var setz=function(){kopf.classList.toggle('gescrollt',window.scrollY>24);};
  window.addEventListener('scroll',setz,{passive:true}); setz();

  if(!bewegt){html.classList.remove('bewegt');return;}
  gsap.registerPlugin(ScrollTrigger);
  var lenis=new Lenis({lerp:.09,smoothWheel:true});
  window.lenisInst=lenis;
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(function(t){lenis.raf(t*1000);});
  gsap.ticker.lagSmoothing(0);
  window.addEventListener('scroll',ScrollTrigger.update,{passive:true});

  /* Sprungmarken auf derselben Seite weich anfahren */
  document.querySelectorAll('a[href*="#"]').forEach(function(a){
    a.addEventListener('click',function(e){
      var u=new URL(a.href,location.href);
      if(u.pathname!==location.pathname||!u.hash) return;
      var z=document.getElementById(decodeURIComponent(u.hash.slice(1))); if(!z) return;
      e.preventDefault(); lenis.scrollTo(z,{offset:-(kopf.offsetHeight+16),duration:1.1}); history.replaceState(null,'',u.hash);
    });
  });
  if(location.hash){var z0=document.getElementById(decodeURIComponent(location.hash.slice(1))); if(z0) setTimeout(function(){lenis.scrollTo(z0,{offset:-(kopf.offsetHeight+16),immediate:true});},60);}

  /* Seitenkopf: Titel, Text und Bild kommen ruhig herein */
  gsap.from('.s-kopf .pfad, .s-kopf h1, .s-etikett, .s-lead',{y:24,autoAlpha:0,duration:.9,ease:'power3.out',stagger:.08,delay:.05});
  var sb=document.querySelector('.s-bild');
  if(sb){
    gsap.from(sb,{clipPath:'inset(8% 6% 0 6% round 18px)',duration:1.3,ease:'power3.out',delay:.15});
    gsap.fromTo(sb.querySelector('img'),{yPercent:-5,scale:1.1},{yPercent:5,scale:1.1,ease:'none',scrollTrigger:{trigger:sb,start:'top bottom',end:'bottom top',scrub:true}});
  }

  /* Einblenden; Geschwister in einer Reihe leicht versetzt */
  gsap.utils.toArray('[data-ein]').forEach(function(el){
    var gesch=Array.prototype.filter.call(el.parentNode.children,function(k){return k.hasAttribute('data-ein');});
    var i=gesch.length>1?gesch.indexOf(el):0;
    if(el.closest('.lauf,.textliste,.fliess')) i=0;
    gsap.to(el,{autoAlpha:1,y:0,duration:.85,ease:'power3.out',delay:Math.min(i*.07,.28),
      scrollTrigger:{trigger:el,start:'top 90%',once:true}});
  });
  /* Trennlinien ziehen von links ein */
  gsap.utils.toArray('.linie').forEach(function(l){
    gsap.fromTo(l,{scaleX:0},{scaleX:1,duration:1.2,ease:'power3.out',scrollTrigger:{trigger:l,start:'top 92%',once:true}});
  });
  /* Grosse Zitate färben sich Wort für Wort ein */
  document.querySelectorAll('.motto-text').forEach(function(z){
    z.innerHTML=z.textContent.trim().split(/\s+/).map(function(w){return '<span class="wort">'+w+'</span>';}).join(' ');
    gsap.fromTo(z.querySelectorAll('.wort'),{opacity:.18},{opacity:1,ease:'none',stagger:.1,scrollTrigger:{trigger:z,start:'top 80%',end:'bottom 50%',scrub:.6}});
  });

  /* Notbremse: falls Animationen nicht laufen, nach 3 s sichtbar schalten */
  setTimeout(function(){
    document.querySelectorAll('[data-ein]').forEach(function(el){
      if(getComputedStyle(el).opacity==='0' && el.getBoundingClientRect().top<innerHeight){gsap.set(el,{autoAlpha:1,y:0});}
    });
  },3000);
})();
