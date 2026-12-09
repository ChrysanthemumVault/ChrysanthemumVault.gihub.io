/* Chrysanthemum Vault: the galaxy.
   The bloom is the way in. Twelve of its long outer florets carry a theme's name on a fine
   gold leader. Choosing one opens that arm: a chart in galactic coordinates, a slanted disc with
   each work a star on a stalk above or below it, its title and number on an elbow line. Choosing a star flares like
   the opening and the star unfolds into a chrysanthemum of its own, whose named petals are
   the parts of that work and the themes it belongs to. */
(function(){
'use strict';
const V=window.Vault,el=V.el,svg=V.svg,jump=V.jump,plural=V.plural,T=V.T;
const $=id=>document.getElementById(id);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const narrow=()=>matchMedia('(max-width:900px)').matches;
const f=n=>n.toFixed(1);
const views={home:$('v-home'),arm:$('v-arm'),star:$('v-star')};
let current=null;

function show(name){
  for(const k in views)views[k].hidden=(k!==name);
  if(current!==name){views[name].classList.remove('view');void views[name].offsetWidth;views[name].classList.add('view');}
  current=name;
}
function hash01(str,salt){let h=2166136261^(salt||0);for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}return ((h>>>0)%100000)/100000;}

/* ───────── A BLOOM WITH NAMES ON ITS PETALS ─────────
   Used twice: for the galaxy, where the names are themes, and for each work, where they are
   its parts and its themes. A name is written over a line and its number under it, and the line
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
        path:svg('path',{class:'lead'}),ray:svg('path',{class:'tipray'}),dot:svg('circle',{class:'tipdot',r:2.2}),hit:svg('circle',{class:'hit',r:22})};
      [e.path,e.ray,e.dot,e.hit].forEach(x=>overlay.appendChild(x));labels.appendChild(btn);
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
  function measure(){ents.forEach(e=>{if(e.btn.offsetWidth){const n=e.btn.firstChild;e.w=e.btn.offsetWidth;e.h=e.btn.offsetHeight;e.ry=n.offsetTop+n.offsetHeight;}});layout(bloom);}
  function layout(api){
    if(!api.size())return;                               // the flower is not on screen
    const ok=api.opened();   // the names arrive with the petals and ride them as the flower leans over
    stage.classList.toggle('unsettled',!ok);
    if(!ok||!ents.length)return;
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
      e.path.setAttribute('d','M'+f(p[0])+','+f(p[1])+' L'+f(jx)+','+f(line)+' M'+f(x1)+','+f(line)+' H'+f(x2));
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
  home=labelled(stage,{mount:{startAt:29,replay:$('replay')},tapFirst:true,onActive:e=>{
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
  show('home');document.title='The Galaxy · Chrysanthemum Vault';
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
  /* a little dust in the plane, thickest at the heart */
  const k=Math.min(window.devicePixelRatio||1,1.5),cv=el('canvas',{class:'planedust',width:Math.round(W*k),height:Math.round(H*k),'aria-hidden':'true'});
  host.insertBefore(cv,host.firstChild);
  const c=cv.getContext('2d'),r=rng(key);c.scale(k,k);
  for(let i=0,dots=Math.round(Rx*Ry/26);i<dots;i++){
    const rr=Math.pow(r(),.72),a=r()*6.283,z=.4+r()*.5;
    c.fillStyle=(r()<.3?'rgba(255,240,200,':'rgba(214,166,70,')+f(.1+.34*r()*(1-.55*rr))+')';
    c.fillRect(cx+Rx*rr*Math.cos(a)-z,cy+Ry*rr*Math.sin(a)-z,2*z,2*z);
  }
  const s=svg('svg',{viewBox:'0 0 '+W+' '+H,'aria-hidden':'true'});
  s.appendChild(svg('defs',{},svg('radialGradient',{id:'pt-halo'},[svg('stop',{offset:0,'stop-color':'#fff3cf','stop-opacity':.55}),svg('stop',{offset:.35,'stop-color':'#e8c97a','stop-opacity':.16}),svg('stop',{offset:1,'stop-color':'#e8c97a','stop-opacity':0})])));
  /* the plane: three rings and eight spokes, as on a chart of the nearest stars */
  const grid=svg('g',{class:'grid'});
  grid.appendChild(svg('ellipse',{class:'plane',cx:f(cx),cy:f(cy),rx:f(Rx),ry:f(Ry)}));
  for(let q=1;q<=3;q++)grid.appendChild(svg('ellipse',{class:'ring'+(q===3?' rim':''),cx:f(cx),cy:f(cy),rx:f(Rx*q/3),ry:f(Ry*q/3)}));
  for(let q=0;q<4;q++){const a=q*Math.PI/4,dx=Rx*Math.cos(a),dy=Ry*Math.sin(a);
    grid.appendChild(svg('path',{class:'spoke',d:'M'+f(cx-dx)+','+f(cy-dy)+' L'+f(cx+dx)+','+f(cy+dy)}));}
  grid.appendChild(svg('circle',{class:'heart',cx:f(cx),cy:f(cy),r:2.6}));
  s.appendChild(grid);
  if(labs.length)host.insertBefore(s,labs[0]);else host.appendChild(s);
  const gStalk=svg('g'),gStar=svg('g'),gHit=svg('g');
  [gStalk,gStar,gHit].forEach(g=>s.appendChild(g));
  ws.forEach((w,i)=>{
    const t=lay.st[i],x=t.fx,y=t.hy,d=Math.min(i,26),L=t.lab,a=small?null:labs[i];
    const stalk=svg('path',{class:'stalk'+(t.up?'':' below'),d:'M'+f(x)+','+f(t.fy)+' V'+f(y+(t.up?4:-4)),style:'--i:'+d});
    const foot=svg('ellipse',{class:'foot',cx:f(x),cy:f(t.fy),rx:3.6,ry:1.3,style:'--i:'+d});
    const rad=w.stage==='arc'?2.1:2.9,ray=w.stage==='arc'?7:11;
    const g=svg('g',{class:'pt '+w.stage,style:'--i:'+d+';--tw:'+f(hash01(w.key,3)*4)+'s'},[
      svg('circle',{class:'halo',cx:f(x),cy:f(y),r:w.stage==='arc'?11:17,fill:'url(#pt-halo)'}),
      svg('path',{class:'ray',d:'M'+f(x-ray)+','+f(y)+' H'+f(x+ray)+' M'+f(x)+','+f(y-ray)+' V'+f(y+ray)}),
      svg('circle',{class:'core',cx:f(x),cy:f(y),r:rad})]);
    const hit=svg('circle',{class:'pthit',cx:f(x),cy:f(y),r:small?17:19});
    let lead=null;
    if(a){
      /* the elbow: a short slant from the star to the line that is ruled under the title */
      const lw=size[i][0],near=L.dir>0?L.x:L.x+lw;
      lead=svg('path',{class:'lead2',d:'M'+f(x+L.dir*5)+','+f(y+(t.up?-3.5:3.5))+' L'+f(near)+','+f(L.ry),style:'--i:'+d});
      lead.style.setProperty('--len',f(Math.hypot(near-x,L.ry-y)+2));
      gStalk.appendChild(lead);
      a.style.left=f(L.x)+'px';a.style.top=f(L.ry-size[i][1])+'px';a.style.width=f(lw)+'px';a.style.visibility='';
      a.style.setProperty('--i',d);
      if(L.dir<0)a.classList.add('left');
    }
    gStalk.appendChild(stalk);gStalk.appendChild(foot);gStar.appendChild(g);gHit.appendChild(hit);
    const star={w:w,i:i,a:a,g:g,stalk:stalk,foot:foot,lead:lead,hit:hit,li:null,x:x,y:y,ok:true};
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
  /* once the stars have arrived they stay: coming back to the arm does not replay their entrance */
  setTimeout(()=>{if(arm&&arm.key===key)host.classList.add('still');},Math.min(n,26)*42+1500);
}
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
/* choosing a star: the chart rushes toward it and the point flares, as the opening does */
function travel(star){
  arm.scrollY=window.scrollY;arm.left=star.w;
  const to='#/star/'+star.w.key+'?arm='+arm.key;
  if(reduce){location.hash=to;return;}
  const host=$('armfield'),r=host.getBoundingClientRect();
  host.style.transformOrigin=f(star.x)+'px '+f(star.y)+'px';host.classList.add('leaving');
  const fl=el('div',{class:'flash','aria-hidden':'true'});
  fl.style.setProperty('--fx',f(r.left+star.x)+'px');fl.style.setProperty('--fy',f(r.top+star.y)+'px');
  document.body.appendChild(fl);
  setTimeout(()=>fl.remove(),900);
  setTimeout(()=>{location.hash=to;},430);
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
  $('arm-count').textContent=m===n?plural(n,'work')+' on this arm. Finished works stand above the plane; works in progress hang below it.':'Showing '+m+' of '+plural(n,'work')+'. The others are dimmed.';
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

/* ───────── ONE WORK: THE STAR'S OWN BLOOM ───────── */
let star=null,own=null;
function showStar(key,q){
  const w=V.byKey[key];
  if(!w){location.hash='';return;}
  show('star');
  let armKey=q.get('arm');
  if(!armKey||w.arms.indexOf(armKey)<0)armKey=(arm&&w.arms.indexOf(arm.key)>=0)?arm.key:w.arms[0];
  const secs=V.sections(w).filter(s=>s.id!=='worlds');   // here the themes are petals of their own
  let sel=q.get('p');if(!secs.some(s=>s.id===sel))sel='work';
  document.title=w.title+' · Chrysanthemum Vault';
  const same=star&&star.w===w;
  star={w:w,armKey:armKey,secs:secs,sel:sel};
  $('star-back').textContent='← The '+T[armKey].name.replace(' ',' ')+' arm';$('star-back').href='#/arm/'+armKey;
  $('star-id').textContent=w.id;$('star-title').textContent=w.title;
  $('star-sub').textContent=[w.date||(w.wip?'':'Undated'),V.CLS[w.cls],w.status].filter(Boolean).join(' · ');
  $('star-gallery').href='gallery.html#/object/'+w.key;
  /* neighbours on this arm, in the order the arm is walked */
  const list=(arm&&arm.key===armKey&&arm.order.length)?arm.order.map(i=>arm.stars[i].w):V.inArm(armKey);
  const at=list.indexOf(w);
  setNav($('star-prev'),at>0?list[at-1]:null,armKey);setNav($('star-next'),at>=0&&at<list.length-1?list[at+1]:null,armKey);
  /* small screens have no room for names round the flower: the same choices as plain buttons */
  const tabs=$('star-tabs');tabs.textContent='';
  secs.forEach(s=>{const b=el('button',{type:'button',class:'chip','aria-pressed':String(s.id===sel)},s.name);b.addEventListener('click',()=>pick(s.id,true));tabs.appendChild(b);});
  w.arms.forEach(a=>tabs.appendChild(el('a',{class:'chip',href:'#/arm/'+a},T[a].name+' arm →')));
  renderPanel();
  if(window.ChrysanthemumBloom){
    if(!own){own=labelled($('star-stage'),{mount:{startAt:29,scale:narrow()?.92:.66},sideRoom:150,endRoom:70});window.vaultStarBloom=own.bloom;}
    const count={making:plural(w.process.length,'stage'),refs:plural(w.refs.length,'source'),label:w.id,work:w.wip?'In progress':(w.date||'Finished')};
    own.set(secs.map(s=>({id:s.id,name:s.name.replace(/ /g,'\u00a0'),sub:count[s.id],say:s.title+'. Unfold this part.',choose:()=>pick(s.id,true)}))
      .concat(w.arms.map(a=>({id:'arm-'+a,name:T[a].name,sub:(T[a].num?V.code(T[a].num)+' · ':'')+'to this arm',say:'The '+T[a].name+' arm. Travel to it.',choose:()=>{location.hash='#/arm/'+a;}}))));
    own.mark(sel);
    if(!same){
      own.bloom.turn(hash01(w.key,11)*6.283);
      /* the star's own opening, hurried: the last starlight falls in, the spark, the sphere, and the florets fly open */
      if(reduce)own.bloom.seek(own.bloom.length+2,true);else own.bloom.play(1.7,16,3);
    }
  }else $('star-stage').hidden=true;
  if(!same)jump(0);
}
function setNav(a,w,armKey){
  if(w){a.href='#/star/'+w.key+'?arm='+armKey;a.removeAttribute('aria-disabled');a.classList.remove('off');}
  else{a.removeAttribute('href');a.setAttribute('aria-disabled','true');a.classList.add('off');}
}
function renderPanel(){
  const sec=star.secs.filter(s=>s.id===star.sel)[0],p=$('star-panel');p.textContent='';
  p.appendChild(el('h2',{},sec.title));
  p.appendChild(V.section(star.w,sec.id,k=>'#/arm/'+k));
}
function pick(id,scroll){
  star.sel=id;
  if(own)own.mark(id);
  $('star-tabs').querySelectorAll('button.chip').forEach((b,i)=>b.setAttribute('aria-pressed',String(star.secs[i].id===id)));
  history.replaceState(null,'','#/star/'+star.w.key+'?arm='+star.armKey+(id!=='work'?'&p='+id:''));
  renderPanel();
  if(scroll){const r=$('star-panel').getBoundingClientRect();if(r.top>innerHeight*.72)$('star-panel').scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'});}
}

/* ───────── ROUTES ───────── */
function route(){
  const h=location.hash.replace(/^#\/?/,''),cut=h.indexOf('?'),path=(cut<0?h:h.slice(0,cut)).split('/').filter(Boolean).map(decodeURIComponent),q=new URLSearchParams(cut<0?'':h.slice(cut+1));
  const was=current,wasArm=arm;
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
addEventListener('hashchange',route);
route();
})();
