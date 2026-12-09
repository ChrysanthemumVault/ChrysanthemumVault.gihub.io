/* Chrysanthemum Vault: the galaxy.
   The bloom is the way in. Twelve of its long outer florets carry a theme's name on a fine
   gold leader. Choosing one opens that arm: a wide field of dust with a bright point for each
   work, its catalogue number and title hung from an elbow line. Choosing a star flares like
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
   its parts and its themes. The names sit on an oval drawn round the flower, each as near its
   own floret's tip as it can be while leaving its neighbours room, and travel round with the
   flower as it turns. Resting on a name stops the turning and lights its petal.
   With opt.lens, one place on the oval (its right-hand side) works as a lens: a name grows as
   the turning carries it in, and settles back to its usual size as it leaves. Every name can
   be chosen wherever it is; the lens only makes the one passing through easier to read. */
const LENS_AT=0,LENS_REACH=.62,LENS_MAX=1.45;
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
      const e={d:d,floret:picks[i],btn:btn,idx:i,w:150,h:60,s:1,W:150,H:60,p:[0,0],psi:0,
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
  function measure(){ents.forEach(e=>{if(e.btn.offsetWidth){e.w=e.btn.offsetWidth/e.s;e.h=e.btn.offsetHeight/e.s;}});layout(bloom);}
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
    /* the lens swells a name no further than the room beside the oval allows */
    const lens=opt.lens&&!reduce&&!narrow(),room=stage.clientWidth/2-rx-8;
    for(i=0;i<n;i++){
      e=ents[i];e.p=api.tip(e.floret);e.psi=Math.atan2((e.p[1]-c[1])/ry,(e.p[0]-c[0])/rx);
      let d=Math.abs(e.psi-LENS_AT)%TAU;d=Math.min(d,TAU-d);
      const top=lens?Math.max(1,Math.min(LENS_MAX,room/Math.max(e.w,1))):1,t=Math.max(0,1-d/LENS_REACH),s=1+(top-1)*t*t*(3-2*t);
      if(Math.abs(s-e.s)>.002){e.s=s;e.btn.style.setProperty('--z',s.toFixed(3));}
      e.W=e.w*e.s;e.H=e.h*e.s;
    }
    const ord=ents.slice().sort((a,b)=>a.psi-b.psi);
    for(it=0;n>1&&it<14;it++){
      for(i=0;i<n;i++){
        const a=ord[i],b=ord[(i+1)%n],gap=b.psi-a.psi+(i===n-1?TAU:0),mid=a.psi+gap/2;
        const sn=Math.abs(Math.sin(mid)),cn=Math.abs(Math.cos(mid));
        const arc=1.08*Math.min(((a.W+b.W)/2+18)/Math.max(sn,.05),((a.H+b.H)/2+10)/Math.max(cn,.05));
        const need=arc/Math.hypot(rx*Math.sin(mid),ry*Math.cos(mid));
        if(gap<need){const d=(need-gap)/2;a.psi-=d;b.psi+=d;}
      }
    }
    /* that pass works from sizes alone. This one looks at where each name will really sit, and
       parts any two neighbours that still touch by as much as they overlap, so the names never
       cross however the flower has turned. */
    const seat=e=>{const dx=Math.cos(e.psi),dy=Math.sin(e.psi);
      return [c[0]+rx*dx+Math.sign(dx)*Math.pow(Math.abs(dx),.6)*(e.W/2+6)-e.W/2,c[1]+ry*dy+Math.sign(dy)*Math.pow(Math.abs(dy),.6)*(e.H/2+4)-e.H/2];};
    for(it=0;n>1&&it<40;it++){
      let moved=false;
      for(i=0;i<n;i++){
        const a=ord[i],b=ord[(i+1)%n],gap=b.psi-a.psi+(i===n-1?TAU:0);
        if(gap>Math.PI)continue;                         // they face each other across the flower
        const A=seat(a),B=seat(b);
        const px=Math.min(A[0]+a.W,B[0]+b.W)-Math.max(A[0],B[0])+12,py=Math.min(A[1]+a.H,B[1]+b.H)-Math.max(A[1],B[1])+8;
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
      e.path.setAttribute('d','M'+f(p[0])+','+f(p[1])+' L'+f(ax-26*Math.tanh(dx*2.6))+','+f(ay)+' L'+f(ax)+','+f(ay));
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
    ents.forEach(e=>{const on=e.d.id===id;e.btn.classList.toggle('sel',on);e.ray.classList.toggle('sel',on);if(on)marked=e;});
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
    ul.appendChild(el('li',{},el('a',{href:'#/arm/'+t.key},[el('span',{class:'n'},t.num?String(t.num):'·'),el('span',{class:'t'},t.name),el('span',{class:'c'},plural(V.inArm(t.key).length,'work'))])));
  });
  if(!window.ChrysanthemumBloom){stage.hidden=true;$('caption').hidden=true;return;}
  home=labelled(stage,{lens:true,mount:{startAt:29,replay:$('replay')},tapFirst:true,onActive:e=>{
    $('cap-name').textContent=e?e.d.name:'Choose an arm';
    $('cap-count').textContent=e?e.d.count:'Touch a star on the flower, or use the list below.';
    $('cap-enter').hidden=!e;
  }});
  window.vaultBloom=home.bloom;
  home.set(V.themes.map(t=>{const n=V.inArm(t.key).length;
    return {id:t.key,name:t.name,sub:(t.num?t.num+' · ':'')+plural(n,'work'),count:plural(n,'work'),say:t.name+', '+plural(n,'work')+'. Travel down this arm.',choose:enter};}));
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

/* ───────── ONE ARM: A FIELD OF DUST AND BRIGHT POINTS ───────── */
function rng(seed){let s=0;for(let i=0;i<seed.length;i++)s=(s*31+seed.charCodeAt(i))>>>0;s=s||7;
  return function(){s=(s+0x6D2B79F5)>>>0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return ((t^(t>>>14))>>>0)/4294967296;};}
let arm=null;     // the arm now shown: its key, works, filters, stars and where the page was scrolled
function showArm(key){
  if(!T[key]||!V.inArm(key).length){location.hash='';return;}
  show('arm');
  const t=T[key];document.title=t.name.replace(' ',' ')+' · Chrysanthemum Vault';
  if(arm&&arm.key===key&&arm.width===$('armfield').clientWidth){applyFilters();return;}   // coming back: nothing is rebuilt
  const ws=V.inArm(key),keep=(arm&&arm.key===key)?arm.state:null;
  arm={key:key,ws:ws,state:keep||{sub:'',cls:'',gen:'',stage:''},stars:[],lit:null,order:[],scrollY:0,width:0,left:null};
  $('arm-num').textContent=t.num?'Arm '+t.num:'An arm of its own';
  $('arm-name').textContent=t.name;
  $('arm-lede').textContent=key==='OTHER'
    ?'Portraits and pieces that belong to no single theme.'
    :'Every work that belongs to this theme. A work with a second theme shines on both arms.';
  $('arm-gallery').href='gallery.html#/?theme='+key;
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
/* The field. The arm is a broad lane of dust that winds down the page; the works are bright
   points spaced evenly along it. Each point's name hangs from an elbow line: the line, the
   catalogue number under it, the title under that. Names are set wherever round their point
   they collide with nothing; if the field is too crowded for that it is made longer. */
function buildField(){
  const host=$('armfield'),ws=arm.ws,n=ws.length,W=host.clientWidth,small=W<640,key=arm.key;
  arm.width=W;arm.stars=[];arm.lit=null;
  host.textContent='';host.classList.remove('leaving');
  const labW=small?W-92:214;
  const labs=ws.map(w=>{
    const a=el('a',{class:'slab',href:'#/star/'+w.key+'?arm='+key,style:'max-width:'+labW+'px;visibility:hidden',
      'aria-label':w.id+', '+w.title+', '+V.dateShort(w)+', '+V.STAGE[w.stage].toLowerCase()+'. Open this work.'},
      [el('span',{class:'sid'},w.id),el('span',{class:'stt'},w.title)]);
    host.appendChild(a);return a;
  });
  const size=labs.map(a=>[a.offsetWidth+4,a.offsetHeight+2]);
  const top=small?70:96,bot=small?70:90,A=small?Math.min(54,W*.15):W*.3,lam=small?150:640;
  let H=small?top+bot+n*76:Math.max(560,top+bot+n*46),best=null;
  for(let grow=0;grow<7;grow++){
    const lay=layoutField(W,H,n,size,small,top,bot,A,lam,key);
    if(!best||lay.clash<best.clash)best=lay;
    if(!lay.clash)break;
    H=Math.round(H*1.13);
  }
  H=best.H;
  host.style.height=H+'px';
  /* two layers of dust, drawn once; they drift a little against each other */
  ['a','b'].forEach((cls,li)=>{
    const k=Math.min(window.devicePixelRatio||1,W*H>1400000?1:1.5);
    const cv=el('canvas',{class:'dust '+cls,width:Math.round(W*k),height:Math.round(H*k),'aria-hidden':'true'});
    host.insertBefore(cv,host.firstChild);
    const c=cv.getContext('2d'),r=rng(key+cls);c.scale(k,k);
    const dots=Math.round(W*H/(small?470:640)),sig=small?62:Math.max(110,W*.13);
    if(!li){
      /* a glow where the arm leaves the flower, and a faint haze along the lane */
      const gx=best.at(top),g=c.createRadialGradient(gx,30,0,gx,30,Math.max(300,W*.42));
      g.addColorStop(0,'rgba(255,236,176,.13)');g.addColorStop(.4,'rgba(201,161,51,.045)');g.addColorStop(1,'rgba(201,161,51,0)');c.fillStyle=g;c.fillRect(0,0,W,H);
      for(let y=0;y<H;y+=sig*.55){
        const hx=best.at(y),hr=sig*(1.5+.5*r()),hg=c.createRadialGradient(hx,y,0,hx,y,hr);
        hg.addColorStop(0,'rgba(214,176,96,.05)');hg.addColorStop(1,'rgba(214,176,96,0)');c.fillStyle=hg;c.fillRect(hx-hr,y-hr,2*hr,2*hr);
      }
    }
    for(let i=0;i<dots;i++){
      const y=r()*H,wide=r()<.16,p=best.at(y),x=wide?r()*W:p+(r()+r()+r()-1.5)*sig*1.25;
      const a=(wide?.10+.25*r():.16+.5*r())*(1-.25*y/H),z=.45+r()*(wide?.7:1.15);
      c.fillStyle=r()<.28?'rgba(255,240,200,'+a+')':'rgba(214,166,70,'+a+')';c.fillRect(x-z,y-z,2*z,2*z);
    }
  });
  const s=svg('svg',{viewBox:'0 0 '+W+' '+H,'aria-hidden':'true'});
  s.appendChild(svg('defs',{},svg('radialGradient',{id:'pt-halo'},[svg('stop',{offset:0,'stop-color':'#fff3cf','stop-opacity':.55}),svg('stop',{offset:.35,'stop-color':'#e8c97a','stop-opacity':.16}),svg('stop',{offset:1,'stop-color':'#e8c97a','stop-opacity':0})])));
  host.insertBefore(s,labs[0]);
  ws.forEach((w,i)=>{
    const P=best.pts[i],L=best.labs[i],a=labs[i],lw=size[i][0],x1=L.dir>0?L.x:L.x+lw,x2=L.dir>0?L.x+lw:L.x;
    const lead=svg('path',{class:'lead2',d:'M'+f(P[0])+','+f(P[1])+' L'+f(x1)+','+f(L.y)+' L'+f(x2)+','+f(L.y),style:'--i:'+Math.min(i,26)});
    lead.style.setProperty('--len',f(Math.hypot(x1-P[0],L.y-P[1])+lw+2));
    const r=w.stage==='arc'?2.1:2.9,ray=w.stage==='arc'?7:11;
    const g=svg('g',{class:'pt '+w.stage,style:'--i:'+Math.min(i,26)+';--tw:'+f(hash01(w.key,3)*4)+'s'},[
      svg('circle',{class:'halo',cx:f(P[0]),cy:f(P[1]),r:w.stage==='arc'?11:17,fill:'url(#pt-halo)'}),
      svg('path',{class:'ray',d:'M'+f(P[0]-ray)+','+f(P[1])+' H'+f(P[0]+ray)+' M'+f(P[0])+','+f(P[1]-ray)+' V'+f(P[1]+ray)}),
      svg('circle',{class:'core',cx:f(P[0]),cy:f(P[1]),r:r})]);
    const hit=svg('circle',{class:'pthit',cx:f(P[0]),cy:f(P[1]),r:19});
    s.appendChild(lead);s.appendChild(g);s.appendChild(hit);
    a.style.left=f(L.x)+'px';a.style.top=f(L.y)+'px';a.style.width=f(lw)+'px';a.style.visibility='';
    a.style.setProperty('--i',Math.min(i,26));
    if(L.dir<0)a.classList.add('left');
    a.classList.add(w.stage);
    const star={w:w,a:a,g:g,lead:lead,hit:hit,x:P[0],y:P[1],ok:true};
    /* the pointer only brightens a star; the star being walked to is the one with the focus */
    const hov=yes=>{g.classList.toggle('hov',yes);lead.classList.toggle('hov',yes);a.classList.toggle('hov',yes);};
    a.addEventListener('pointerenter',()=>hov(true));a.addEventListener('pointerleave',()=>hov(false));
    hit.addEventListener('pointerenter',()=>hov(true));hit.addEventListener('pointerleave',()=>hov(false));
    a.addEventListener('focus',()=>light(i));a.addEventListener('blur',()=>dark(i));
    hit.addEventListener('click',()=>travel(star));
    a.addEventListener('click',ev=>{if(ev.metaKey||ev.ctrlKey||ev.shiftKey||ev.button)return;ev.preventDefault();travel(star);});
    a.addEventListener('keydown',ev=>{
      if(ev.key==='ArrowRight'||ev.key==='ArrowDown'){ev.preventDefault();step(1);}
      else if(ev.key==='ArrowLeft'||ev.key==='ArrowUp'){ev.preventDefault();step(-1);}
    });
    arm.stars.push(star);
  });
  /* once the stars have arrived they stay: coming back to the arm does not replay their entrance */
  setTimeout(()=>{if(arm&&arm.key===key)host.classList.add('still');},Math.min(n,26)*42+1300);
}
function layoutField(W,H,n,size,small,top,bot,A,lam,key){
  /* a small screen has room for one name beside each point: the points step down the left of
     the field, each with its name to the right, spaced by how tall that name is */
  if(small){
    const pts=[],labs=[];let y=top;
    for(let i=0;i<n;i++){
      const x=34+(i%2?16:0),py=y+22,lx=x+26,ly=py-20;
      pts.push([x,py]);labs.push({x:lx,y:ly,dir:1,rect:[lx-3,ly-6,lx+size[i][0]+3,ly+size[i][1]+3],sc:0});
      y+=Math.max(68,size[i][1]+26);
    }
    return {H:y+bot-20,pts:pts,labs:labs,clash:0,at:yy=>W*.3+22*Math.sin(yy/110)};
  }
  const at=y=>W/2-A*Math.cos(2*Math.PI*(y-top)/lam),M=Math.max(200,Math.round((H-top-bot)/2));
  const ys=[],cum=[0];
  for(let i=0;i<=M;i++){ys.push(top+(H-top-bot)*i/M);if(i)cum.push(cum[i-1]+Math.hypot(at(ys[i])-at(ys[i-1]),ys[i]-ys[i-1]));}
  const pts=[];let j=1;
  for(let i=0;i<n;i++){
    const target=cum[M]*(i+.5)/n;while(j<M&&cum[j]<target)j++;
    const y=ys[j],x=at(y),t0=at(ys[Math.max(0,j-2)]),t1=at(ys[Math.min(M,j+2)]),dy=ys[Math.min(M,j+2)]-ys[Math.max(0,j-2)];
    let tx=t1-t0,ty=dy;const l=Math.hypot(tx,ty)||1;tx/=l;ty/=l;
    const off=(hash01(key,i*7+1)-.5)*56;
    pts.push([Math.max(22,Math.min(W-22,x-ty*off)),y+tx*off]);
  }
  /* places a name may take round its point: [across, down, which way it runs] */
  const near=[[28,-24,1],[28,26,1],[-28,-24,-1],[-28,26,-1],[40,-58,1],[40,60,1],[-40,-58,-1],[-40,60,-1],[64,-4,1],[-64,-4,-1],[56,-92,1],[56,94,1],[-56,-92,-1],[-56,94,-1]];
  const labs=new Array(n).fill(null);
  const hits=(a,b)=>a[0]<b[2]&&b[0]<a[2]&&a[1]<b[3]&&b[1]<a[3];
  function rectOf(i,c){const lw=size[i][0],lh=size[i][1],x=c[2]>0?pts[i][0]+c[0]:pts[i][0]+c[0]-lw,y=pts[i][1]+c[1];return [x-3,y-6,x+lw+3,y+lh+3];}
  function score(i,c,ci){
    const R=rectOf(i,c);let sc=ci*.4;
    if(R[0]<6||R[2]>W-6||R[1]<8||R[3]>H-8)sc+=1000;
    for(let k=0;k<n;k++){
      if(k!==i&&hits(R,[pts[k][0]-15,pts[k][1]-15,pts[k][0]+15,pts[k][1]+15]))sc+=60;
      if(k!==i&&labs[k]&&hits(R,labs[k].rect))sc+=100;
    }
    return sc;
  }
  for(let pass=0;pass<3;pass++){
    for(let i=0;i<n;i++){
      if(pass&&labs[i].sc<50)continue;
      let bc=0,bs=1e9;
      labs[i]=null;
      near.forEach((c,ci)=>{const sc=score(i,c,ci);if(sc<bs){bs=sc;bc=ci;}});
      const c=near[bc],R=rectOf(i,c);
      labs[i]={x:R[0]+3,y:R[1]+6,dir:c[2],rect:R,sc:bs};
    }
  }
  let clash=0;labs.forEach(L=>{if(L.sc>=50)clash++;});
  return {H:H,pts:pts,labs:labs,clash:clash,at:at};
}
function light(i){
  if(arm.lit===i)return;
  if(arm.lit!=null)dark(arm.lit);
  arm.lit=i;const s=arm.stars[i];
  s.g.classList.add('on');s.lead.classList.add('on');s.a.classList.add('on');pos();
}
function dark(i){
  if(arm.lit!==i)return;
  const s=arm.stars[i];s.g.classList.remove('on');s.lead.classList.remove('on');s.a.classList.remove('on');arm.lit=null;pos();
}
/* choosing a star: the field rushes toward it and the point flares, as the opening does */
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
    [s.g,s.lead,s.a,s.hit].forEach(x=>x.classList.toggle('dim',!s.ok));
    s.a.setAttribute('tabindex',s.ok?'0':'-1');if(s.ok)arm.order.push(i);
  });
  if(arm.lit!=null&&!arm.stars[arm.lit].ok)dark(arm.lit);
  const n=arm.ws.length,m=arm.order.length;
  $('arm-count').textContent=m===n?plural(n,'star')+' on this arm. It begins with the newest finished work.':'Showing '+m+' of '+plural(n,'star')+'. The others are dimmed.';
  $('walk-prev').disabled=$('walk-next').disabled=!m;
  pos();
}
function pos(){const p=arm.lit==null?-1:arm.order.indexOf(arm.lit);$('walk-pos').textContent=p<0?'':(p+1)+' of '+arm.order.length;}
/* walk the arm one star at a time */
function step(d){
  if(!arm.order.length)return;
  let p=arm.lit==null?(d>0?-1:arm.order.length):arm.order.indexOf(arm.lit);
  p=Math.max(0,Math.min(arm.order.length-1,p+d));
  const s=arm.stars[arm.order[p]];
  s.a.focus({preventScroll:true});
  const r=s.a.getBoundingClientRect();
  if(r.top<90||r.bottom>innerHeight-110)window.scrollTo({top:window.scrollY+r.top-innerHeight*.42,behavior:reduce?'auto':'smooth'});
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
      .concat(w.arms.map(a=>({id:'arm-'+a,name:T[a].name,sub:(T[a].num?T[a].num+' · ':'')+'to this arm',say:'The '+T[a].name+' arm. Travel to it.',choose:()=>{location.hash='#/arm/'+a;}}))));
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
      const s=arm.stars.filter(x=>x.w===arm.left)[0];if(s&&s.ok)s.a.focus({preventScroll:true});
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
