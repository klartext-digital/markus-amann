/* Startseite Markus Amann: Scroll-Szene Porträt → Schalter → zwei Räume */
(function(){
  var html=document.documentElement;
  var kopf=document.getElementById('kopf');
  var burger=document.getElementById('burger');
  var bewegt=html.classList.contains('bewegt') && window.gsap && window.ScrollTrigger;

  /* Ohne Bewegung: Kopfleiste wird hell, sobald das Foto vorbei ist */
  if(!bewegt){
    html.classList.remove('bewegt');
    var held=document.querySelector('.held');
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  var lenis=new Lenis({lerp:.09,smoothWheel:true});
  window.lenisInst=lenis;
  lenis.on('scroll',ScrollTrigger.update);
  gsap.ticker.add(function(t){lenis.raf(t*1000);});
  gsap.ticker.lagSmoothing(0);
  window.addEventListener('scroll',ScrollTrigger.update,{passive:true});

  var schalter=document.getElementById('schalter-knopf');
  var griff=schalter.querySelector('.griff');
  schalter.setAttribute('aria-checked','false');

  /* Anfangszustände der Schalter-Szene */
  gsap.set('.schalter-zeile',{autoAlpha:0,scale:.55});
  gsap.set('.satz-aus > *',{autoAlpha:0,y:40});
  gsap.set('.satz-an > *',{autoAlpha:0,y:40});
  gsap.set('.satz-an',{autoAlpha:1});

  var U=10;             /* Gesamtlänge der Zeitleiste */
  var AN=5.4;           /* hier legt sich der Schalter um */
  var tl=gsap.timeline({defaults:{ease:'none'}});

  /* 1 · Porträt tritt zurück: Text zieht nach oben, Foto wird weich und blau getönt */
  tl.to('.held-links',{yPercent:-60,autoAlpha:0,duration:2},0)
    .to('.held-rechts',{yPercent:-40,autoAlpha:0,duration:1.6},.25)
    .to('.foto',{scale:1.12,duration:4.6},0)
    .to('.foto-weich',{opacity:1,duration:2.2},.5)
    .to('.toenung',{opacity:1,duration:2},.9)
    .to('.schleier',{opacity:.35,duration:2},.9)

  /* 2 · Ein Punkt erscheint und wird zum Schalter */
    .to('.schalter-zeile',{autoAlpha:1,scale:1,duration:.9,ease:'power2.out'},2.3)
    .to('.satz-aus > *',{autoAlpha:1,y:0,duration:1,stagger:.25,ease:'power2.out'},2.5)

  /* 3 · Der Schalter legt sich um: alles wird hell */
    .to(griff,{x:26,duration:.7,ease:'power2.inOut'},AN)
    .to(schalter,{backgroundColor:'#F87F38',borderColor:'#F87F38',duration:.6},AN)
    .to('.satz-aus > *',{autoAlpha:0,y:-30,duration:.7,stagger:.1},AN)
    .to('.hellflaeche',{opacity:1,duration:1.1},AN+.2)
    .to('.schalter-etikett',{color:'#2A6490',duration:.6},AN+.3)
    .to('.satz-an > *',{autoAlpha:1,y:0,duration:1,stagger:.22,ease:'power2.out'},AN+.7)

  /* 4 · Ruhe zum Lesen, dann geht es in die zwei Räume */
    .to({},{duration:U-(AN+2.3)},AN+2.3);

  var anAb=(AN+.35)/U;
  ScrollTrigger.create({
    trigger:'.szene',start:'top top',end:'bottom bottom',scrub:.7,animation:tl,
    onUpdate:function(st){
      var an=st.progress>=anAb;
      schalter.setAttribute('aria-checked',an?'true':'false');
    }
  });

  /* Schalter (und „Die zwei Räume“) anklicken = umlegen: zur hellen Stelle scrollen */
  function zumAn(){
    var sz=document.querySelector('.szene');
    var weg=sz.offsetHeight-window.innerHeight;
    lenis.scrollTo(sz.offsetTop+weg*((AN+1.9)/U),{duration:1.6});
  }
  schalter.addEventListener('click',zumAn);
  document.querySelectorAll('[data-zum-schalter]').forEach(function(a){a.addEventListener('click',function(e){e.preventDefault();zumAn();});});

  /* Anker im Kopf: weich springen */
  document.querySelectorAll('a[href^="#"]:not([data-zum-schalter])').forEach(function(a){
    a.addEventListener('click',function(e){
      var id=a.getAttribute('href'); var z=id.length>1&&document.querySelector(id);
      if(!z) return; e.preventDefault(); lenis.scrollTo(z,{offset:-72,duration:1.2});
    });
  });

  /* Einblenden der Räume */
  gsap.utils.toArray('[data-ein]').forEach(function(el){
    /* Geschwister in einer Reihe (Karten, Listen) leicht versetzt */
    var gesch=Array.prototype.filter.call(el.parentNode.children,function(k){return k.hasAttribute('data-ein');});
    var i=gesch.length>1?gesch.indexOf(el):0;
    if(el.closest('.merkmale,.beitraege,.schritte')) i=0;   /* untereinander: kommt ohnehin nacheinander */
    gsap.to(el,{autoAlpha:1,y:0,duration:.9,ease:'power3.out',delay:Math.min(i*.08,.32),
      scrollTrigger:{trigger:el,start:'top 88%',once:true}});
  });

  /* Zitat: färbt sich beim Scrollen Wort für Wort ein */
  var zitat=document.querySelector('.zitat-woerter');
  if(zitat){
    zitat.innerHTML=zitat.textContent.trim().split(/\s+/).map(function(w){return '<span class="wort">'+w+'</span>';}).join(' ');
    zitat.setAttribute('aria-label',zitat.textContent);
    gsap.fromTo(zitat.querySelectorAll('.wort'),{opacity:.16},{opacity:1,ease:'none',stagger:.1,
      scrollTrigger:{trigger:zitat,start:'top 78%',end:'bottom 42%',scrub:.6}});
  }

  /* Merkmale: Trennlinie zieht von links ein */
  gsap.utils.toArray('.merkmal .linie').forEach(function(l){
    gsap.fromTo(l,{scaleX:0},{scaleX:1,duration:1.2,ease:'power3.out',scrollTrigger:{trigger:l,start:'top 90%',once:true}});
  });

  /* Raumfoto im Ablauf: dezentes Mitschwimmen */
  gsap.fromTo('.ablauf-bild img',{yPercent:-4,scale:1.08},{yPercent:4,scale:1.08,ease:'none',
    scrollTrigger:{trigger:'.ablauf',start:'top bottom',end:'bottom top',scrub:true}});

  /* Ablauf: die Linie zeichnet sich beim Scrollen, Nummern werden nacheinander orange */
  var weg=document.querySelector('.weg');
  if(weg){
    var wl=weg.querySelector('.weg-linie'), ws=[].slice.call(weg.querySelectorAll('.schritt'));
    var wegStand=function(p){
      weg.style.setProperty('--weg',p.toFixed(3));
      var r=wl.getBoundingClientRect(), quer=r.width>r.height;
      ws.forEach(function(s){
        var n=s.querySelector('.nr').getBoundingClientRect();
        var pos=quer?(n.left+n.width/2-r.left)/r.width:(n.top+n.height/2-r.top)/r.height;
        s.classList.toggle('ist-dran',p>=pos-.02);
      });
    };
    wegStand(0);
    ScrollTrigger.create({trigger:weg,start:'top 78%',end:'bottom 60%',scrub:.5,onUpdate:function(st){wegStand(st.progress);},onRefresh:function(st){wegStand(st.progress);}});
  }

  /* Kopf hell halten, sobald die Szene vorbei ist */

  /* Notbremse: falls Animationen nicht laufen, nach 3 s sichtbar schalten */
  setTimeout(function(){
    document.querySelectorAll('[data-ein]').forEach(function(el){
      if(getComputedStyle(el).opacity==='0' && el.getBoundingClientRect().top<innerHeight){gsap.set(el,{autoAlpha:1,y:0});}
    });
  },3000);
  /* Podcast: Schallringe und Wellen laufen nur, solange die Bühne im Blick ist (keine Dauerlast) */
  var pb=document.querySelector('.podcast-buehne');
  if(pb&&window.IntersectionObserver&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    new IntersectionObserver(function(e){pb.classList.toggle('laeuft',e[0].isIntersecting&&!document.hidden);}).observe(pb);
  }
})();
