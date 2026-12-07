/* Unterseiten: weiches Scrollen, Einblenden, Bild-Mitschwimmen. Ohne Bewegung ist alles sofort sichtbar.
   Bereichsleiste: Seiten wechseln an Ort und Stelle (wie Karten), die Adresse wechselt mit. */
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
      gsap.from('.s-kopf .pfad, .s-kopf h1, .s-etikett, .s-lead',{y:24,autoAlpha:0,duration:.9,ease:'power3.out',stagger:.08,delay:.05});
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

  /* ───── Bereichsleiste: Wechsel an Ort und Stelle ───── */
  if(!main||!window.fetch||!window.DOMParser||!history.pushState) return;
  var cache={};
  function holen(url){
    url=url.split('#')[0];
    if(!cache[url]) cache[url]=fetch(url,{credentials:'same-origin'}).then(function(r){if(!r.ok) throw new Error(r.status); return r.text();})
      .catch(function(err){delete cache[url]; throw err;});
    return cache[url];
  }
  function leistenLink(t){return t&&t.closest?t.closest('.bereichsnav a'):null;}
  /* Vorladen, sobald die Maus oder der Finger auf einen Reiter kommt */
  ['pointerover','touchstart','focusin'].forEach(function(ev){
    document.addEventListener(ev,function(e){var a=leistenLink(e.target); if(a&&a.getAttribute('aria-current')!=='page') holen(a.href).catch(function(){});},{passive:true});
  });
  document.addEventListener('click',function(e){
    var a=leistenLink(e.target);
    if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.origin!==location.origin) return;
    e.preventDefault();
    if(a.getAttribute('aria-current')==='page') return;
    wechsle(a.href,true);
  });
  history.replaceState({bereich:1},'',location.href);
  window.addEventListener('popstate',function(e){ if(e.state&&e.state.bereich) wechsle(location.href,false); });

  function markiereLeiste(leiste,url){
    var pfad=new URL(url,location.href).pathname, aktiv=null;
    leiste.querySelectorAll('a').forEach(function(x){
      var ja=new URL(x.href).pathname===pfad;
      if(ja){x.setAttribute('aria-current','page');aktiv=x;} else x.removeAttribute('aria-current');
    });
    return aktiv;
  }
  function zeigeReiter(leiste){
    var a=leiste.querySelector('a[aria-current="page"]'), box=leiste.querySelector('.innen');
    if(!a||!box||box.scrollWidth<=box.clientWidth) return;
    box.scrollLeft=a.offsetLeft-(box.clientWidth-a.offsetWidth)/2;
  }
  function nachLeiste(leiste){
    var out=[], n=leiste.nextElementSibling;
    while(n){out.push(n);n=n.nextElementSibling;}
    return out;
  }

  var lauf=0;
  function wechsle(url,neuerEintrag){
    var nr=++lauf;
    var leiste=main.querySelector('.bereichsnav');
    if(!leiste){location.href=url;return;}
    var fokusInLeiste=leiste.contains(document.activeElement);
    markiereLeiste(leiste,url);
    var alt=nachLeiste(leiste);
    alt.forEach(function(el){el.classList.add('bn-raus');});
    var warte=new Promise(function(r){setTimeout(r,bewegt?170:0);});
    Promise.all([holen(url),warte]).then(function(werte){
      if(nr!==lauf) return;
      var doc=new DOMParser().parseFromString(werte[0],'text/html');
      var neu=doc.getElementById('inhalt');
      if(!neu||!neu.querySelector('.bereichsnav')){location.href=url;return;}
      /* Kopfbild ist ausserhalb des Blicks: nicht vorrangig laden */
      neu.querySelectorAll('.s-kopf img').forEach(function(i){i.loading='lazy';i.removeAttribute('fetchpriority');});
      if(bewegt) ScrollTrigger.getAll().forEach(function(t){t.kill();});
      var knoten=[].map.call(neu.childNodes,function(k){return document.importNode(k,true);});
      main.replaceChildren.apply(main,knoten);
      document.title=doc.title;
      var md=document.querySelector('meta[name="description"]'), nd=doc.querySelector('meta[name="description"]');
      if(md&&nd) md.setAttribute('content',nd.getAttribute('content'));
      if(neuerEintrag) history.pushState({bereich:1},'',url);
      /* Menü oben: aktuelle Seite nachführen */
      var pfad=new URL(url,location.href).pathname;
      document.querySelectorAll('#kopf a[href], #mobilmenue a[href]').forEach(function(x){
        if(x.closest('.nav-haupt')||x.classList.contains('nav-haupt')) return;
        if(new URL(x.href).pathname===pfad) x.setAttribute('aria-current','page'); else x.removeAttribute('aria-current');
      });
      /* Leiste bleibt oben stehen, der neue Inhalt beginnt direkt darunter */
      var nl=main.querySelector('.bereichsnav'), sk=main.querySelector('.s-kopf');
      var y=sk?sk.getBoundingClientRect().bottom+window.scrollY-kopfH():0;
      if(lenis) lenis.resize();
      springe(Math.max(0,y),false);
      zeigeReiter(nl);
      var rein=nachLeiste(nl);
      rein.forEach(function(el){el.classList.add('bn-rein');});
      belebe(main,false);
      if(bewegt) ScrollTrigger.refresh();
      requestAnimationFrame(function(){requestAnimationFrame(function(){rein.forEach(function(el){el.classList.add('bn-weich');el.classList.remove('bn-rein');}); setTimeout(function(){rein.forEach(function(el){el.classList.remove('bn-weich');});},650);});});
      if(fokusInLeiste){var fa=nl.querySelector('a[aria-current="page"]'); if(fa) fa.focus({preventScroll:true});}
      var ansage=document.getElementById('bn-ansage');
      if(!ansage){ansage=document.createElement('p');ansage.id='bn-ansage';ansage.className='sr-only';ansage.setAttribute('aria-live','polite');document.body.appendChild(ansage);}
      ansage.textContent=doc.title;
    }).catch(function(){location.href=url;});
  }
})();
