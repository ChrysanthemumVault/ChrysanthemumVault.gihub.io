/* Chrysanthemum Vault: the galaxy.
   The bloom is the way in. Twelve of its long outer florets carry a label on a fine gold
   leader, one for each theme. Choosing one travels down that arm, where every star is a
   work; choosing a star opens the work as a small flower, one petal for each part of it. */
(function(){
'use strict';
const V=window.Vault,el=V.el,svg=V.svg,plural=V.plural,T=V.T;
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

/* ───────── THE BLOOM AND ITS LABELLED PETALS ───────── */
const stage=$('stage'),overlay=$('leaders'),labels=$('labels');
let bloom=null,ents=[],active=null,glow=null,releaseTimer=0;

/* twelve florets from the outermost ring, as evenly spaced round the flower as its Fibonacci seating allows */
function pickFlorets(n){
  const cand=[],out=[];
  for(let i=bloom.count-40;i<bloom.count;i++){const fl=bloom.floret(i);if(fl.outer&&!fl.stray)cand.push({i:i,a:fl.angle});}
  for(let k=0;k<n;k++){
    const target=k*2*Math.PI/n;let best=null,bd=9;
    cand.forEach(c=>{if(out.indexOf(c.i)>=0)return;let d=Math.abs(c.a-target);d=Math.min(d,2*Math.PI-d);if(d<bd){bd=d;best=c;}});
    out.push(best.i);
  }
  return out;
}
function buildHome(){
  const ul=$('armlist');
  V.themes.forEach(t=>{
    ul.appendChild(el('li',{},el('a',{href:'#/arm/'+t.key},[el('span',{class:'n'},t.num?String(t.num):'·'),el('span',{class:'t'},t.name),el('span',{class:'c'},plural(V.inArm(t.key).length,'work'))])));
  });
  if(!window.ChrysanthemumBloom){stage.hidden=true;$('caption').hidden=true;return;}
  bloom=window.vaultBloom=ChrysanthemumBloom.mount($('bloom'),{startAt:29,replay:$('replay')});
  const picks=pickFlorets(V.themes.length);
  glow=svg('path',{class:'glowpetal'});overlay.appendChild(glow);
  V.themes.forEach((t,i)=>{
    const n=V.inArm(t.key).length;
    const btn=el('button',{type:'button',class:'ent','aria-label':t.name+', '+plural(n,'work')+'. Travel down this arm.'},
      [el('span',{class:'en'},t.name),el('span',{class:'ec'},(t.num?t.num+' · ':'')+plural(n,'work'))]);
    const e={t:t,n:n,floret:picks[i],btn:btn,idx:i,w:150,h:60,p:[0,0],psi:0,
      path:svg('path',{class:'lead'}),ray:svg('path',{class:'tipray'}),dot:svg('circle',{class:'tipdot',r:2.2}),hit:svg('circle',{class:'hit',r:22})};
    [e.path,e.ray,e.dot,e.hit].forEach(x=>overlay.appendChild(x));labels.appendChild(btn);
    btn.addEventListener('pointerenter',()=>setActive(e));btn.addEventListener('pointerleave',release);
    btn.addEventListener('focus',()=>setActive(e));btn.addEventListener('blur',release);
    btn.addEventListener('click',()=>enter(e));
    e.hit.addEventListener('pointerenter',ev=>{if(ev.pointerType!=='touch')setActive(e);});
    e.hit.addEventListener('pointerleave',ev=>{if(ev.pointerType!=='touch')release();});
    e.hit.addEventListener('click',()=>{if(narrow())setActive(e);else enter(e);});
    ents.push(e);
  });
  bloom.onFrame(layout);
  const measure=()=>{ents.forEach(e=>{if(e.btn.offsetWidth){e.w=e.btn.offsetWidth;e.h=e.btn.offsetHeight;}});layout(bloom);};
  measure();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(measure);
  addEventListener('resize',measure);
  $('cap-enter').addEventListener('click',()=>{if(active)enter(active);});
}
/* Every frame: the labels sit on an oval drawn round the flower, each as near its own floret's
   tip as it can be while leaving its neighbours room, and an elbow line joins the two. As the
   flower turns the labels travel round the oval with it. */
function layout(api){
  if(!api.size())return;                               // the flower is not on screen
  const ok=api.settled();
  stage.classList.toggle('unsettled',!ok);
  if(!ok)return;
  const c=api.centre(),S=api.size(),n=ents.length,TAU=2*Math.PI;
  const rx=Math.max(120,Math.min(.42*S+80,stage.clientWidth/2-168)),ry=Math.max(90,Math.min(.31*S+56,stage.clientHeight/2-74));
  let i,it,e;
  for(i=0;i<n;i++){e=ents[i];e.p=api.tip(e.floret);e.psi=Math.atan2((e.p[1]-c[1])/ry,(e.p[0]-c[0])/rx);}
  const ord=ents.slice().sort((a,b)=>a.psi-b.psi);
  for(it=0;it<14;it++){
    for(i=0;i<n;i++){
      const a=ord[i],b=ord[(i+1)%n],gap=b.psi-a.psi+(i===n-1?TAU:0),mid=a.psi+gap/2;
      const sn=Math.abs(Math.sin(mid)),cn=Math.abs(Math.cos(mid));
      const arc=1.08*Math.min(((a.w+b.w)/2+18)/Math.max(sn,.05),((a.h+b.h)/2+10)/Math.max(cn,.05));
      const need=arc/Math.hypot(rx*Math.sin(mid),ry*Math.cos(mid));
      if(gap<need){const d=(need-gap)/2;a.psi-=d;b.psi+=d;}
    }
  }
  for(i=0;i<n;i++){
    e=ents[i];const p=e.p,dx=Math.cos(e.psi),dy=Math.sin(e.psi),ax=c[0]+rx*dx,ay=c[1]+ry*dy;
    const ox=Math.sign(dx)*Math.pow(Math.abs(dx),.6)*(e.w/2+6),oy=Math.sign(dy)*Math.pow(Math.abs(dy),.6)*(e.h/2+4);
    e.btn.style.transform='translate('+f(ax+ox-e.w/2)+'px,'+f(ay+oy-e.h/2)+'px)';
    e.path.setAttribute('d','M'+f(p[0])+','+f(p[1])+' L'+f(ax-26*Math.tanh(dx*2.6))+','+f(ay)+' L'+f(ax)+','+f(ay));
    e.dot.setAttribute('cx',f(p[0]));e.dot.setAttribute('cy',f(p[1]));
    e.ray.setAttribute('d','M'+f(p[0]-7)+','+f(p[1])+' H'+f(p[0]+7)+' M'+f(p[0])+','+f(p[1]-7)+' V'+f(p[1]+7));
    e.hit.setAttribute('cx',f(p[0]));e.hit.setAttribute('cy',f(p[1]));
  }
  if(active)glow.setAttribute('d','M'+api.shape(active.floret).map(q=>f(q[0])+','+f(q[1])).join(' L')+' Z');
}
function clearActive(){
  if(!active)return;
  active.btn.classList.remove('on');active.path.classList.remove('on');active.ray.classList.remove('on');
  glow.classList.remove('on');stage.classList.remove('dimmed');active=null;
  if(bloom)bloom.hold(false);
  $('cap-name').textContent='Choose an arm';$('cap-count').textContent='Touch a star on the flower, or use the list below.';$('cap-enter').hidden=true;
}
function setActive(e){
  clearTimeout(releaseTimer);
  if(active===e)return;
  clearActive();active=e;
  e.btn.classList.add('on');e.path.classList.add('on');e.ray.classList.add('on');glow.classList.add('on');stage.classList.add('dimmed');
  bloom.hold(true);layout(bloom);
  $('cap-name').textContent=e.t.name;$('cap-count').textContent=plural(e.n,'work');$('cap-enter').hidden=false;
}
function release(){clearTimeout(releaseTimer);if(narrow())return;releaseTimer=setTimeout(clearActive,240);}
/* a deliberate choice zooms into that petal, then the arm opens */
function enter(e){
  clearTimeout(releaseTimer);
  if(reduce||!bloom){location.hash='#/arm/'+e.t.key;return;}
  const p=bloom.tip(e.floret);
  stage.style.transformOrigin=f(p[0])+'px '+f(p[1])+'px';
  stage.classList.add('zoom');
  setTimeout(()=>{location.hash='#/arm/'+e.t.key;},540);
}
function showHome(){
  show('home');document.title='The Galaxy · Chrysanthemum Vault';
  clearActive();
  requestAnimationFrame(()=>requestAnimationFrame(()=>stage.classList.remove('zoom')));
}

/* ───────── ONE ARM: A SPIRAL OF STARS ───────── */
const AW=1400,AH=860;
function spiral(u){const a=3.5+u*7.2,r=80+330*Math.pow(u,.9);return [795+Math.cos(a)*r*1.42,476+Math.sin(a)*r*.9];}
function rng(seed){let s=0;for(let i=0;i<seed.length;i++)s=(s*31+seed.charCodeAt(i))>>>0;s=s||7;
  return function(){s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
/* the dust is decoration: it follows the same spiral the stars sit on */
function drawDust(cv,seed){
  const c=cv.getContext('2d'),r=rng(seed);c.clearRect(0,0,AW,AH);
  const g=c.createRadialGradient(795,476,0,795,476,300);
  g.addColorStop(0,'rgba(255,236,176,.22)');g.addColorStop(.35,'rgba(201,161,51,.07)');g.addColorStop(1,'rgba(201,161,51,0)');
  c.fillStyle=g;c.fillRect(0,0,AW,AH);
  for(let i=0;i<1700;i++){
    const u=Math.pow(r(),.8),p=spiral(u),q=spiral(Math.min(1,u+.004));
    let tx=q[0]-p[0],ty=q[1]-p[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    const sp=(r()+r()+r()-1.5)*(30+52*u),x=p[0]-ty*sp,y=p[1]+tx*sp,a=(.14+.55*r())*(1-.4*u),z=.5+r()*1.1;
    c.fillStyle=r()<.28?'rgba(255,240,200,'+a+')':'rgba(214,166,70,'+a+')';c.fillRect(x-z,y-z,2*z,2*z);
  }
  for(let i=0;i<150;i++){c.fillStyle='rgba(240,238,230,'+(.1+.35*r())+')';const z=.4+r()*.8;c.fillRect(r()*AW,r()*AH,z,z);}
}
let arm=null;   // the arm now built: its key, stars, filters and which star is lit
function showArm(key){
  if(!T[key]||!V.inArm(key).length){location.hash='';return;}
  show('arm');
  const t=T[key];document.title=t.name+' · Chrysanthemum Vault';
  if(arm&&arm.key===key){                            // coming back: same filters, and the star you left is lit again
    applyFilters();
    if(star){const i=arm.stars.findIndex(s=>s.w===star.w);if(i>=0&&arm.stars[i].ok)arm.stars[i].g.focus({preventScroll:true});}
    return;
  }
  const ws=V.inArm(key);
  arm={key:key,ws:ws,state:{sub:'',cls:'',gen:'',stage:''},stars:[],lit:null,order:[]};
  $('arm-num').textContent=t.num?'Arm '+t.num:'An arm of its own';
  $('arm-name').textContent=t.name;
  $('arm-lede').textContent=key==='OTHER'
    ?'Portraits and pieces that belong to no single theme.'
    :'Every work that belongs to this theme. A work with a second theme shines on both arms.';
  $('arm-gallery').href='gallery.html#/?theme='+key;
  /* filters */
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
  /* the scene */
  const scene=$('armscene');scene.textContent='';
  const cv=el('canvas',{width:AW,height:AH,'aria-hidden':'true'});
  const s=svg('svg',{viewBox:'0 0 '+AW+' '+AH,role:'group','aria-label':'The stars of the '+t.name+' arm'});
  s.appendChild(svg('defs',{},svg('clipPath',{id:'round',clipPathUnits:'objectBoundingBox'},svg('circle',{cx:.5,cy:.5,r:.5}))));
  const leader=svg('path',{class:'sleader'});s.appendChild(leader);
  const card=el('div',{class:'starcard','aria-hidden':'true'});
  scene.appendChild(cv);scene.appendChild(s);scene.appendChild(card);
  arm.leader=leader;arm.card=card;
  drawDust(cv,key);
  const n=ws.length,R=n>26?23:n>14?27:n>6?33:40,zig=n>20?30:n>10?17:0;
  /* stars are spaced evenly along the length of the spiral */
  const M=900,u0=.05,pts=[],cum=[0];
  for(let i=0;i<=M;i++){pts.push(spiral(u0+(1-u0)*i/M));if(i)cum.push(cum[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));}
  let j=1;
  ws.forEach((w,i)=>{
    const target=cum[M]*(i+.5)/n;while(j<M&&cum[j]<target)j++;
    const a=pts[Math.max(0,j-3)],b=pts[Math.min(M,j+3)];let tx=b[0]-a[0],ty=b[1]-a[1];const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    const off=zig*(i%2?1:-1),x=pts[j][0]-ty*off,y=pts[j][1]+tx*off;
    const g=svg('g',{class:'st '+w.stage,tabindex:'0',role:'button','aria-label':w.title+', '+V.dateShort(w)+', '+V.STAGE[w.stage].toLowerCase()+'. Open this work.'});
    g.appendChild(svg('circle',{class:'halo',cx:f(x),cy:f(y),r:R+9}));
    g.appendChild(svg('path',{class:'ray',d:'M'+f(x-R-13)+','+f(y)+' H'+f(x-R-4)+' M'+f(x+R+4)+','+f(y)+' H'+f(x+R+13)+' M'+f(x)+','+f(y-R-13)+' V'+f(y-R-4)+' M'+f(x)+','+f(y+R+4)+' V'+f(y+R+13)}));
    g.appendChild(svg('image',{href:w.star,x:f(x-R),y:f(y-R),width:2*R,height:2*R,'clip-path':'url(#round)',preserveAspectRatio:'xMidYMid slice'}));
    g.appendChild(svg('circle',{class:'ring',cx:f(x),cy:f(y),r:R}));
    s.appendChild(g);
    const star={w:w,g:g,x:x,y:y,R:R,ok:true};let wasLit=false;
    g.addEventListener('pointerdown',ev=>{wasLit=(arm.lit===i)||ev.pointerType!=='touch';});
    g.addEventListener('pointerenter',ev=>{if(ev.pointerType!=='touch')light(i);});
    g.addEventListener('pointerleave',ev=>{if(ev.pointerType!=='touch'&&document.activeElement!==g)dark(i);});
    g.addEventListener('focus',()=>light(i));
    g.addEventListener('blur',()=>dark(i));
    g.addEventListener('click',()=>{if(!wasLit){light(i);return;}openStar(w);});
    g.addEventListener('keydown',ev=>{
      if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();openStar(w);}
      else if(ev.key==='ArrowRight'||ev.key==='ArrowDown'){ev.preventDefault();step(1);}
      else if(ev.key==='ArrowLeft'||ev.key==='ArrowUp'){ev.preventDefault();step(-1);}
    });
    arm.stars.push(star);
  });
  s.appendChild(leader);   // the leader draws above the stars
  applyFilters();
  /* on a small screen the arm is wider than the window: begin at its bright end */
  const sc=$('armscroll'),k0=scene.clientWidth/AW;
  sc.scrollLeft=arm.stars.length?Math.max(0,arm.stars[0].x*k0-sc.clientWidth/2):0;
  /* and the same stars as a plain list, for small screens */
  const lst=$('arm-list');lst.textContent='';
  ws.forEach(w=>{lst.appendChild(el('li',{},el('a',{href:'#/star/'+w.key+'?arm='+key},[el('img',{src:w.star,alt:'',loading:'lazy',width:56,height:56}),
    el('span',{},[el('span',{class:'lt'},w.title),el('span',{class:'lm'},V.dateShort(w)+' · '+V.STAGE[w.stage])])])));});
}
function openStar(w){location.hash='#/star/'+w.key+'?arm='+arm.key;}
function applyFilters(){
  const st=arm.state;arm.order=[];
  arm.stars.forEach((s,i)=>{
    const w=s.w;s.ok=(!st.sub||w.subs.indexOf(st.sub)>=0)&&(!st.cls||w.cls===st.cls)&&(!st.gen||w.gen===st.gen)&&(!st.stage||w.stage===st.stage);
    s.g.classList.toggle('dim',!s.ok);s.g.setAttribute('tabindex',s.ok?'0':'-1');if(s.ok)arm.order.push(i);
  });
  if(arm.lit!=null&&!arm.stars[arm.lit].ok)dark(arm.lit);
  const n=arm.ws.length,m=arm.order.length;
  $('arm-count').textContent=m===n?plural(n,'star')+' on this arm. The brightest end is the newest finished work.':'Showing '+m+' of '+plural(n,'star')+'. The others are dimmed.';
  $('walk-prev').disabled=$('walk-next').disabled=!m;
  pos();
}
function pos(){const p=arm.lit==null?-1:arm.order.indexOf(arm.lit);$('walk-pos').textContent=p<0?'':(p+1)+' of '+arm.order.length;}
/* a lit star shows its work on a card, joined to it by a leader */
function light(i){
  if(arm.lit===i)return;
  if(arm.lit!=null)arm.stars[arm.lit].g.classList.remove('on');
  arm.lit=i;const s=arm.stars[i],w=s.w,c=arm.card;
  s.g.classList.add('on');
  c.textContent='';
  c.appendChild(el('img',{src:w.star,alt:''}));
  c.appendChild(el('div',{},[el('span',{class:'sc-id'},w.id),el('span',{class:'sc-t'},w.title),
    el('span',{class:'sc-m'},V.dateShort(w)+(V.CLS[w.cls]?' · '+V.CLS[w.cls]:'')),
    el('span',{class:'sc-o'},'Select the star to open')]));
  c.classList.add('on');
  /* the card goes wherever round the star it hides the fewest other stars and stays in the picture */
  const k=($('armscene').clientWidth||AW)/AW,cw=(c.offsetWidth+4)/k,ch=(c.offsetHeight+4)/k,g=s.R+34,d=g*.75;
  const spots=[[s.x+g,s.y-ch/2],[s.x-g-cw,s.y-ch/2],[s.x-cw/2,s.y-g-ch],[s.x-cw/2,s.y+g],[s.x+d,s.y-d-ch],[s.x-d-cw,s.y-d-ch],[s.x+d,s.y+d],[s.x-d-cw,s.y+d]];
  let best=spots[0],bs=1e9;
  spots.forEach((q,qi)=>{
    let sc=qi*.5;
    if(q[0]<4||q[1]<4||q[0]+cw>AW-4||q[1]+ch>AH-4)sc+=1000;
    arm.stars.forEach((o,oi)=>{if(oi!==i&&o.ok&&o.x>q[0]-o.R&&o.x<q[0]+cw+o.R&&o.y>q[1]-o.R&&o.y<q[1]+ch+o.R)sc+=10;});
    if(sc<bs){bs=sc;best=q;}
  });
  const qx=Math.max(best[0],Math.min(best[0]+cw,s.x)),qy=Math.max(best[1],Math.min(best[1]+ch,s.y));
  let ux=qx-s.x,uy=qy-s.y;const ul=Math.hypot(ux,uy)||1;ux/=ul;uy/=ul;
  arm.leader.setAttribute('d','M'+f(s.x+ux*(s.R+4))+','+f(s.y+uy*(s.R+4))+' L'+f(qx)+','+f(qy));
  arm.leader.classList.add('on');
  c.style.left=(best[0]/AW*100)+'%';c.style.top=(best[1]/AH*100)+'%';
  pos();
}
function dark(i){
  if(arm.lit!==i)return;
  arm.stars[i].g.classList.remove('on');arm.lit=null;arm.leader.classList.remove('on');arm.card.classList.remove('on');pos();
}
/* walk the arm one star at a time */
function step(d){
  if(!arm.order.length)return;
  let p=arm.lit==null?(d>0?-1:arm.order.length):arm.order.indexOf(arm.lit);
  p=Math.max(0,Math.min(arm.order.length-1,p+d));
  const s=arm.stars[arm.order[p]],sc=$('armscroll'),scene=$('armscene');
  s.g.focus({preventScroll:true});
  const k=scene.clientWidth/AW;
  if(scene.clientWidth>sc.clientWidth+4)sc.scrollTo({left:Math.max(0,s.x*k-sc.clientWidth/2),behavior:reduce?'auto':'smooth'});
  const r=scene.getBoundingClientRect();
  if(r.top<0||r.bottom>innerHeight)scene.scrollIntoView({block:'nearest',behavior:reduce?'auto':'smooth'});
}

/* ───────── ONE WORK: A FLOWER WITHIN A FLOWER ───────── */
let star=null;
function showStar(key,q){
  const w=V.byKey[key];
  if(!w){location.hash='';return;}
  show('star');
  let armKey=q.get('arm');
  if(!armKey||w.arms.indexOf(armKey)<0)armKey=(arm&&w.arms.indexOf(arm.key)>=0)?arm.key:w.arms[0];
  const secs=V.sections(w);
  let sel=q.get('p');if(!secs.some(s=>s.id===sel))sel='work';
  document.title=w.title+' · Chrysanthemum Vault';
  const same=star&&star.w===w&&star.armKey===armKey;
  star={w:w,armKey:armKey,secs:secs,sel:sel};
  $('star-back').textContent='← The '+T[armKey].name+' arm';$('star-back').href='#/arm/'+armKey;
  $('star-id').textContent=w.id;$('star-title').textContent=w.title;
  $('star-sub').textContent=[w.date||(w.wip?'':'Undated'),V.CLS[w.cls],w.status].filter(Boolean).join(' · ');
  $('star-gallery').href='gallery.html#/object/'+w.key;
  /* neighbours on this arm, in the order the arm is walked */
  const list=(arm&&arm.key===armKey&&arm.order.length)?arm.order.map(i=>arm.stars[i].w):V.inArm(armKey);
  const at=list.indexOf(w),prev=at>0?list[at-1]:null,next=at>=0&&at<list.length-1?list[at+1]:null;
  setNav($('star-prev'),prev,armKey);setNav($('star-next'),next,armKey);
  buildFlower();
  const tabs=$('star-tabs');tabs.textContent='';
  secs.forEach(s=>{const b=el('button',{type:'button',class:'chip','aria-pressed':String(s.id===sel)},s.name);b.addEventListener('click',()=>pick(s.id,true));tabs.appendChild(b);});
  renderPanel();
  if(!same)window.scrollTo(0,0);
}
function setNav(a,w,armKey){
  if(w){a.href='#/star/'+w.key+'?arm='+armKey;a.removeAttribute('aria-disabled');a.classList.remove('off');}
  else{a.removeAttribute('href');a.setAttribute('aria-disabled','true');a.classList.add('off');}
}
function buildFlower(){
  const w=star.w,secs=star.secs,host=$('star-flower');host.textContent='';
  const tight=matchMedia('(max-width:700px)').matches;   // with no room for the names, the flower fills its box
  const s=svg('svg',{class:'wflower',viewBox:tight?'205 53 390 390':'0 0 800 496',role:'group','aria-label':'The parts of this work, one petal each'});
  const cx=400,cy=248,r0=52,r1=176;
  s.appendChild(svg('defs',{},svg('clipPath',{id:'core'},svg('circle',{cx:cx,cy:cy,r:44}))));
  secs.forEach((sec,k)=>{
    const a=-Math.PI/2+k*2*Math.PI/secs.length,dx=Math.cos(a),dy=Math.sin(a),nx=-dy,ny=dx,wd=76;
    const B=[cx+dx*r0,cy+dy*r0],P=[cx+dx*r1,cy+dy*r1],m=[cx+dx*(r0+r1)*.5,cy+dy*(r0+r1)*.5];
    const d='M'+f(B[0])+','+f(B[1])+' Q'+f(m[0]+nx*wd)+','+f(m[1]+ny*wd)+' '+f(P[0])+','+f(P[1])+' Q'+f(m[0]-nx*wd)+','+f(m[1]-ny*wd)+' '+f(B[0])+','+f(B[1])+' Z';
    const g=svg('g',{class:'wp'+(sec.id===star.sel?' on':''),tabindex:'0',role:'button','aria-label':sec.title,'aria-pressed':String(sec.id===star.sel),'data-sec':sec.id});
    g.appendChild(svg('path',{class:'pshape',d:d}));
    g.appendChild(svg('path',{class:'prib',d:'M'+f(B[0])+','+f(B[1])+' L'+f(P[0])+','+f(P[1])}));
    const E=[cx+dx*(r1+24),cy+dy*(r1+24)],side=dx>.25?1:dx<-.25?-1:0;
    if(side){
      g.appendChild(svg('path',{class:'plead',d:'M'+f(P[0])+','+f(P[1])+' L'+f(E[0])+','+f(E[1])+' L'+f(E[0]+side*22)+','+f(E[1])}));
      g.appendChild(svg('text',{x:f(E[0]+side*30),y:f(E[1]+7),'text-anchor':side>0?'start':'end'},sec.name));
    }else{
      g.appendChild(svg('path',{class:'plead',d:'M'+f(P[0])+','+f(P[1])+' L'+f(E[0])+','+f(E[1])}));
      g.appendChild(svg('text',{x:f(E[0]),y:f(E[1]+(dy<0?-10:26)),'text-anchor':'middle'},sec.name));
    }
    g.addEventListener('click',()=>pick(sec.id,true));
    g.addEventListener('keydown',ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();pick(sec.id,true);}});
    s.appendChild(g);
  });
  /* the heart of the flower is the work itself, inside a ring of small teeth */
  let teeth='';
  for(let j=0;j<30;j++){const a0=j*2*Math.PI/30,a1=a0+Math.PI/30,a2=a0+2*Math.PI/30;
    teeth+='M'+f(cx+48*Math.cos(a0))+','+f(cy+48*Math.sin(a0))+' L'+f(cx+56*Math.cos(a1))+','+f(cy+56*Math.sin(a1))+' L'+f(cx+48*Math.cos(a2))+','+f(cy+48*Math.sin(a2))+' Z ';}
  s.appendChild(svg('path',{class:'wcore-tooth',d:teeth}));
  s.appendChild(svg('circle',{cx:cx,cy:cy,r:46,fill:'#08090d'}));
  s.appendChild(svg('image',{href:w.star,x:cx-44,y:cy-44,width:88,height:88,'clip-path':'url(#core)',preserveAspectRatio:'xMidYMid slice'}));
  s.appendChild(svg('circle',{class:'wcore-ring',cx:cx,cy:cy,r:46}));
  host.appendChild(s);
}
function renderPanel(){
  const sec=star.secs.filter(s=>s.id===star.sel)[0],p=$('star-panel');p.textContent='';
  p.appendChild(el('h2',{},sec.title));
  p.appendChild(V.section(star.w,sec.id,k=>'#/arm/'+k));
}
function pick(id,scroll){
  star.sel=id;
  $('star-flower').querySelectorAll('.wp').forEach(g=>{const on=g.getAttribute('data-sec')===id;g.classList.toggle('on',on);g.setAttribute('aria-pressed',String(on));});
  $('star-tabs').querySelectorAll('.chip').forEach((b,i)=>b.setAttribute('aria-pressed',String(star.secs[i].id===id)));
  history.replaceState(null,'','#/star/'+star.w.key+'?arm='+star.armKey+(id!=='work'?'&p='+id:''));
  renderPanel();
  if(scroll){const r=$('star-panel').getBoundingClientRect();if(r.top>innerHeight*.72)$('star-panel').scrollIntoView({block:'start',behavior:reduce?'auto':'smooth'});}
}

/* ───────── ROUTES ───────── */
function route(){
  const h=location.hash.replace(/^#\/?/,''),cut=h.indexOf('?'),path=(cut<0?h:h.slice(0,cut)).split('/').filter(Boolean).map(decodeURIComponent),q=new URLSearchParams(cut<0?'':h.slice(cut+1));
  const was=current;
  if(path[0]==='arm'&&path[1])showArm(path[1]);
  else if(path[0]==='star'&&path[1])showStar(path[1],q);
  else showHome();
  if(was&&was!==current){
    window.scrollTo(0,0);
    const h1=views[current].querySelector('h1');
    if(h1&&!views[current].contains(document.activeElement))h1.focus({preventScroll:true});
  }
}
$('walk-prev').addEventListener('click',()=>step(-1));
$('walk-next').addEventListener('click',()=>step(1));
buildHome();
addEventListener('hashchange',route);
route();
})();
