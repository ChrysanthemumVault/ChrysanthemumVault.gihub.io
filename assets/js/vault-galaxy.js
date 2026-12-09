/* Chrysanthemum Vault: the galaxy.
   The bloom is the way in. Twelve of its long outer florets carry a theme's name on a fine
   gold leader. Choosing one opens that arm: a chart in galactic coordinates, a slanted disc with
   each work a star on a stalk above or below it, its title and number on an elbow line; the chart can be
   taken hold of and tilted. Choosing a star opens its catalogue entry, where the work is
   charted as a solar system: its first reference the sun, the work the large planet, the
   stages of its making its moons. */
(function(){
'use strict';
const V=window.Vault,el=V.el,svg=V.svg,jump=V.jump,plural=V.plural,T=V.T;
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow=()=>matchMedia('(max-width:900px)').matches;
const f=n=>n.toFixed(1);
const views={home:$('v-home'),arm:$('v-arm'),star:$('v-star')};
const below=$('below'),homeTitle=document.title;   // on the home page, the older sections that follow the galaxy
let current=null;

function show(name){
  for(const k in views)views[k].hidden=(k!==name);
  if(below)below.hidden=(name!=='home');
  if(current!==name){views[name].classList.remove('view');void views[name].offsetWidth;views[name].classList.add('view');}
  current=name;
}
function hash01(str,salt){let h=2166136261^(salt||0);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return ((h>>>0)%100000)/100000;}

/* ───────── A BLOOM WITH NAMES ON ITS PETALS ─────────
   Used for the galaxy, where the names are themes. A name is written over a line and its number under it, and the line
   bends down to the petal. The names sit on an oval drawn round the flower, each as near its
   own floret's tip as it can be while leaving its neighbours room, and travel round with the
   flower as it turns. Resting on a name stops the turning and lights its petal. */
function labelled(stage,opt){
  const overlay=stage.querySelector('svg.leaders'),labels=stage.querySelector('.labels');
  const bloom=ChrysanthemumBloom.mount(stage.querySelector('canvas'),opt.mount);
  const glow=svg('path',{class:'glowpetal'}),open=svg('path',{class:'openpetal'});
  let ents=[],active=null,marked=null,timer=0;
  function pick(n){
    const cand=[],out=[];
    for(let i=bloom.count-40;i<bloom.count;i++){const fl=bloom.floret(i);if(fl.outer&&!fl.stray)cand.push({i:i,a:fl.angle});}
    for(let k=0;k<n;k++){
      const target=k*2*Math.PI/n;let best=null,bd=9;
      cand.forEach(c=>{if(out.indexOf(c.i)>=0)return;let d=Math.abs(c.a-target);d=Math.min(d,2*Math.PI-d);if(d<bd){bd=d;best=c;}});
      out.push(best.i);
    }
    return out;
  }
  /* entries: {name, sub, say, choose(entry), id} */
  function set(entries){
    clearTimeout(timer);active=null;marked=null;stage.classList.remove('dimmed');
    overlay.textContent='';labels.textContent='';overlay.appendChild(open);overlay.appendChild(glow);glow.classList.remove('on');open.classList.remove('on');
    const picks=pick(entries.length);
    ents=entries.map((d,i)=>{
      const btn=el('button',{type:'button',class:'ent','aria-label':d.say||d.name},[el('span',{class:'en'},d.name),d.sub?el('span',{class:'ec'},d.sub):null]);
      const e={d:d,floret:picks[i],btn:btn,idx:i,w:150,h:60,ry:40,p:[0,0],psi:0,
        path:svg('path',{class:'lead'}),ray:svg('path',{class:'tipray'}),dot:svg('circle',{class:'tipdot',r:2.2}),seed:svg('circle',{class:'seedpt',r:2.6}),hit:svg('circle',{class:'hit',r:22})};
      [e.path,e.ray,e.dot,e.seed,e.hit].forEach(x=>overlay.appendChild(x));labels.appendChild(btn);
      btn.addEventListener('pointerenter',()=>setActive(e));btn.addEventListener('pointerleave',release);
      btn.addEventListener('focus',()=>setActive(e));btn.addEventListener('blur',release);
      btn.addEventListener('click',()=>d.choose(e));
      e.hit.addEventListener('pointerenter',ev=>{if(ev.pointerType!=='touch')setActive(e);});
      e.hit.addEventListener('pointerleave',ev=>{if(ev.pointerType!=='touch')release();});
      e.hit.addEventListener('click',()=>{if(narrow()&&opt.tapFirst)setActive(e);else d.choose(e);});
      return e;
    });
    measure();
  }
  let shut=false,shutAt=0,since=0;     // whether the flower was watched opening, when it was first seen closed, and when it was found open
  function measure(){ents.forEach(e=>{if(e.btn.offsetWidth){const n=e.btn.firstChild;e.w=e.btn.offsetWidth;e.h=e.btn.offsetHeight;e.ry=n.offsetTop+n.offsetHeight;}});layout(bloom);}
  function layout(api){
    if(!api.size())return;                               // the flower is not on screen
    /* Read as a console coming to life. As a petal begins to open, a point leaves the heart
       of the flower and travels out to where that petal's name will stand. There it becomes
       the arm: the line the name will stand on, then the slant reaching in to where the
       petal's tip will come to rest, so every arm is in place before the petals have settled,
       with no name on it yet. As the last of those petals comes out the names are written on,
       one after another, and can be chosen. A flower found already open has its arms at once and its names straight after. */
    const ok=api.opened(),now=performance.now();
    if(!ok&&!shutAt)shutAt=now;
    let drawn=0,least=1;
    ents.forEach(e=>{const u=api.unfurled?api.unfurled(e.floret):(ok?1:0);e.g=Math.max(0,Math.min(1,(u-.02)/.3));e.r=Math.max(0,Math.min(1,(u-.32)/.4));e.tipOn=Math.max(0,Math.min(1,(u-.72)/.1));if(e.g>0)drawn++;least=Math.min(least,u);});
    if(least<.9)since=0;
    else if(!since){
      shut=shutAt>0&&now-shutAt>1500;shutAt=0;since=now;          // watched opening only if it stood closed a while, not for a first frame
      ents.slice().sort((x,y)=>x.psi-y.psi).forEach((e,k)=>{e.btn.style.transitionDelay=(shut?k*55:0)+'ms';});
      setTimeout(()=>layout(bloom),320);setTimeout(()=>ents.forEach(e=>{e.btn.style.transitionDelay='';}),2200);
    }
    const names=since>0&&now-since>=(shut?150:300);
    stage.classList.toggle('unsettled',!drawn);
    stage.classList.toggle('nameless',!names);
    if(!drawn||!ents.length)return;
    const c=api.centre(),S=api.size(),n=ents.length,TAU=2*Math.PI;
    let i,it,e,mw=0,mh=0;
    for(i=0;i<n;i++){mw=Math.max(mw,ents[i].w);mh=Math.max(mh,ents[i].h);}
    /* the oval leaves room outside it for the widest and the tallest name, so none can leave the stage */
    const rx=Math.max(110,Math.min(.42*S+80,stage.clientWidth/2-Math.max(opt.sideRoom||168,mw+10))),ry=Math.max(84,Math.min(.31*S+56,stage.clientHeight/2-Math.max(opt.endRoom||74,mh+8)));
    for(i=0;i<n;i++){e=ents[i];e.p=api.tip(e.floret);e.psi=Math.atan2((e.p[1]-c[1])/ry,(e.p[0]-c[0])/rx);}
    const ord=ents.slice().sort((a,b)=>a.psi-b.psi);
    for(it=0;n>1&&it<14;it++){
      for(i=0;i<n;i++){
        const a=ord[i],b=ord[(i+1)%n],gap=b.psi-a.psi+(i===n-1?TAU:0),mid=a.psi+gap/2;
        const sn=Math.abs(Math.sin(mid)),cn=Math.abs(Math.cos(mid));
        const arc=1.08*Math.min(((a.w+b.w)/2+18)/Math.max(sn,.05),((a.h+b.h)/2+10)/Math.max(cn,.05));
        const need=arc/Math.hypot(rx*Math.sin(mid),ry*Math.cos(mid));
        if(gap<need){const d=(need-gap)/2;a.psi-=d;b.psi+=d;}
      }
    }
    /* that pass works from sizes alone. This one looks at where each name will really sit, and
       parts any two neighbours that still touch by as much as they overlap, so the names never
       cross however the flower has turned. */
    /* a name runs outward from its place on the oval, so the line that bends down to the petal
       passes beside the words and never through them; over and under the flower it slides across */
    const seat=e=>{const dx=Math.cos(e.psi),dy=Math.sin(e.psi);
      return [c[0]+rx*dx+Math.tanh(dx*9)*(e.w/2+6)-e.w/2,c[1]+ry*dy+Math.sign(dy)*Math.pow(Math.abs(dy),.6)*(e.h/2+4)-e.h/2];};
    for(it=0;n>1&&it<40;it++){
      let moved=false;
      for(i=0;i<n;i++){
        const a=ord[i],b=ord[(i+1)%n],gap=b.psi-a.psi+(i===n-1?TAU:0);
        if(gap>Math.PI)continue;                         // they face each other across the flower
        const A=seat(a),B=seat(b);
        const px=Math.min(A[0]+a.w,B[0]+b.w)-Math.max(A[0],B[0])+12,py=Math.min(A[1]+a.h,B[1]+b.h)-Math.max(A[1],B[1])+8;
        if(px>0&&py>0){
          const mid=a.psi+gap/2,d=.55*Math.min(px,py)/Math.hypot(rx*Math.sin(mid),ry*Math.cos(mid));
          a.psi-=d;b.psi+=d;moved=true;
        }
      }
      if(!moved)break;
    }
    for(i=0;i<n;i++){
      e=ents[i];const p=e.p,dx=Math.cos(e.psi),dy=Math.sin(e.psi),ax=c[0]+rx*dx,ay=c[1]+ry*dy,at=seat(e);
      e.btn.style.transform='translate('+f(at[0])+'px,'+f(at[1])+'px)';
      const line=at[1]+e.ry,x1=at[0]-5,x2=at[0]+e.w+5,jx=(x1+x2)/2-Math.tanh(dx*9)*(x2-x1)/2;
      const nearX=Math.abs(jx-x1)<Math.abs(jx-x2)?x1:x2,farX=nearX===x1?x2:x1;
      e.path.setAttribute('d','M'+f(farX)+','+f(line)+' H'+f(nearX)+' M'+f(jx)+','+f(line)+' L'+f(p[0])+','+f(p[1]));
      /* the arm is drawn as far as its petal has earned: the line first, then the slant in to the tip; the tip lights as they meet */
      if(!e.pl){e.path.setAttribute('pathLength','1');e.path.style.strokeDasharray='1';e.pl=1;}
      e.path.style.strokeDashoffset=f(1-e.r);e.ray.style.opacity=e.dot.style.opacity=e.tipOn<1?f(e.tipOn):'';
      /* the point on its way out from the heart; it rests at the elbow while the arm is drawn, then goes out */
      const k=e.g*e.g*(3-2*e.g);
      e.seed.setAttribute('cx',f(c[0]+(jx-c[0])*k));e.seed.setAttribute('cy',f(c[1]+(line-c[1])*k));
      e.seed.style.opacity=e.g<=0?'0':f(1-e.tipOn);
      e.dot.setAttribute('cx',f(p[0]));e.dot.setAttribute('cy',f(p[1]));
      e.ray.setAttribute('d','M'+f(p[0]-7)+','+f(p[1])+' H'+f(p[0]+7)+' M'+f(p[0])+','+f(p[1]-7)+' V'+f(p[1]+7));
      e.hit.setAttribute('cx',f(p[0]));e.hit.setAttribute('cy',f(p[1]));
    }
    const outline=e=>'M'+api.shape(e.floret).map(q=>f(q[0])+','+f(q[1])).join(' L')+' Z';
    if(marked)open.setAttribute('d',outline(marked));
    if(active)glow.setAttribute('d',outline(active));
  }
  /* the petal whose part is open below stays softly lit */
  function mark(id){
    marked=null;
    ents.forEach(e=>{const on=e.d.id===id;e.btn.classList.toggle('sel',on);e.ray.classList.toggle('sel',on);e.path.classList.toggle('sel',on);if(on)marked=e;});
    open.classList.toggle('on',!!marked);layout(bloom);
  }
  function clearActive(){
    clearTimeout(timer);
    if(!active)return;
    active.btn.classList.remove('on');active.path.classList.remove('on');active.ray.classList.remove('on');
    glow.classList.remove('on');stage.classList.remove('dimmed');active=null;bloom.hold(false);
    if(opt.onActive)opt.onActive(null);
  }
  function setActive(e){
    clearTimeout(timer);
    if(active===e)return;
    clearActive();active=e;
    e.btn.classList.add('on');e.path.classList.add('on');e.ray.classList.add('on');glow.classList.add('on');stage.classList.add('dimmed');
    bloom.hold(true);layout(bloom);
    if(opt.onActive)opt.onActive(e);
  }
  function release(){clearTimeout(timer);if(narrow()&&opt.tapFirst)return;timer=setTimeout(clearActive,240);}
  bloom.onFrame(layout);
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(measure);
  addEventListener('resize',measure);
  return {bloom:bloom,set:set,measure:measure,clearActive:clearActive,active:()=>active,ents:()=>ents,mark:mark};
}

/* ───────── THE GALAXY ───────── */
const stage=$('stage');
let home=null;
function buildHome(){
  const ul=$('armlist');
  V.themes.forEach(t=>{
    ul.appendChild(el('li',{},el('a',{href:'#/arm/'+t.key},[el('span',{class:'n'},t.num?V.code(t.num):'·'),el('span',{class:'t'},t.name),el('span',{class:'c'},plural(V.inArm(t.key).length,'work'))])));
  });
  if(!window.ChrysanthemumBloom){stage.hidden=true;$('caption').hidden=true;return;}
  /* Where the page asks for it (the home page), the opening plays in full the first time the
     galaxy is seen in a visit; after that, and on a page that opens on an arm or a work, the
     flower is found already open. Replay shows it again. */
  let seen=true;
  if(stage.dataset.opening==='play'&&!/^#\/(arm|star)\//.test(location.hash)){
    try{seen=!!sessionStorage.getItem('vault-opened');sessionStorage.setItem('vault-opened','1');}catch(e){seen=false;}
  }
  home=labelled(stage,{mount:seen?{startAt:29,replay:$('replay')}:{replay:$('replay')},tapFirst:true,onActive:e=>{
    $('cap-name').textContent=e?e.d.name:'Choose an arm';
    $('cap-count').textContent=e?e.d.count:'Touch a star on the flower, or use the list below.';
    $('cap-enter').hidden=!e;
  }});
  window.vaultBloom=home.bloom;
  home.set(V.themes.map(t=>{const n=V.inArm(t.key).length;
    return {id:t.key,name:t.name+'\u00a0['+n+']',sub:t.num?V.code(t.num):'',count:t.num?V.code(t.num):'An arm of its own',say:t.name+', '+plural(n,'work')+'. Travel down this arm.',choose:enter};}));
  $('cap-enter').addEventListener('click',()=>{if(home.active())enter(home.active());});
}
/* a deliberate choice zooms into that petal, then the arm opens */
function enter(e){
  if(reduce){location.hash='#/arm/'+e.d.id;return;}
  const p=home.bloom.tip(e.floret);
  stage.style.transformOrigin=f(p[0])+'px '+f(p[1])+'px';
  stage.classList.add('zoom');
  setTimeout(()=>{location.hash='#/arm/'+e.d.id;},540);
}
function showHome(){
  show('home');document.title=homeTitle;
  if(home)home.clearActive();
  requestAnimationFrame(()=>requestAnimationFrame(()=>stage.classList.remove('zoom')));
}

/* ───────── ONE ARM: A CHART IN GALACTIC COORDINATES ─────────
   An arm is drawn the way the stars near the Sun are charted: a disc seen at a slant, ruled
   with rings and spokes, and each work a star on a stalk that rises from its place on the
   disc. Finished works stand above the plane on solid stalks; works in progress hang below it
   on dotted ones. The places on the disc follow the flower's own golden-angle spiral, with the
   arm's first work nearest the centre. Every star's name rides an elbow line: the title over
   the line and the catalogue number under it. */
const GOLDEN=Math.PI*(3-Math.sqrt(5));
function rng(seed){let s=0;for(let i=0;i<seed.length;i++)s=(s*31+seed.charCodeAt(i))>>>0;s=s||7;
  return function(){s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
let arm=null;     // the arm now shown: its key, works, filters, stars and where the page was scrolled
function showArm(key){
  if(!T[key]||!V.inArm(key).length){location.hash='';return;}
  show('arm');
  const t=T[key];document.title=t.name.replace(' ',' ')+' · Chrysanthemum Vault';
  if(arm&&arm.key===key&&arm.width===$('armfield').clientWidth){applyFilters();return;}   // coming back: nothing is rebuilt
  const ws=V.inArm(key),keep=(arm&&arm.key===key)?arm.state:null;
  arm={key:key,ws:ws,state:keep||{sub:'',cls:'',gen:'',stage:''},stars:[],lit:null,order:[],scrollY:0,width:0,left:null,small:false};
  $('arm-num').textContent=t.num?V.code(t.num):'An arm of its own';
  $('arm-name').textContent=t.name;
  $('arm-lede').textContent=t.about;
  if(!keep){
    const filters=$('arm-filters');filters.textContent='';
    const uniq=fn=>Array.from(new Set([].concat.apply([],ws.map(fn)).filter(Boolean)));
    const rows=[['sub','Within',uniq(w=>w.subs.filter(s=>s.indexOf(key+'.')===0)).map(s=>[s,V.SUB[s]||s])],
      ['cls','Kind',uniq(w=>[w.cls]).map(c=>[c,V.CLS[c]||c])],['gen','Image',uniq(w=>[w.gen]).map(g=>[g,V.GEN[g]||g])],
      ['stage','Stage',['fin','wip','arc'].filter(s=>ws.some(w=>w.stage===s)).map(s=>[s,V.STAGE[s]])]];
    rows.forEach(row=>{
      if(row[2].length<2)return;
      const r=el('div',{class:'frow',role:'group','aria-label':row[1]},el('span',{class:'fl'},row[1]));
      [['','All']].concat(row[2]).forEach(o=>{
        const b=el('button',{type:'button',class:'chip','aria-pressed':String(o[0]==='')},o[1]);
        b.addEventListener('click',()=>{arm.state[row[0]]=o[0];r.querySelectorAll('.chip').forEach(c=>c.setAttribute('aria-pressed','false'));b.setAttribute('aria-pressed','true');applyFilters();});
        r.appendChild(b);
      });
      filters.appendChild(r);
    });
    $('arm-fwrap').hidden=!filters.children.length;$('arm-fwrap').open=false;
  }
  buildField();
  applyFilters();
}
/* The chart. A wide screen carries every name on the chart, each beside its star. A phone has
   no room for that: there the chart shows the stars alone, the chosen star's name is written
   under the chart, and every work is listed below. */
function buildField(){
  const host=$('armfield'),ws=arm.ws,n=ws.length,W=host.clientWidth,small=W<640,key=arm.key;
  arm.width=W;arm.stars=[];arm.lit=null;arm.small=small;
  host.textContent='';host.classList.remove('leaving','still');
  $('arm-cap').hidden=!small;
  const list=$('arm-list');list.textContent='';list.hidden=!small;
  /* the names are measured first, so the chart can be laid out round them */
  const labW=Math.round(Math.max(150,Math.min(204,W*.19)));
  const labs=small?[]:ws.map(w=>{
    const a=el('a',{class:'slab '+w.stage,href:'#/star/'+w.key+'?arm='+key,title:w.title,style:'max-width:'+labW+'px;visibility:hidden',
      'aria-label':w.title+', '+w.id+', '+V.dateShort(w)+', '+V.STAGE[w.stage].toLowerCase()+'. Open this work.'},
      [el('span',{class:'stt'},w.title),el('span',{class:'sid'},w.id)]);
    host.appendChild(a);
    /* a title takes two lines at most on the chart; a longer one is cut at a word and is whole on its own page */
    const t=a.firstChild,words=w.title.split(' ');
    while(t.offsetHeight>54&&words.length>1){words.pop();t.textContent=words.join(' ').replace(/[\s—–:,(]+$/,'')+'…';}
    return a;
  });
  /* each name's width, the height of its title over the line, and of its number under it */
  const size=labs.map(a=>[a.offsetWidth+2,a.firstChild.offsetHeight,a.offsetHeight-a.firstChild.offsetHeight]);
  /* the room each side of the plane begins with: enough for its names to lie a little under half full */
  const up=ws.filter(w=>w.stage!=='wip').length,down=n-up;
  const room=side=>{let a=0;ws.forEach((w,i)=>{if((w.stage!=='wip')===side)a+=(size[i][0]+12)*(size[i][1]+size[i][2]+12);});return a?Math.max(150,a/(W*.47)):34;};
  let zone=small?[up?150:30,down?128:30]:[room(true),room(false)],lay=null;
  /* more room is given only to the side of the plane where names still collide */
  for(let grow=0;grow<12;grow++){
    lay=layoutChart(W,ws,size,small,key,zone);
    if(!lay.clash)break;
    zone=[lay.over?zone[0]*1.1:zone[0],lay.under?zone[1]*1.1:zone[1]];
  }
  const H=lay.H,cx=lay.cx,cy=lay.cy,Rx=lay.Rx,Ry=lay.Ry;
  host.style.height=H+'px';
  /* The chart is a solid thing: the disc, each star's foot on it and its head above or below.
     It is drawn from wherever it is looked at, so it can be taken hold of and tilted about its
     centre. At rest it is seen exactly as it was laid out above. M turns the chart's own
     directions (across the disc, up from it, toward its front) into across the screen, down
     it, and toward the viewer. */
  const se=Ry/Rx,ce=Math.sqrt(1-se*se),rest=[1,0,0,0,-ce,se,0,se,ce];
  let M=rest.slice(),raf=0,going=0;
  const pr=(X,Y,Z)=>[cx+M[0]*X+M[1]*Y+M[2]*Z,cy+M[3]*X+M[4]*Y+M[5]*Z];
  const round=(X,Z,R,n)=>{let d='';for(let t=0;t<n;t++){const a=t*6.2832/n,p=pr(X+R*Math.cos(a),0,Z+R*Math.sin(a));d+=(t?'L':'M')+f(p[0])+','+f(p[1]);}return d+'Z';};
  /* a little dust in the plane, thickest at the heart; laid flat, the disc is taller than the chart at rest */
  const ext=Math.ceil(Math.max(0,Rx+24-cy,cy+Rx+24-H)),k=Math.min(window.devicePixelRatio||1,1.5);
  const cv=el('canvas',{class:'planedust',width:Math.round(W*k),height:Math.round((H+2*ext)*k),style:'top:'+(-ext)+'px;height:'+(H+2*ext)+'px','aria-hidden':'true'});
  host.insertBefore(cv,host.firstChild);
  const c=cv.getContext('2d'),r=rng(key),dust=[];c.scale(k,k);
  for(let i=0,dots=Math.round(Rx*Ry/26);i<dots;i++){
    const rr=Math.pow(r(),.72),a=r()*6.283;
    dust.push([Rx*rr*Math.cos(a),Rx*rr*Math.sin(a),.4+r()*.5,(r()<.3?'rgba(255,240,200,':'rgba(214,166,70,')+f(.1+.34*r()*(1-.55*rr))+')']);
  }
  const s=svg('svg',{viewBox:'0 0 '+W+' '+H,'aria-hidden':'true'});
  s.appendChild(svg('defs',{},svg('radialGradient',{id:'pt-halo'},[svg('stop',{offset:0,'stop-color':'#fff3cf','stop-opacity':.55}),svg('stop',{offset:.35,'stop-color':'#e8c97a','stop-opacity':.16}),svg('stop',{offset:1,'stop-color':'#e8c97a','stop-opacity':0})])));
  /* the plane: three rings and eight spokes, as on a chart of the nearest stars */
  const grid=svg('g',{class:'grid'}),plane=svg('path',{class:'plane'}),rings=[1,2,3].map(q=>svg('path',{class:'ring'+(q===3?' rim':'')})),spokes=[0,1,2,3].map(()=>svg('path',{class:'spoke'}));
  [plane].concat(rings,spokes).forEach(x=>grid.appendChild(x));
  grid.appendChild(svg('circle',{class:'heart',cx:f(cx),cy:f(cy),r:2.6}));
  s.appendChild(grid);
  if(labs.length)host.insertBefore(s,labs[0]);else host.appendChild(s);
  const gStalk=svg('g'),gStar=svg('g'),gHit=svg('g');
  [gStalk,gStar,gHit].forEach(g=>s.appendChild(g));
  ws.forEach((w,i)=>{
    const t=lay.st[i],d=Math.min(i,26),L=t.lab,a=small?null:labs[i];
    const stalk=svg('path',{class:'stalk'+(t.up?'':' below'),style:'--i:'+d}),foot=svg('path',{class:'foot',style:'--i:'+d});
    const rad=w.stage==='arc'?2.1:2.9,ray=w.stage==='arc'?7:11;
    const g=svg('g',{class:'pt '+w.stage,style:'--i:'+d+';--tw:'+f(hash01(w.key,3)*4)+'s'},[
      svg('circle',{class:'halo',r:w.stage==='arc'?11:17,fill:'url(#pt-halo)'}),
      svg('path',{class:'ray',d:'M'+(-ray)+',0 H'+ray+' M0,'+(-ray)+' V'+ray}),
      svg('circle',{class:'core',r:rad})]);
    const gt=svg('g',{},g),hit=svg('circle',{class:'pthit',r:small?17:19});
    let lead=null,o=null;
    if(a){
      /* the elbow: a short slant from the star to the line that is ruled under the title.
         o keeps where the name, and the end of the slant, sit from the star's head */
      const lw=size[i][0],near=L.dir>0?L.x:L.x+lw;
      o=[L.x-t.fx,L.ry-size[i][1]-t.hy,near-t.fx,L.ry-t.hy,L.dir*5,t.up?-3.5:3.5,lw,size[i][1]+size[i][2]];
      lead=svg('path',{class:'lead2',style:'--i:'+d});
      lead.style.setProperty('--len',f(Math.hypot(o[2],o[3])+2));
      gStalk.appendChild(lead);
      a.style.width=f(lw)+'px';a.style.visibility='';a.style.setProperty('--i',d);a.setAttribute('draggable','false');
      if(L.dir<0)a.classList.add('left');
    }
    gStalk.appendChild(stalk);gStalk.appendChild(foot);gStar.appendChild(gt);gHit.appendChild(hit);
    /* m is the star in the chart's own space: across the disc, up from it, toward its front */
    const star={w:w,i:i,a:a,g:g,gt:gt,stalk:stalk,foot:foot,lead:lead,hit:hit,li:null,x:t.fx,y:t.hy,ok:true,o:o,m:[t.fx-cx,(t.fy-t.hy)/ce,(t.fy-cy)/se]};
    /* the pointer only brightens a star; the chosen star is the one walked to or touched */
    const parts=[g,stalk,lead,a].filter(Boolean),hov=yes=>parts.forEach(p=>p.classList.toggle('hov',yes));
    hit.addEventListener('pointerenter',ev=>{if(ev.pointerType!=='touch')hov(true);});hit.addEventListener('pointerleave',()=>hov(false));
    hit.addEventListener('click',()=>{if(small)light(i);else travel(star);});
    if(a){
      a.addEventListener('pointerenter',()=>hov(true));a.addEventListener('pointerleave',()=>hov(false));
      a.addEventListener('focus',()=>light(i));
      a.addEventListener('click',ev=>{if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.button)return;ev.preventDefault();travel(star);});
      a.addEventListener('keydown',ev=>{
        if(ev.key==='ArrowRight'||ev.key==='ArrowDown'){ev.preventDefault();step(1);}
        else if(ev.key==='ArrowLeft'||ev.key==='ArrowUp'){ev.preventDefault();step(-1);}
      });
    }else{
      const row=el('a',{href:'#/star/'+w.key+'?arm='+key},[el('i',{class:w.stage}),el('span',{class:'stt'},w.title),el('span',{class:'sid'},w.id)]);
      row.addEventListener('click',()=>{arm.scrollY=window.scrollY;arm.left=w;});
      star.li=el('li',{},row);list.appendChild(star.li);
    }
    arm.stars.push(star);
  });
  /* everything is drawn from the chart as it is now turned */
  function render(){
    plane.setAttribute('d',round(0,0,Rx,72));
    rings.forEach((x,q)=>x.setAttribute('d',round(0,0,Rx*(q+1)/3,72)));
    spokes.forEach((x,q)=>{const a=q*Math.PI/4,p=pr(Rx*Math.cos(a),0,Rx*Math.sin(a));x.setAttribute('d','M'+f(2*cx-p[0])+','+f(2*cy-p[1])+' L'+f(p[0])+','+f(p[1]));});
    c.clearRect(0,0,W,H+2*ext);
    for(let i=0;i<dust.length;i++){const d=dust[i],p=pr(d[0],0,d[1]);c.fillStyle=d[3];c.fillRect(p[0]-d[2],p[1]+ext-d[2],2*d[2],2*d[2]);}
    arm.stars.forEach(st=>{
      const m=st.m,h=pr(m[0],m[1],m[2]),ft=pr(m[0],0,m[2]),dx=ft[0]-h[0],dy=ft[1]-h[1],len=Math.hypot(dx,dy)||1,cut=Math.min(4,len),o=st.o;
      st.x=h[0];st.y=h[1];
      st.stalk.setAttribute('d','M'+f(ft[0])+','+f(ft[1])+' L'+f(h[0]+dx/len*cut)+','+f(h[1]+dy/len*cut));
      st.foot.setAttribute('d',round(m[0],m[2],3.6,10));
      st.gt.setAttribute('transform','translate('+f(h[0])+','+f(h[1])+')');
      st.hit.setAttribute('cx',f(h[0]));st.hit.setAttribute('cy',f(h[1]));
      if(o){
        st.lead.setAttribute('d','M'+f(h[0]+o[4])+','+f(h[1]+o[5])+' L'+f(h[0]+o[2])+','+f(h[1]+o[3]));
        st.a.style.transform='translate('+f(h[0]+o[0])+'px,'+f(h[1]+o[1])+'px)';
      }
    });
    /* In a tilted view two names may fall on the same place. The chosen star keeps its name,
       then the arm's order decides; a name that would lie on one already written steps back
       until there is room, and shows whenever its star is pointed at. */
    const kept=[],shy=host.classList.contains('turned');
    (arm.lit==null?arm.stars:[arm.stars[arm.lit]].concat(arm.stars.filter(x=>x.i!==arm.lit))).forEach(st=>{
      const o=st.o;if(!o)return;
      const R=[st.x+o[0]-5,st.y+o[1]-4,st.x+o[0]+o[6]+5,st.y+o[1]+o[7]+4];
      const hide=shy&&st.ok&&kept.some(q=>R[0]<q[2]&&q[0]<R[2]&&R[1]<q[3]&&q[1]<R[3]);
      st.a.classList.toggle('shy',hide);st.lead.classList.toggle('shy',hide);
      if(!hide&&st.ok)kept.push(R);
    });
  }
  const turned=yes=>{host.classList.toggle('turned',yes);$('arm-reset').hidden=!yes;};
  /* a pull across the chart turns it about the upright of the screen; a pull up or down tips it forward or back */
  arm.turn=(dx,dy)=>{
    const a=dx*.008,b=dy*.008,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b);
    going++;
    for(let j=0;j<3;j++){
      const x=M[j],y=M[3+j],z=M[6+j],z2=ca*z-sa*x;
      M[j]=ca*x+sa*z;M[3+j]=cb*y+sb*z2;M[6+j]=cb*z2-sb*y;
    }
    turned(true);
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;render();});
  };
  /* back to the view the chart was laid out for, where no name lies on another */
  arm.reset=()=>{
    const from=M.slice(),t0=performance.now(),mine=++going;
    (function go(now){
      if(mine!==going)return;                              // the chart was taken hold of again
      const u=reduce?1:Math.min(1,(now-t0)/520),e=u*u*(3-2*u);
      for(let j=0;j<9;j++)M[j]=from[j]+(rest[j]-from[j])*e;
      /* keep the three directions square to one another on the way */
      let n0=Math.hypot(M[0],M[1],M[2])||1;for(let j=0;j<3;j++)M[j]/=n0;
      const dot=M[3]*M[0]+M[4]*M[1]+M[5]*M[2];for(let j=0;j<3;j++)M[3+j]-=dot*M[j];
      n0=Math.hypot(M[3],M[4],M[5])||1;for(let j=0;j<3;j++)M[3+j]/=n0;
      M[6]=M[4]*M[2]-M[5]*M[1];M[7]=M[5]*M[0]-M[3]*M[2];M[8]=M[3]*M[1]-M[4]*M[0];
      if(u>=1){M=rest.slice();turned(false);}
      render();
      if(u<1)requestAnimationFrame(go);
    })(t0);
  };
  turned(false);
  render();
  /* once the stars have arrived they stay: coming back to the arm does not replay their entrance */
  setTimeout(()=>{if(arm&&arm.key===key)host.classList.add('still');},Math.min(n,26)*16+1100);
  /* the first chart of a visit rocks once on its centre and settles, to show that it can be taken hold of */
  if(!reduce&&!rocked){
    rocked=true;
    setTimeout(()=>{
      if(!arm||arm.key!==key||current!=='arm'||arm.touched)return;
      const t0=performance.now();let was=0;
      (function go(now){
        if(!arm||arm.key!==key||arm.touched)return;
        const u=Math.min(1,(now-t0)/1100),v=Math.sin(u*Math.PI)*52;
        arm.turn(v-was,(v-was)*.4);was=v;
        if(u<1)requestAnimationFrame(go);else arm.reset();
      })(t0);
    },Math.min(n,26)*16+1250);
  }
}
let rocked=false;
/* Taking hold of the chart. With a mouse, press and pull. Under a finger a stroke up or down
   still scrolls the page; a stroke across the chart takes hold of it at once, and so does
   resting the finger on it for a moment, after which it can be tipped forward and back too. */
(function(){
  const host=$('armfield');let drag=null,timer=0,let_go=0;
  host.addEventListener('pointerdown',ev=>{
    if(ev.button||!arm||!arm.turn)return;
    arm.touched=true;
    const touch=ev.pointerType==='touch';
    drag={id:ev.pointerId,x:ev.clientX,y:ev.clientY,on:false,held:!touch};
    clearTimeout(timer);
    if(touch)timer=setTimeout(()=>{if(drag){drag.held=true;host.classList.add('held');}},300);
  });
  host.addEventListener('pointermove',ev=>{
    if(!drag||ev.pointerId!==drag.id)return;
    const dx=ev.clientX-drag.x,dy=ev.clientY-drag.y;
    if(!drag.on){
      if(!drag.held){
        if(Math.hypot(dx,dy)<=9)return;
        clearTimeout(timer);
        if(Math.abs(dx)<1.3*Math.abs(dy)){drag=null;return;}                              // a stroke up or down: the page scrolls
        drag.held=true;                                                                  // a stroke across: the chart turns
      }
      if(Math.hypot(dx,dy)<4)return;
      drag.on=true;host.classList.add('tilting');
      try{host.setPointerCapture(ev.pointerId);}catch(e){}
    }
    drag.x=ev.clientX;drag.y=ev.clientY;arm.turn(dx,dy);
  });
  const end=()=>{clearTimeout(timer);if(drag&&drag.on)let_go=Date.now();drag=null;host.classList.remove('tilting','held');};
  host.addEventListener('pointerup',end);host.addEventListener('pointercancel',end);
  host.addEventListener('touchmove',ev=>{if(drag&&drag.held&&ev.cancelable)ev.preventDefault();},{passive:false});
  host.addEventListener('contextmenu',ev=>{if(drag&&drag.held)ev.preventDefault();});
  /* letting go after a tilt is not a choice of the star under the pointer */
  host.addEventListener('click',ev=>{if(Date.now()-let_go<350){ev.preventDefault();ev.stopPropagation();}},true);
  $('arm-reset').addEventListener('click',()=>{if(arm&&arm.reset)arm.reset();});
})();
/* Where everything goes. The feet are fixed by the spiral. Each head is then tried at every
   height its side of the plane allows, with its name to the left and to the right, and takes
   the place where the name lies over no other name, no star and not the disc, and over as few
   stalks as it can: a stalk may pass behind a name, as lines do behind the lettering of a map.
   zone is the room above and below the disc; if names still collide the caller gives more. */
function layoutChart(W,ws,size,small,key,zone){
  const n=ws.length,cx=W/2,Rx=small?W/2-12:Math.min(W*.36,440),Ry=Rx*(small?.3:.27),pad=small?16:12;
  const cy=pad+zone[0]+Ry,H=Math.round(cy+Ry+zone[1]+pad),th0=hash01(key,5)*6.283;
  const st=ws.map((w,i)=>{
    const rr=.95*Math.sqrt((i+.55)/(n+.1)),a=th0+i*GOLDEN;
    return {i:i,up:w.stage!=='wip',fx:cx+Rx*rr*Math.cos(a),fy:cy+Ry*rr*Math.sin(a),hy:0,lab:null,sc:0,want:hash01(w.key,9),turn:0};
  });
  /* two stalks on the same side of the plane never stand in one line: their feet are eased apart */
  [true,false].forEach(side=>{
    const row=st.filter(s=>s.up===side).sort((a,b)=>a.fx-b.fx),gap=small?9:21;
    for(let it=0;it<60;it++){
      let moved=false;
      for(let k=1;k<row.length;k++){const d=row[k].fx-row[k-1].fx;if(d<gap){const m=(gap-d)/2+.01;row[k-1].fx-=m;row[k].fx+=m;moved=true;}}
      if(!moved)break;
    }
    row.forEach(s=>{const half=Rx*.97*Math.sqrt(Math.max(0,1-Math.pow((s.fy-cy)/Ry,2)));s.fx=Math.max(cx-half,Math.min(cx+half,s.fx));});
  });
  if(small){
    st.forEach(s=>{s.hy=s.up?pad+8+(s.fy-34-pad-8)*Math.pow(s.want,.8):s.fy+34+(H-pad-8-s.fy-34)*(1-Math.pow(s.want,.8));});
    return {H:H,cx:cx,cy:cy,Rx:Rx,Ry:Ry,st:st,clash:0,over:0,under:0};
  }
  const hits=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
  const onDisc=R=>{const px=Math.max(R[0],Math.min(R[2],cx)),py=Math.max(R[1],Math.min(R[3],cy));return Math.pow((px-cx)/(Rx+12),2)+Math.pow((py-cy)/(Ry+10),2)<1;};
  const head=(s,hy)=>[s.fx-13,hy-13,s.fx+13,hy+13],stalk=(s,hy)=>[s.fx-4,Math.min(s.fy,hy),s.fx+4,Math.max(s.fy,hy)];
  /* the elbow may be short or long: [how far out the line begins, how far it is lifted toward the plane's far side] */
  const bends=[[15,10],[26,34],[22,-16]];
  function place(s,hy,dir,b){
    const z=size[s.i],ry=hy+(s.up?-b[1]:b[1]),x=dir>0?s.fx+b[0]:s.fx-b[0]-z[0];
    return {hy:hy,dir:dir,ry:ry,x:x,rect:[x-6,ry-z[1]-5,x+z[0]+6,ry+z[2]+5]};
  }
  function score(s,c){
    /* what may never happen counts in thousands; a stalk behind a name counts a little */
    const R=c.rect,hd=head(s,c.hy),sk=stalk(s,c.hy);let sc=0;
    if(R[0]<4||R[2]>W-4||R[1]<4||R[3]>H-4)sc+=1000;
    if(onDisc(R))sc+=1000;
    for(let k=0;k<n;k++){
      const o=st[k];if(o===s||!o.lab)continue;
      const oh=head(o,o.lab.hy),os=stalk(o,o.lab.hy);
      if(hits(R,o.lab.rect))sc+=1000;
      if(hits(R,oh)||hits(hd,o.lab.rect))sc+=1000;
      if(hits(hd,oh))sc+=1000;
      if(hits(sk,oh)||hits(hd,os))sc+=1000;
      if(hits(R,os))sc+=12;
      if(hits(sk,o.lab.rect))sc+=12;
    }
    return sc;
  }
  /* One side of the plane at a time. The first try goes from the rim inward, so the outer
     stars take the low places and the inner ones rise over them; if names still collide the
     stars are taken in other orders, and the cleanest arrangement is kept. */
  function settle(side,seed){
    const mine=st.filter(s=>s.up===side);
    mine.forEach(s=>{const k=ws[s.i].key;s.lab=null;s.sc=0;s.want=hash01(k,9+seed);s.turn=hash01(k,40+seed);});
    const order=mine.slice().sort(seed?(a,b)=>a.turn-b.turn:(a,b)=>Math.abs(b.fx-cx)-Math.abs(a.fx-cx));
    for(let pass=0;pass<5;pass++){
      order.forEach(s=>{
        if(pass&&s.sc<1000)return;
        const z=size[s.i],lo=s.up?pad+z[1]+16:s.fy+36,hi=s.up?s.fy-36:H-pad-z[2]-16,span=Math.max(0,hi-lo),steps=Math.max(1,Math.round(span/11));
        const want=s.up?hi-span*(.1+.6*s.want):lo+span*(.1+.6*s.want);
        let best=null,bs=1e9;s.lab=null;
        for(let q=0;q<=steps;q++){
          const hy=lo+span*q/steps;
          for(let dir=1;dir>=-1;dir-=2)for(let b=0;b<3;b++){
            const c=place(s,hy,dir,bends[b]),sc=score(s,c)+Math.abs(hy-want)*.03+(dir*(s.fx-cx)<0?1.5:0)+b*2;
            if(sc<bs){bs=sc;best=c;}
          }
        }
        s.lab=best;s.sc=bs;
      });
    }
    let clash=0;mine.forEach(s=>{if(score(s,s.lab)>=1000)clash++;});
    return clash;
  }
  const clash=[true,false].map(side=>{
    const mine=st.filter(s=>s.up===side);let keep=null,least=1e9;
    for(let seed=0;seed<6&&least;seed++){const c=settle(side,seed);if(c<least){least=c;keep=mine.map(s=>s.lab);}}
    mine.forEach((s,k)=>{s.lab=keep[k];s.hy=keep[k].hy;});
    return mine.length?least:0;
  });
  return {H:H,cx:cx,cy:cy,Rx:Rx,Ry:Ry,st:st,clash:clash[0]+clash[1],over:clash[0],under:clash[1]};
}
const lit=s=>[s.g,s.stalk,s.foot,s.lead,s.a].filter(Boolean);
/* the chosen star stays lit until another is chosen */
function light(i){
  if(arm.lit===i)return;
  if(arm.lit!=null)lit(arm.stars[arm.lit]).forEach(x=>x.classList.remove('on'));
  arm.lit=i;lit(arm.stars[i]).forEach(x=>x.classList.add('on'));pos();
}
function dark(){
  if(arm.lit==null)return;
  lit(arm.stars[arm.lit]).forEach(x=>x.classList.remove('on'));arm.lit=null;pos();
}
/* choosing a star: a reticle closes on it and blinks, as a navigator's chart marks a system, and then the chart gives way to that system */
let going=0;
function travel(star){
  if(going)return;
  arm.scrollY=window.scrollY;arm.left=star.w;
  const to='#/star/'+star.w.key+'?arm='+arm.key;
  if(reduce){location.hash=to;return;}
  const host=$('armfield'),r=host.getBoundingClientRect();
  const rt=el('div',{class:'reticle','aria-hidden':'true'});
  rt.style.setProperty('--fx',f(r.left+star.x)+'px');rt.style.setProperty('--fy',f(r.top+star.y)+'px');
  document.body.appendChild(rt);
  going=setTimeout(()=>{host.style.transformOrigin=f(star.x)+'px '+f(star.y)+'px';host.classList.add('leaving');},900);
  setTimeout(()=>{going=0;rt.remove();location.hash=to;},1180);
}
function applyFilters(){
  const st=arm.state;arm.order=[];
  arm.stars.forEach((s,i)=>{
    const w=s.w;s.ok=(!st.sub||w.subs.indexOf(st.sub)>=0)&&(!st.cls||w.cls===st.cls)&&(!st.gen||w.gen===st.gen)&&(!st.stage||w.stage===st.stage);
    [s.g,s.stalk,s.foot,s.lead,s.a,s.hit,s.li].forEach(x=>{if(x)x.classList.toggle('dim',!s.ok);});
    if(s.a)s.a.setAttribute('tabindex',s.ok?'0':'-1');
    if(s.ok)arm.order.push(i);
  });
  if(arm.lit!=null&&!arm.stars[arm.lit].ok)dark();
  const n=arm.ws.length,m=arm.order.length;
  $('arm-count').textContent=m===n?plural(n,'work')+' · '+(matchMedia('(pointer:coarse)').matches?'Swipe to turn':'Drag to tilt'):'Showing '+m+' of '+plural(n,'work');
  $('walk-prev').disabled=$('walk-next').disabled=!m;
  pos();
}
/* what follows the chosen star: its place in the walk, its way into the gallery, and on a phone its name */
function pos(){
  const p=arm.lit==null?-1:arm.order.indexOf(arm.lit),w=arm.lit==null?null:arm.stars[arm.lit].w,g=$('arm-gallery');
  $('walk-pos').textContent=p<0?'':(p+1)+' of '+arm.order.length;
  g.textContent=w?'See '+w.id+' in the gallery':'See this arm in the gallery';
  g.href=w?'gallery.html#/object/'+w.key:'gallery.html#/?theme='+arm.key;
  $('arm-cap-name').textContent=w?w.title:'Choose a star';
  $('arm-cap-id').textContent=w?w.id+' · '+V.STAGE[w.stage]:'Touch a star, or step along the arm with Next.';
  const o=$('arm-cap-open');o.hidden=!w;
  if(w){o.href='#/star/'+w.key+'?arm='+arm.key;o.setAttribute('aria-label','Open '+w.title);}
}
/* walk the arm one star at a time */
function step(d){
  if(!arm.order.length)return;
  let p=arm.lit==null?(d>0?-1:arm.order.length):arm.order.indexOf(arm.lit);
  p=Math.max(0,Math.min(arm.order.length-1,p+d));
  choose(arm.stars[arm.order[p]]);
}
function choose(s){
  if(s.a)s.a.focus({preventScroll:true});
  light(s.i);
  const y=$('armfield').getBoundingClientRect().top+s.y;
  if(y<90||y>innerHeight-150)window.scrollTo({top:window.scrollY+y-innerHeight*.42,behavior:reduce?'auto':'smooth'});
}

/* ───────── ONE WORK: THE CATALOGUE ENTRY, AS A SOLAR SYSTEM SEEN FROM THE SIDE ─────────
   The entry's number, title and label line stand at the top left, and below them the work is
   charted as a console would show a planetary system from the side: a gold grid over a faint
   field of dust and stars, one level line across it, and the entry's number in the margin
   left of an upright rule. The first reference picture is the sun, the seed, standing on the
   rule. Any other references are planets on the line, all of one size, their names on elbow
   lines above and below by turns. The work itself is the one large planet, toward the right,
   and the stages of its making are its moons, each on a tilted path of its own round it,
   numbered in the order they were made. Every picture is wrapped onto its sphere and every
   sphere opens its picture flat for a close look. On a narrow screen the same bodies stand
   still in rows. Below, the whole entry is set out in order. */
const TAU=Math.PI*2,MAXP=6,MAXM=8;
function orrery(stage){
  const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),overlay=stage.querySelector('svg.leaders'),holder=stage.querySelector('.bodies');
  let W=0,H=0,dpr=1,bg=null,bodies=[],work=null,stack=false,raf=0,last=0,clock=0,speed=1,held=0,born=0,settled=false,gut=0,L0=[-.5,-.42,.76];
  const ease=t=>1-Math.pow(1-t,3);

  /* a picture made ready for a sphere. A tall picture goes round four times and a wide one
     twice, each copy the mirror of the one before so there is no seam; seen face on, the
     picture then keeps close to its own proportions. */
  function texture(b){
    const im=b.img,a=im.naturalWidth/im.naturalHeight,th=Math.min(im.naturalHeight,512),tw=Math.max(8,Math.round(th*a));
    try{
      const c=document.createElement('canvas');c.width=tw;c.height=th;
      const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0,tw,th);
      b.tex={d:x.getImageData(0,0,tw,th).data,w:tw,h:th};
      b.count=a<.85?4:2;
      b.k=a/Math.sin(Math.PI/b.count);          // how much of the sphere's height one picture's height covers: past 1 it is mirrored toward the poles
    }catch(e){b.tex=null;b.flat=true;}
    b.table=null;
  }
  /* for every point of a sphere's disc: where round the sphere it looks, which row of the picture, how lit it is */
  function table(b){
    const rr=b.r*dpr,D=Math.ceil(rr*2)+2,c=D/2,n=D*D,t=b.tex;
    const U=new Float32Array(n),Y=new Int32Array(n),S=new Uint16Array(n),A=new Uint8Array(n);
    const ca=Math.cos(b.tilt),sa=Math.sin(b.tilt),l=b.light,sun=b.kind==='sun';
    for(let j=0,p=0;j<D;j++)for(let i=0;i<D;i++,p++){
      let x=(i+.5-c)/rr,y=(j+.5-c)/rr;const d=Math.hypot(x,y),al=Math.max(0,Math.min(1,(1-d)*rr+.5));
      if(!al)continue;
      if(d>.999){x*=.999/d;y*=.999/d;}
      const z=Math.sqrt(Math.max(0,1-x*x-y*y)),xt=x*ca+y*sa,yt=-x*sa+y*ca;
      U[p]=Math.atan2(xt,z)/TAU*b.count;
      let v=.5+yt*b.k/2;v-=2*Math.floor(v/2);if(v>1)v=2-v;
      Y[p]=Math.min(t.h-1,v*t.h|0)*t.w*4;
      S[p]=sun?(270*(.8+.2*z))|0:(256*((.4+.72*Math.pow(Math.max(0,x*l[0]+y*l[1]+z*l[2]),.85))*(.8+.2*z)))|0;
      A[p]=al*255|0;
    }
    const sp=document.createElement('canvas');sp.width=sp.height=D;
    const sx=sp.getContext('2d');
    b.table={U:U,Y:Y,S:S,A:A,D:D,sp:sp,sx:sx,im:sx.createImageData(D,D),rot:null};
  }
  function paint(b){
    const T=b.table,t=b.tex,o=T.im.data,U=T.U,Y=T.Y,S=T.S,A=T.A,n=T.D*T.D,ru=b.rot/TAU*b.count,tw1=t.w-1,td=t.d;
    for(let p=0,q=0;p<n;p++,q+=4){
      const a=A[p];if(!a)continue;
      let u=U[p]+ru+.5;u-=2*Math.floor(u/2);if(u>1)u=2-u;
      const i=Y[p]+((u*tw1)|0)*4,s=S[p];
      o[q]=td[i]*s>>8;o[q+1]=td[i+1]*s>>8;o[q+2]=td[i+2]*s>>8;o[q+3]=a;
    }
    T.sx.putImageData(T.im,0,0);T.rot=b.rot;
  }

  function rng(seed){let s=0;for(let i=0;i<seed.length;i++)s=(s*31+seed.charCodeAt(i))>>>0;s=s||7;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}

  /* where everything stands. Wide: the sun at the left end of the line of time, the planets on
     stalks, the work at the centre with its moons' paths round it. Narrow: rows, top to bottom. */
  function place(){
    const sun=bodies.filter(b=>b.kind==='sun')[0],pl=bodies.filter(b=>b.kind==='planet'),main=bodies.filter(b=>b.kind==='main')[0],mo=bodies.filter(b=>b.kind==='moon');
    if(!main)return;
    stack=narrow();stage.classList.toggle('stack',stack);stage.classList.toggle('tight',mo.length>3);
    if(stack){
      stage.style.height='';W=stage.clientWidth;
      const pad=14,cap=58;let y=pad;
      if(sun||pl.length){
        const rs=sun?W*.13:0,rp=Math.min(W*.085,(W-2*pad-(sun?2*rs+18:0))/Math.max(1,pl.length)/2-9),cy=y+Math.max(rs,rp);
        let x=pad;
        if(sun){sun.x=x+rs+10;sun.y=cy;sun.r=rs;x=sun.x+rs+18;}
        const cell=(W-pad-x)/Math.max(1,pl.length);
        pl.forEach((b,i)=>{b.r=rp;b.x=x+cell*(i+.5);b.y=cy;});
        y=cy+Math.max(rs,rp)+cap;
      }
      main.r=Math.min(W*.3,170);main.x=W/2;main.y=y+main.r+6;y=main.y+main.r+cap+8;
      const per=Math.min(4,mo.length),rm=Math.min(W*.085,36);
      mo.forEach((b,i)=>{const row=Math.floor(i/4),inRow=Math.min(4,mo.length-row*4),cell=(W-2*pad)/Math.max(per,inRow);
        b.r=rm;b.x=pad+(W-2*pad-cell*inRow)/2+cell*(i%4+.5);b.y=y+rm+row*(2*rm+cap+6);b.z=1;b.s=1;});
      if(mo.length)y+=Math.ceil(mo.length/4)*(2*rm+cap+6);
      H=Math.round(y+4);stage.style.height=H+'px';
    }else{
      stage.style.height='';W=stage.clientWidth;H=stage.clientHeight;
      const R=Math.min(H*.25,W*.125),y0=Math.round(H*.5);
      gut=Math.max(92,Math.min(132,W*.105));
      main.x=W*.71;main.y=y0;main.r=R;
      if(sun){sun.r=R*.55;sun.x=gut+sun.r*.62;sun.y=y0;}
      const step=mo.length>1?Math.min(.2,.5/(mo.length-1)):0,tilts=[-35,30,-65,60,-48,42,-78,74],ph=[-.45,.4,.1,-.2,.5,-.55,.25,0];
      mo.forEach((b,i)=>{b.a=R*(1.7+i*step);b.e=.3;b.r=R*.17;b.inc=tilts[i%8]*Math.PI/180;b.th0=(i%2?Math.PI:0)+ph[i%8];b.per=70*Math.pow(b.a/R,1.5);});
      /* the planets share the stretch of line between the sun and the reach of the outermost moon */
      const x0=sun?sun.x+sun.r+34:gut+30,x1=main.x-Math.max(R*1.25,...mo.map(b=>b.a*Math.abs(Math.cos(b.inc))+b.a*b.e*Math.abs(Math.sin(b.inc))+b.r))-28,cell=(x1-x0)/Math.max(1,pl.length),rp=Math.max(10,Math.min(R*.3,cell*.36));
      pl.forEach((b,i)=>{b.r=rp;b.x=x0+cell*(i+.5);b.y=y0;b.up=i%2===0;});
    }
    /* the light falls from the sun; with no sun, from the upper left */
    bodies.forEach(b=>{
      let l=L0;
      if(sun&&b!==sun){const o=b.kind==='moon'?main:b,dx=sun.x-o.x,dy=sun.y-o.y,d=Math.hypot(dx,dy)||1,m=Math.hypot(d,d*.85);l=[dx/m,dy/m,d*.85/m];}
      b.light=l;b.table=null;
    });
    moons(0);
    backdrop(sun,pl,main,mo);
    tags();
  }
  /* each moon keeps to its own tilted path; seen from the side a path is a narrow oval, and a moon passes now before the planet, now behind it */
  function moons(t){
    if(stack)return;
    const main=bodies.filter(b=>b.kind==='main')[0];
    bodies.forEach(b=>{
      if(b.kind!=='moon')return;
      const th=b.th0+t*TAU/b.per,ex=b.a*Math.cos(th),ey=b.a*b.e*Math.sin(th),ct=Math.cos(b.inc),st=Math.sin(b.inc);
      b.x=main.x+ex*ct-ey*st;b.y=main.y+ex*st+ey*ct;b.z=Math.sin(th);b.s=1+.08*b.z;
      const d=Math.hypot(b.x-main.x,b.y-main.y);
      b.away=b.z<0&&d<main.r+b.r*.3;b.mute=d<main.r+b.r*.2;
    });
  }
  function path(c,b,from,to){
    const ct=Math.cos(b.inc),st=Math.sin(b.inc),main=bodies.filter(x=>x.kind==='main')[0];
    c.beginPath();
    for(let i=0;i<=48;i++){const th=from+(to-from)*i/48,ex=b.a*Math.cos(th),ey=b.a*b.e*Math.sin(th),x=main.x+ex*ct-ey*st,y=main.y+ex*st+ey*ct;if(i)c.lineTo(x,y);else c.moveTo(x,y);}
    c.stroke();
  }
  /* what does not move: the dust and stars, the grid, the line of time, the stalks, the sun's light */
  function backdrop(sun,pl,main,mo){
    dpr=Math.min(2,window.devicePixelRatio||1);
    canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);
    bg=document.createElement('canvas');bg.width=canvas.width;bg.height=canvas.height;
    const c=bg.getContext('2d'),r=rng(work.key+'dust');
    c.scale(dpr,dpr);
    for(let i=0;i<7;i++){
      const x=r()*W,y=r()*H,rad=(.12+r()*.2)*Math.max(W,H),g=c.createRadialGradient(x,y,0,x,y,rad),warm=r()<.7;
      g.addColorStop(0,warm?'rgba(201,161,51,.05)':'rgba(120,140,205,.04)');g.addColorStop(1,'rgba(0,0,0,0)');
      c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2);
    }
    const n=Math.round(W*H/820);
    for(let i=0;i<n;i++){
      const x=r()*W,y=r()*H,u=r(),s=.35+r()*r()*1.1,k=r();
      c.fillStyle=(k<.6?'rgba(240,232,210,':k<.85?'rgba(232,201,122,':'rgba(170,190,235,')+(.06+.5*u*u*u).toFixed(3)+')';
      c.fillRect(x,y,s,s);
    }
    /* the grid: square cells counted out from the work's own centre, every fourth line a little stronger */
    const g=Math.max(26,Math.round(W/(stack?12:28))),gold='232,201,122',gx=stack?main.x:gut;
    c.lineWidth=1;
    for(let k=Math.ceil(-gx/g);gx+k*g<W;k++){const x=Math.round(gx+k*g)+.5;c.strokeStyle='rgba('+gold+','+(k%4?.07:.16)+')';c.beginPath();c.moveTo(x,0);c.lineTo(x,H);c.stroke();}
    for(let k=Math.ceil(-main.y/g);main.y+k*g<H;k++){const y=Math.round(main.y+k*g)+.5;c.strokeStyle='rgba('+gold+','+(k%4?.07:.16)+')';c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.stroke();}
    if(!stack){
      /* the level line, ticked and numbered from the rule; the upright rule; the entry's number and its arm in the margin */
      const y=Math.round(main.y)+.5,x0=Math.round(gut)+.5;
      c.strokeStyle='rgba('+gold+',.5)';c.beginPath();c.moveTo(0,y);c.lineTo(W,y);c.moveTo(x0,0);c.lineTo(x0,H);c.stroke();
      c.strokeStyle='rgba('+gold+',.55)';c.beginPath();
      c.font="12px 'Barlow Semi Condensed','Arial Narrow',Arial,sans-serif";c.textAlign='center';c.fillStyle='rgba('+gold+',.42)';
      for(let k=1;gut+k*g<W;k++){const x=Math.round(gut+k*g)+.5,h=k%4?3:7;c.moveTo(x,y-h);c.lineTo(x,y+h);if(k%4===0)c.fillText(('00'+k).slice(-3),x,H-10);}
      c.stroke();
      const t=T[star.armKey];
      c.textAlign='left';c.font="15px 'Barlow Semi Condensed','Arial Narrow',Arial,sans-serif";
      c.fillStyle='rgba(240,232,210,.92)';c.fillText(work.id,12,y-9);
      c.fillStyle='rgba('+gold+',.7)';c.font="13px 'Barlow Semi Condensed','Arial Narrow',Arial,sans-serif";
      if(t&&t.num)c.fillText(V.code(t.num),12,y+20);
      c.strokeStyle='rgba('+gold+',.3)';c.setLineDash([1,5]);
      mo.forEach(b=>path(c,b,0,TAU));
      c.setLineDash([]);
    }
    if(sun){
      const g2=c.createRadialGradient(sun.x,sun.y,sun.r*.8,sun.x,sun.y,sun.r*3.1);
      g2.addColorStop(0,'rgba(255,220,140,.36)');g2.addColorStop(.25,'rgba(232,190,100,.13)');g2.addColorStop(1,'rgba(201,161,51,0)');
      c.globalCompositeOperation='lighter';c.fillStyle=g2;c.beginPath();c.arc(sun.x,sun.y,sun.r*3.1,0,TAU);c.fill();c.globalCompositeOperation='source-over';
    }
  }
  /* each name is written over a line; measure them once they are set in their own type */
  function tags(){
    bodies.forEach(b=>{b.tw=b.tag.offsetWidth;b.th=b.tag.firstChild.offsetHeight;});
    frame(performance.now(),true);
  }
  function sphere(b,grow){
    const r=b.r*(b.s||1)*grow;
    if(r<.5)return;
    if(b.tex&&!b.table)table(b);
    if(b.table){
      if(b.table.rot==null||Math.abs(b.rot-b.table.rot)*b.r*dpr>.6)paint(b);
      ctx.drawImage(b.table.sp,b.x-r-1/dpr*grow,b.y-r-1/dpr*grow,b.table.D/dpr*(b.s||1)*grow,b.table.D/dpr*(b.s||1)*grow);
    }else{
      /* until its picture has come, or if the picture cannot be read: a plain globe, or the picture cut round */
      ctx.save();ctx.beginPath();ctx.arc(b.x,b.y,r,0,TAU);ctx.clip();
      if(b.flat&&b.img){const im=b.img,s=Math.max(2*r/im.naturalWidth,2*r/im.naturalHeight);ctx.drawImage(im,b.x-im.naturalWidth*s/2,b.y-im.naturalHeight*s/2,im.naturalWidth*s,im.naturalHeight*s);}
      else{ctx.fillStyle='#14120e';ctx.fillRect(b.x-r,b.y-r,2*r,2*r);}
      ctx.restore();
    }
    ctx.strokeStyle=b.kind==='sun'?'rgba(255,240,200,.6)':'rgba(232,201,122,.38)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(b.x,b.y,r+.5,0,TAU);ctx.stroke();
  }
  function frame(now,once){
    if(!once)raf=0;
    if(!bodies.length||!W||views.star.hidden)return;
    const dt=Math.min(.1,(now-last)/1000)||0;last=now;
    const box=stage.getBoundingClientRect(),seen=box.bottom>0&&box.top<innerHeight;
    speed+=((held?0:1)-speed)*Math.min(1,dt*5);
    if(!reduce&&!stack&&seen){clock+=dt*speed;bodies.forEach(b=>{b.rot=clock*b.spin;});moons(clock);}
    if(seen||once){
      const age=reduce?9:(now-born)/1000,main=bodies.filter(b=>b.kind==='main')[0];
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
      if(bg)ctx.drawImage(bg,0,0,W,H);
      const grow=b=>ease(Math.max(0,Math.min(1,(age-b.n*.09)/.7)));
      const order=bodies.filter(b=>b.kind==='moon'&&b.z<0).concat(bodies.filter(b=>b.kind!=='moon')).concat(bodies.filter(b=>b.kind==='moon'&&b.z>=0).sort((a,b)=>a.z-b.z));
      order.forEach(b=>{
        sphere(b,grow(b));
        if(b===main&&!stack){ctx.strokeStyle='rgba(232,201,122,.3)';ctx.setLineDash([1,5]);bodies.forEach(m=>{if(m.kind==='moon')path(ctx,m,0,Math.PI);});ctx.setLineDash([]);}
      });
      if(!settled&&age>bodies.length*.09+.75){settled=true;stage.classList.remove('unsettled');}
      /* the buttons and the names ride with the bodies */
      bodies.forEach(b=>{
        const r=b.r*(b.s||1);
        b.btn.style.width=b.btn.style.height=f(2*r)+'px';
        b.btn.style.transform='translate('+f(b.x-r)+'px,'+f(b.y-r)+'px)';
        if(b.away!==b.wasAway){b.wasAway=b.away;b.btn.classList.toggle('away',!!b.away);}
        if(stack){b.tag.style.left=f(r-b.tw/2)+'px';b.tag.style.top=f(2*r+8)+'px';return;}
        /* the elbow: out from the sphere's edge on a slant, then level under the name */
        /* a planet's name stands above or below the line by turns, the work's to its upper left, a moon's on the side away from its planet */
        const moon=b.kind==='moon',up=moon?b.y<main.y:b.kind==='planet'?b.up:b.kind!=='sun',k=b.kind==='main'?34:moon?16:24,q=b.kind==='main'?.62:.7071;
        let side=b.kind==='main'?-1:moon?(b.x<main.x?-1:1):1;
        if(side>0&&b.x+r*q+k+b.tw>W-6)side=-1;
        const ex=b.x+side*r*q,ey=b.y+(up?-1:1)*r*Math.sqrt(1-q*q),kx=ex+side*k,ky=ey+(up?-k:k),tx=side>0?kx:kx-b.tw;
        if(b.kind==='main')b.box=[tx-8,ky-b.th-6,tx+b.tw+8,ky+26];
        else if(moon&&main.box){
          /* a moon's name gives way while it would lie across the work's own name */
          const m=main.box,hid=b.mute||(tx<m[2]&&tx+b.tw>m[0]&&ky-b.th<m[3]&&ky+4>m[1])||(b.x+r>m[0]&&b.x-r<m[2]&&b.y+r>m[1]&&b.y-r<m[3]);
          if(hid!==b.wasMute){b.wasMute=hid;b.tag.classList.toggle('away',hid);b.lead.classList.toggle('away',hid);b.dot.classList.toggle('away',hid);}
        }
        b.tag.style.left=f(tx-(b.x-r))+'px';b.tag.style.top=f(ky-b.th-(b.y-r))+'px';
        b.lead.setAttribute('d','M'+f(ex)+','+f(ey)+' L'+f(kx)+','+f(ky)+' H'+f(kx+side*b.tw));
        b.dot.setAttribute('cx',f(ex));b.dot.setAttribute('cy',f(ey));
      });
    }
    if(!once&&!reduce)raf=requestAnimationFrame(frame);
  }
  function wake(){if(!raf&&!reduce){last=performance.now();raf=requestAnimationFrame(frame);}else if(reduce)frame(performance.now(),true);}

  /* w is the work; its first reference is the sun, the rest planets, its stages moons */
  function set(w){
    work=w;bodies=[];holder.textContent='';overlay.textContent='';clock=0;settled=false;born=performance.now();
    stage.classList.toggle('unsettled',!reduce);
    const refs=w.refs.slice(0,1+MAXP),made=w.process.slice(0,MAXM);
    const add=(kind,p,name,sub,spin,tilt)=>{
      const tag=el('span',{class:'tag'},[el('span',{class:'tn'},name),sub?el('span',{class:'ts'},sub):null]);
      const btn=el('button',{type:'button',class:'body '+kind,'aria-label':name+'. '+(p.cap?p.cap+' ':'')+'Look closer.'},tag);
      const b={kind:kind,p:p,n:bodies.length,name:name,btn:btn,tag:tag,x:0,y:0,r:10,rot:0,spin:TAU/spin,tilt:tilt,z:0,s:1,tex:null,table:null,
        lead:svg('path',{class:'lead'}),dot:svg('circle',{class:'tipdot',r:kind==='main'?3:2.2})};
      btn.addEventListener('click',()=>V.zoom(kind==='main'?w.full:p.src,p.alt));
      holder.appendChild(btn);overlay.appendChild(b.lead);overlay.appendChild(b.dot);
      const im=new Image();im.decoding='async';
      im.onload=()=>{b.img=im;texture(b);if(reduce||stack)frame(performance.now(),true);};
      im.src=kind==='main'?w.thumb:(p.thumb||p.src);
      bodies.push(b);return b;
    };
    const many=refs.length>1||w.refs.length>1;
    refs.forEach((p,i)=>add(i?'planet':'sun',p,'Reference'+(many?' '+ROMAN[i]:''),i?null:'The seed',i?230:320,(i?.14:-.06)*(i%2?1:-1)));
    add('main',w,w.wip?'As it stands':'The finished work',w.id,260,.1);
    made.forEach((p,i)=>add('moon',p,'In progress'+(w.process.length>1?' '+ROMAN[i]:''),null,170,-.18+.09*i));
    place();wake();
  }
  /* resting on any body holds the whole system still, so nothing has to be chased */
  holder.addEventListener('pointerover',ev=>{if(ev.target.closest('.body'))held|=1;});
  holder.addEventListener('pointerout',ev=>{if(!ev.relatedTarget||!holder.contains(ev.relatedTarget))held&=~1;});
  holder.addEventListener('focusin',()=>{held|=2;});
  holder.addEventListener('focusout',()=>{held&=~2;});
  let rs=0,lw=0;
  const fit=()=>{if(views.star.hidden||!work)return;const w=stage.clientWidth;if(w===lw&&!(!stack&&stage.clientHeight!==H))return;lw=w;place();};
  addEventListener('resize',()=>{clearTimeout(rs);rs=setTimeout(fit,120);});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(work&&!views.star.hidden)tags();});
  return {set:set,wake:()=>{fit();wake();},count:()=>bodies.length};
}
let star=null,own=null;
const ROMAN=['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII'];
function showStar(key,q){
  const w=V.byKey[key];
  if(!w){location.hash='';return;}
  show('star');
  let armKey=q.get('arm');
  if(!armKey||w.arms.indexOf(armKey)<0)armKey=(arm&&w.arms.indexOf(arm.key)>=0)?arm.key:w.arms[0];
  document.title=w.title+' · Chrysanthemum Vault';
  const same=star&&star.w===w,armName=T[armKey].name.replace(' ',' ');
  star={w:w,armKey:armKey};
  /* the way back: The Galaxy / the arm / this work */
  $('star-back').textContent=armName;$('star-back').href='#/arm/'+armKey;$('star-crumb').textContent=w.title;
  $('star-back2').textContent='← Back along the '+armName+' arm';$('star-back2').href='#/arm/'+armKey;
  $('star-id').textContent=w.id;$('star-title').textContent=w.title;
  $('star-sub').textContent=[w.label,w.date||(w.wip?'In progress':'Undated')].filter(Boolean).join(' · ');
  $('star-gallery').href='gallery.html#/object/'+w.key;
  /* neighbours on this arm, in the order the arm is walked */
  const list=(arm&&arm.key===armKey&&arm.order.length)?arm.order.map(i=>arm.stars[i].w):V.inArm(armKey);
  const at=list.indexOf(w);
  setNav($('star-prev'),at>0?list[at-1]:null,armKey);setNav($('star-next'),at>=0&&at<list.length-1?list[at+1]:null,armKey);
  if(!own)own=orrery($('star-stage'));
  if(same){own.wake();return;}
  const body=$('star-body');
  body.textContent='';
  /* a line under the chart that says how to read it, fitted to what this work has */
  const nr=w.refs.length,np=w.process.length,what=w.wip?'the work as it stands':'the finished work';
  $('star-key').textContent=(nr||np)
    ?'The large planet is '+what+'.'+(nr?' The sun is '+(nr>1?'the first reference it grew from, and the smaller planets are the other references.':'the reference it grew from.'):'')+(np?' Its moon'+(np>1?'s are the stages of its making, numbered in order.':' is a stage of its making.'):'')+' Choose any of them to see its picture flat.'
    :'The planet is '+what+'; choose it to see the picture flat. No reference or in-progress pictures have been added for this work yet.';
  /* the entry in full, in order; nothing is folded away */
  V.sections(w).forEach(s=>{body.appendChild(el('h2',{class:'sec'},s.title));body.appendChild(V.section(w,s.id,k=>'#/arm/'+k));});
  own.set(w);
  jump(0);
}
function setNav(a,w,armKey){
  if(w){a.href='#/star/'+w.key+'?arm='+armKey;a.removeAttribute('aria-disabled');a.classList.remove('off');}
  else{a.removeAttribute('href');a.setAttribute('aria-disabled','true');a.classList.add('off');}
}

