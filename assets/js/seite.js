/* Unterseiten: weiches Scrollen, Einblenden, Bild-Mitschwimmen. Ohne Bewegung ist alles sofort sichtbar.
   Bereichsseiten: Karten oben wählen die Seite, nur der Teil darunter (#seite) wechselt, die Adresse wechselt mit. */
(function(){
  var html=document.documentElement;
  var kopf=document.getElementById('kopf');
  var main=document.getElementById('inhalt');
  var bewegt=html.classList.contains('bewegt') && window.gsap && window.ScrollTrigger && window.Lenis;
  var lenis=null;

  /* Kopfleiste bekommt beim Scrollen eine feine Kante */
  var setz=function(){kopf.classList.toggle('gescrollt',window.scrollY>24);};
  window.addEventListener('scroll',setz,{passive:true}); setz();

  function kopfH(){return kopf?kopf.offsetHeight:0;}
  function springe(y,weich){
    if(lenis){lenis.scrollTo(y,weich?{duration:.9}:{immediate:true,force:true});}
    else window.scrollTo({top:y,behavior:weich?'smooth':'auto'});
  }

  /* Sprungmarken auf derselben Seite weich anfahren (gilt auch für nachgeladene Inhalte) */
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href*="#"]'); if(!a||!lenis) return;
    var u=new URL(a.href,location.href);
    if(u.pathname!==location.pathname||!u.hash) return;
    var z=document.getElementById(decodeURIComponent(u.hash.slice(1))); if(!z) return;
    e.preventDefault(); lenis.scrollTo(z,{offset:-(kopfH()+16),duration:1.1}); history.replaceState(history.state,'',u.hash);
  });

  /* Bewegung für einen Inhaltsbereich einrichten */
  function belebe(root,ersterAufruf){
    if(!bewegt){return;}
    if(ersterAufruf){
      gsap.from('.s-kopf .pfad, .b-wahl-kopf, .s-kopf h1, .s-etikett, .s-lead',{y:24,autoAlpha:0,duration:.9,ease:'power3.out',stagger:.08,delay:.05});
      gsap.from('.b-karten li',{y:18,autoAlpha:0,duration:.8,ease:'power3.out',stagger:.05,delay:.12});
    }
    var sb=root.querySelector('.s-bild');
    if(sb){
      if(ersterAufruf) gsap.from(sb,{clipPath:'inset(8% 6% 0 6% round 18px)',duration:1.3,ease:'power3.out',delay:.15});
      gsap.fromTo(sb.querySelector('img'),{yPercent:-5,scale:1.1},{yPercent:5,scale:1.1,ease:'none',scrollTrigger:{trigger:sb,start:'top bottom',end:'bottom top',scrub:true}});
    }
    /* Einblenden; Geschwister in einer Reihe leicht versetzt */
    gsap.utils.toArray(root.querySelectorAll('[data-ein]')).forEach(function(el){
      var gesch=Array.prototype.filter.call(el.parentNode.children,function(k){return k.hasAttribute('data-ein');});
      var i=gesch.length>1?gesch.indexOf(el):0;
      if(el.closest('.lauf,.textliste,.fliess')) i=0;
      gsap.to(el,{autoAlpha:1,y:0,duration:.85,ease:'power3.out',delay:Math.min(i*.07,.28),
        scrollTrigger:{trigger:el,start:'top 90%',once:true}});
    });
    /* Trennlinien ziehen von links ein */
    gsap.utils.toArray(root.querySelectorAll('.linie')).forEach(function(l){
      gsap.fromTo(l,{scaleX:0},{scaleX:1,duration:1.2,ease:'power3.out',scrollTrigger:{trigger:l,start:'top 92%',once:true}});
    });
    /* Grosse Zitate färben sich Wort für Wort ein */
    root.querySelectorAll('.motto-text').forEach(function(z){
      z.innerHTML=z.textContent.trim().split(/\s+/).map(function(w){return '<span class="wort">'+w+'</span>';}).join(' ');
      gsap.fromTo(z.querySelectorAll('.wort'),{opacity:.18},{opacity:1,ease:'none',stagger:.1,scrollTrigger:{trigger:z,start:'top 80%',end:'bottom 50%',scrub:.6}});
    });
    /* Notbremse: falls Animationen nicht laufen, nach 3 s sichtbar schalten */
    setTimeout(function(){
      root.querySelectorAll('[data-ein]').forEach(function(el){
        if(getComputedStyle(el).opacity==='0' && el.getBoundingClientRect().top<innerHeight){gsap.set(el,{autoAlpha:1,y:0});}
      });
    },3000);
  }

  if(bewegt){
    gsap.registerPlugin(ScrollTrigger);
    lenis=new Lenis({lerp:.09,smoothWheel:true});
    window.lenisInst=lenis;
    lenis.on('scroll',ScrollTrigger.update);
    gsap.ticker.add(function(t){lenis.raf(t*1000);});
    gsap.ticker.lagSmoothing(0);
    window.addEventListener('scroll',ScrollTrigger.update,{passive:true});
    if(location.hash){var z0=document.getElementById(decodeURIComponent(location.hash.slice(1))); if(z0) setTimeout(function(){lenis.scrollTo(z0,{offset:-(kopfH()+16),immediate:true});},60);}
    belebe(document,true);
  } else {
    html.classList.remove('bewegt');
  }

  /* ───── Bereichsseiten: Wechsel an Ort und Stelle ───── */
  var wahl=main&&main.querySelector('.b-wahl'), leiste=main&&main.querySelector('.bereichsnav'), seite=document.getElementById('seite');
  if(!wahl||!leiste||!seite) return;

  /* Schmale Leiste zeigen, sobald die Karten oben aus dem Blick sind */
  function leisteZeigen(ja){
    leiste.classList.toggle('ist-da',ja);
    if(ja) leiste.removeAttribute('inert'); else leiste.setAttribute('inert','');
  }
  if(window.IntersectionObserver){
    new IntersectionObserver(function(e){leisteZeigen(!e[0].isIntersecting);},{rootMargin:'-'+kopfH()+'px 0px 0px 0px'}).observe(wahl.querySelector('.b-karten')||wahl);
  }

  if(!window.fetch||!window.DOMParser||!history.pushState) return;
  var pfade={};
  wahl.querySelectorAll('.b-karte').forEach(function(a){pfade[new URL(a.href).pathname]=1;});
  var cache={};
  function holen(url){
    url=url.split('#')[0];
    if(!cache[url]) cache[url]=fetch(url,{credentials:'same-origin'}).then(function(r){if(!r.ok) throw new Error(r.status); return r.text();})
      .catch(function(err){delete cache[url]; throw err;});
    return cache[url];
  }
  /* Nur Links auf Seiten desselben Bereichs (Karten, Leiste, Querverweise im Text) */
  function bereichsLink(t){
    var a=t&&t.closest?t.closest('a[href]'):null;
    if(!a||a.target||a.hasAttribute('download')||a.origin!==location.origin||!pfade[a.pathname]||a.hash) return null;
    if(!main.contains(a)) return null;
    return a;
  }
  ['pointerover','touchstart','focusin'].forEach(function(ev){
    document.addEventListener(ev,function(e){var a=bereichsLink(e.target); if(a&&a.pathname!==location.pathname) holen(a.href).catch(function(){});},{passive:true});
  });
  document.addEventListener('click',function(e){
    var a=bereichsLink(e.target);
    if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    e.preventDefault();
    if(a.pathname===location.pathname){ if(!a.closest('.b-wahl')) zumTitel(true); return; }
    wechsle(a.href,true,a);
  });
  history.replaceState({bereich:1},'',location.href);
  window.addEventListener('popstate',function(e){ if(e.state&&e.state.bereich) wechsle(location.href,false,null); });

  function markiere(url){
    var pfad=new URL(url,location.href).pathname;
    document.querySelectorAll('.b-karte, .bereichsnav a, #kopf a[href], #mobilmenue a[href]').forEach(function(x){
      if(x.closest('.nav-haupt')||x.classList.contains('nav-haupt')) return;
      if(new URL(x.href).pathname===pfad) x.setAttribute('aria-current','page'); else x.removeAttribute('aria-current');
    });
  }
  /* Gewählte Karte bzw. Pille in die Mitte ihrer Reihe holen (nur wenn die Reihe seitlich läuft) */
  function mittig(box){
    var a=box&&box.querySelector('[aria-current="page"]'); if(!a||box.scrollWidth<=box.clientWidth) return;
    var el=a.closest('li')||a, l=el.offsetLeft-box.offsetLeft;
    var ziel=l-(box.clientWidth-el.offsetWidth)/2;
    if(box.scrollTo) box.scrollTo({left:ziel,behavior:bewegt?'smooth':'auto'}); else box.scrollLeft=ziel;
  }
  /* Neuer Titel muss im Blick stehen. Passt er zusammen mit den Karten auf den Schirm, ganz nach oben
     (Übersicht + Titel), sonst direkt unter die schmale Leiste. Gesprungen wird, solange der Inhalt ausgeblendet ist. */
  function zumTitel(weich){
    var r=seite.getBoundingClientRect(), h=seite.querySelector('h1'), oben=kopfH();
    var hb=h?h.getBoundingClientRect().bottom:r.top+200;
    if(r.top>=oben-2 && hb<=innerHeight-16) return;
    var y=(hb-r.top)+(window.scrollY+r.top)<=innerHeight-24 ? 0 : window.scrollY+r.top-oben-(leiste.offsetHeight||0)+1;
    springe(Math.max(0,y),!!weich);
  }
  function ansage(text){
    var el=document.getElementById('bn-ansage');
    if(!el){el=document.createElement('p');el.id='bn-ansage';el.className='sr-only';el.setAttribute('aria-live','polite');document.body.appendChild(el);}
    el.textContent=text;
  }

  var lauf=0;
  function wechsle(url,neuerEintrag,quelle){
    var nr=++lauf;
    var fokusWar=quelle&&quelle===document.activeElement;
    markiere(url);
    mittig(wahl.querySelector('.b-karten')); mittig(leiste.querySelector('.innen'));
    var alt=[].slice.call(seite.children);
    alt.forEach(function(el){el.classList.add('bn-raus');});
    var warte=new Promise(function(r){setTimeout(r,bewegt?170:0);});
    Promise.all([holen(url),warte]).then(function(werte){
      if(nr!==lauf) return;
      var doc=new DOMParser().parseFromString(werte[0],'text/html');
      var neu=doc.getElementById('seite');
      if(!neu){location.href=url;return;}
      if(bewegt) ScrollTrigger.getAll().forEach(function(t){t.kill();});
      var knoten=[].map.call(neu.childNodes,function(k){return document.importNode(k,true);});
      seite.replaceChildren.apply(seite,knoten);
      document.title=doc.title;
      var md=document.querySelector('meta[name="description"]'), nd=doc.querySelector('meta[name="description"]');
      if(md&&nd) md.setAttribute('content',nd.getAttribute('content'));
      if(neuerEintrag) history.pushState({bereich:1},'',url);
      if(lenis) lenis.resize();
      zumTitel(false);
      var rein=[].slice.call(seite.children);
      rein.forEach(function(el){el.classList.add('bn-rein');});
      belebe(seite,false);
      if(bewegt){
        ScrollTrigger.refresh();
        gsap.from(seite.querySelectorAll('.s-kopf h1, .s-kopf .s-lead'),{y:16,duration:.6,ease:'power3.out',stagger:.06});
      }
      requestAnimationFrame(function(){requestAnimationFrame(function(){rein.forEach(function(el){el.classList.add('bn-weich');el.classList.remove('bn-rein');}); setTimeout(function(){rein.forEach(function(el){el.classList.remove('bn-weich');});},650);});});
      if(fokusWar){
        var h=seite.querySelector('h1');
        if(quelle.closest('.b-wahl, .bereichsnav')) quelle.focus({preventScroll:true});
        else if(h){h.setAttribute('tabindex','-1');h.focus({preventScroll:true});}
      }
      ansage(doc.title);
    }).catch(function(){location.href=url;});
  }
})();
