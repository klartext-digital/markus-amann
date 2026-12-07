/* Für alle Seiten: Mobilmenü, Aufklapp-Menü, Kontaktformular, Ablauf-Schritte */
(function(){
  var html=document.documentElement;
  var burger=document.getElementById('burger');

  /* Mobilmenü */
  function menue(auf){
    html.classList.toggle('menue-offen',auf);
    burger.setAttribute('aria-expanded',auf?'true':'false');
    burger.setAttribute('aria-label',auf?'Menü schließen':'Menü öffnen');
    if(window.lenisInst){auf?lenisInst.stop():lenisInst.start();}
  }
  if(burger){
    burger.addEventListener('click',function(){menue(!html.classList.contains('menue-offen'));});
    document.querySelectorAll('#mobilmenue a').forEach(function(a){a.addEventListener('click',function(){menue(false);});});
  }
  /* Aufklapp-Menü: Pille gleitet hinter den Punkt unter der Maus, EINE Glasfläche wandert
     zwischen den Tafeln und nimmt deren Grösse an. Öffnen mit kurzer Absicht, Wechsel sofort. */
  var nav=document.querySelector('.hauptnav'), offen=null, aufT=0, zuT=0;
  var punkte=nav?[].slice.call(nav.querySelectorAll('.nav-punkt')):[];
  function pille(p){
    var nr=nav.getBoundingClientRect(), r=p.querySelector('.nav-haupt').getBoundingClientRect();
    var setze=function(){nav.style.setProperty('--px',(r.left-nr.left)+'px');nav.style.setProperty('--pw',r.width+'px');};
    if(nav.classList.contains('zeigt-pille')) setze();
    else{nav.classList.add('pille-springt');setze();void nav.offsetWidth;nav.classList.remove('pille-springt');}
    nav.classList.add('zeigt-pille');
  }
  function schliesse(){
    clearTimeout(aufT);
    if(!offen) return;
    offen.classList.remove('ist-offen');
    offen.querySelector('.nav-haupt').setAttribute('aria-expanded','false');
    offen.querySelector('.nav-tafel').style.setProperty('--rein','0px');
    nav.classList.remove('ist-offen'); offen=null;
  }
  function oeffne(p){
    clearTimeout(zuT); clearTimeout(aufT);
    if(offen===p) return;
    var t=p.querySelector('.nav-tafel'), nr=nav.getBoundingClientRect(), ar=p.querySelector('.nav-haupt').getBoundingClientRect();
    var w=t.offsetWidth, h=t.offsetHeight;
    var x=ar.left+ar.width/2-w/2-nr.left;
    x=Math.max(24-nr.left,Math.min(innerWidth-24-w-nr.left,x));
    var war=offen, richtung=war?(punkte.indexOf(p)>punkte.indexOf(war)?1:-1):0;
    t.style.transition='none'; t.style.setProperty('--tx',x+'px'); t.style.setProperty('--rein',(richtung*28)+'px'); void t.offsetWidth; t.style.transition='';
    if(war){
      war.classList.remove('ist-offen');
      war.querySelector('.nav-haupt').setAttribute('aria-expanded','false');
      war.querySelector('.nav-tafel').style.setProperty('--rein',(-richtung*28)+'px');
      nav.style.setProperty('--fx',x+'px');nav.style.setProperty('--fw',w+'px');nav.style.setProperty('--fh',h+'px');
    }else{
      var f=nav.querySelector('.nav-flaeche'); f.style.transition='none';
      nav.style.setProperty('--fx',x+'px');nav.style.setProperty('--fw',w+'px');nav.style.setProperty('--fh',h+'px');
      void f.offsetWidth; f.style.transition='';
    }
    p.classList.add('ist-offen'); nav.classList.add('ist-offen');
    t.style.removeProperty('--rein');   /* Inline-Wert weg, damit die Tafel auf 0 gleitet */
    p.querySelector('.nav-haupt').setAttribute('aria-expanded','true');
    offen=p;
  }
  if(nav){
    punkte.forEach(function(p){
      var mitTafel=!!p.querySelector('.nav-tafel');
      p.addEventListener('mouseenter',function(){
        pille(p);
        if(!mitTafel){schliesse();return;}
        if(offen) oeffne(p); else aufT=setTimeout(function(){oeffne(p);},110);
      });
      p.querySelector('.nav-haupt').addEventListener('focus',function(){pille(p); mitTafel?oeffne(p):schliesse();});
    });
    nav.addEventListener('mouseenter',function(){clearTimeout(zuT);});
    nav.addEventListener('mouseleave',function(){
      clearTimeout(aufT);
      zuT=setTimeout(function(){schliesse();if(!nav.contains(document.activeElement))nav.classList.remove('zeigt-pille');},160);
    });
    nav.addEventListener('focusout',function(e){if(!nav.contains(e.relatedTarget)){schliesse();nav.classList.remove('zeigt-pille');}});
    document.addEventListener('pointerdown',function(e){if(offen&&!nav.contains(e.target))schliesse();});
    var breite=innerWidth;
    window.addEventListener('resize',function(){if(innerWidth!==breite){breite=innerWidth;schliesse();}});
  }
  document.addEventListener('keydown',function(e){
    if(e.key!=='Escape') return;
    if(html.classList.contains('menue-offen')){menue(false);burger.focus();return;}
    if(offen){var a=offen.querySelector('.nav-haupt');schliesse();a.focus({preventScroll:true});schliesse();}
  });

  /* Kontaktformular: Auswahl persönlich / Organisation, Vorschau-Versand per E-Mail-Programm */
  var form=document.getElementById('formular');
  if(form){
    var fehler=document.getElementById('f-fehler');
    var q=new URLSearchParams(location.search).get('fuer');
    if(q==='organisation'||q==='persoenlich'){var r0=form.querySelector('input[value='+q+']'); if(r0){r0.checked=true;form.dataset.anliegen=q;}}
    form.querySelectorAll('input[name=bereich]').forEach(function(r){
      r.addEventListener('change',function(){form.dataset.anliegen=r.value;});
    });
    form.addEventListener('submit',function(e){
      e.preventDefault();
      if(form.website.value) return;                       /* Honigtopf */
      var name=form.name.value.trim(), weg=form.erreichbar.value.trim();
      if(!name||!weg){fehler.hidden=false;(name?form.erreichbar:form.name).focus();return;}
      fehler.hidden=true;
      var org=form.dataset.anliegen==='organisation';
      var betreff=(org?'Anfrage Supervision & Coaching':'Anfrage Philosophische Praxis')+' · '+name;
      var text='Name: '+name+(org&&form.organisation.value?'\nOrganisation: '+form.organisation.value:'')+'\nErreichbar: '+weg+'\n\n'+form.anliegen.value;
      location.href='mailto:coaching@markusamann.com?subject='+encodeURIComponent(betreff)+'&body='+encodeURIComponent(text);
    });
  }

  /* Ablauf: nur EIN Schritt leuchtet, der der Bildmitte am nächsten ist */
  var schritte=document.querySelectorAll('.schritt:not(.weg .schritt)');
  if(schritte.length&&'IntersectionObserver' in window){
    var sichtbar=new Set();
    var markiere=function(){
      var mitte=innerHeight/2, best=null, bestD=1e9;
      sichtbar.forEach(function(s){var r=s.getBoundingClientRect(), d=Math.abs(r.top+r.height/2-mitte); if(d<bestD){bestD=d;best=s;}});
      schritte.forEach(function(s){s.classList.toggle('ist-dran',s===best);});
    };
    var sio=new IntersectionObserver(function(es){es.forEach(function(e){e.isIntersecting?sichtbar.add(e.target):sichtbar.delete(e.target);});markiere();},{rootMargin:'-30% 0px -30% 0px',threshold:[0,.25,.5,.75,1]});
    schritte.forEach(function(s){sio.observe(s);});
    window.addEventListener('scroll',function(){if(sichtbar.size>1)markiere();},{passive:true});
  }
})();