/* ───────── ROUTES ───────── */
function route(){
  const h=location.hash.replace(/^#\/?/,''),cut=h.indexOf('?'),path=(cut<0?h:h.slice(0,cut)).split('/').filter(Boolean).map(decodeURIComponent),q=new URLSearchParams(cut<0?'':h.slice(cut+1));
  const was=current,wasArm=arm,raw=location.hash;
  let anchor=null;
  if(raw.length>1&&raw.charAt(1)!=='/'){try{anchor=document.getElementById(decodeURIComponent(raw.slice(1)));}catch(e){}}
  if(path[0]==='arm'&&path[1])showArm(path[1]);
  else if(path[0]==='star'&&path[1])showStar(path[1],q);
  else showHome();
  if(was&&was!==current){
    /* back from a work to the arm it came from: the same place, and the same star lit */
    if(current==='arm'&&was==='star'&&arm===wasArm&&arm.left){
      const fld=$('armfield');
      jump(arm.scrollY);
      if(fld.classList.contains('leaving')){void fld.offsetWidth;fld.classList.remove('leaving');}   // the field draws back out of the star it was entered by
      const s=arm.stars.filter(x=>x.w===arm.left)[0];if(s&&s.ok){if(s.a)s.a.focus({preventScroll:true});light(s.i);}
      return;
    }
    if(anchor&&current==='home'){try{anchor.scrollIntoView({behavior:'instant'});}catch(e){anchor.scrollIntoView();}return;}   // a place lower on the home page was asked for
    jump(0);
    const h1=views[current].querySelector('h1');
    if(h1&&!views[current].contains(document.activeElement))h1.focus({preventScroll:true});
  }
}
$('walk-prev').addEventListener('click',()=>step(-1));
$('walk-next').addEventListener('click',()=>step(1));
let rz=0;
addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{if(current==='arm'&&arm&&arm.width!==$('armfield').clientWidth){buildField();applyFilters();}},220);});
buildHome();
/* for the home page's own links: leave an arm or a work and stand on the galaxy's first page */
window.VaultGalaxy={home:function(){if(current&&current!=='home'){history.pushState(null,'','#/');route();}}};
addEventListener('hashchange',route);
route();
})();
