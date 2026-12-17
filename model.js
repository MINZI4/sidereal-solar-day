(()=>{
'use strict';
const $=id=>document.getElementById(id), canvas=$('scene'), c=canvas.getContext('2d'), spheres=makeSpheres();
const {day,year,sid,ta:TAU,deg,close,scale,state}=dayMotion(),sky=skyViews(spheres);
const all=selector=>[...document.querySelectorAll(selector)];
const tx=s=>window.i18n?window.i18n.text(s):s;
const set=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
const pressed=(el,v)=>{if(el.getAttribute('aria-pressed')!==String(v))el.setAttribute('aria-pressed',v)};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mint='#83ffea',gold='#ffce70',red='#ff8181',blue='#bcbcff';
let mode='single',factor=1,days=30,solarBasis=false,axis=scale(1),seconds=sid;
let speed=1,playing=false,last=0,hold=0,frame=0,ready=false,ground=false;
const opts={ghost:true,labels:true,guides:true,traces:true,magnify:true,stretch:true,strip:true,lock:false,fps:false,displace:true,atmosphere:true,clocks:true};
const defaults={yaw:-.17,elev:.92,zoom:1,x:0,y:0,target:'orbit'},cam={...defaults};
let clean=false;
let targets=[],journey=null,descent=0,heading=0,pitch=0,selected='',segments=[];
const travelTo=on=>{
  if(ground===on&&!journey)return;
  interrupt();expandPole(false);layers(false);
  const now=performance.now(),from=descent,to=Number(on);
  const angle=-Math.PI/2-seconds/sid*TAU-cam.yaw;
  journey={from,to,now,ms:reducedMotion.matches?0:Math.abs(to-from)*1120,
    yaw:journey?.yaw??Math.atan2(Math.sin(angle),Math.cos(angle))};
  if(on&&!ground){heading=0;pitch=0}
  draw();
};
function travelFrame(now){
  const {from,to,ms,now:start}=journey;
  const t=ms?clamp((now-start)/ms,0,1):1;
  descent=from+(to-from)*(t*t*(3-2*t));
  if(t===1){ground=!!to;journey=null;last=0}
  dirty=true;
}
const wideOrbit=()=>mode==='multi'||mode==='free';
function line(points,color,width=1,dash=[]){
  c.beginPath();for(const p of points)c.lineTo(p[0],p[1]);
  c.strokeStyle=color;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);
}
function disk([x,y],r,color){
  c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=color;c.fill();
}
function arrow(points,color,width=2){
  line(points,color,width);
  const a=points.at(-1),b=points.at(-2),phi=Math.atan2(a[1]-b[1],a[0]-b[0]);
  line([-.48,.48].flatMap(d=>[[a[0]-9*Math.cos(phi+d),a[1]-9*Math.sin(phi+d)],a]),color,width);
}
function sample(fn,a,b,n=70){return Array.from({length:n+1},(_,i)=>fn(a+(b-a)*i/n))}

function model(s){
  const {ghost,guides,stretch}=opts;
  const showText=opts.labels&&!clean,traces=opts.traces&&!clean,magnify=opts.magnify&&!clean;
  const multi=wideOrbit();
  const {turn,a,sweep}=s;
  const approach=journey?Math.min(1,descent*1.55):0;
  const yaw=cam.yaw+(journey?.yaw||0)*approach;
  const elev=cam.elev*(1-approach),zoom=cam.zoom;
  const tilt=Math.sin(elev),cos=Math.cos(yaw),sin=Math.sin(yaw);
  const w=canvas.clientWidth,h=canvas.clientHeight,small=w<530;
  if(!w||!h)return;
  const gain=opts.displace&&!clean&&!multi&&factor&&ghost?32/Math.abs(factor):1;
  $('offsetToggle').hidden=ground||multi||!factor||!ghost||closeUp;
  set('offsetToggle',gain>1?tx('位移 ×')+Number(gain.toFixed(1)):tx('原始位移'));
  pressed($('offsetToggle'),gain>1);
  $('lens').hidden=!magnify||ground;
  $('data').hidden=ground||!showText;
  $('legend').hidden=ground||!guides||!showText;
  $('camera').hidden=ground;
  $('ground').hidden=!opts.strip||ground||clean;
  const arrival=$('arrival'),alpha=clamp((descent-.60)/.38,0,1);
  const skyOpts={air:opts.atmosphere,heading,pitch,selected,clean};
  $('lab').classList.toggle('inTransit',!!journey);
  $('skyTools').hidden=!ground||!!journey||clean;
  set('airToggle',opts.atmosphere?tx('大气开'):tx('大气关'));pressed($('airToggle'),opts.atmosphere);
  set('lookHome',heading||pitch?tx('面南复位'):tx('面南'));
  arrival.hidden=!journey||alpha===0;
  if(journey&&alpha>0){
    arrival.style.opacity=alpha;
    sky.surface(arrival,s,true,stretch,skyOpts);
  }
  segments=[];
  if(ground&&!journey){sky.surface(canvas,s,true,stretch,skyOpts);return}
  if(opts.strip&&!ground&&!clean)sky.surface($('horizon'),s,false,false,{...skyOpts,heading:0,pitch:0});
  if(magnify&&!journey){
    const k=sky.pole($('detail'),s,stretch,selected);
    set('scale',k>1.0001?tx('外圈 ×')+Number(k.toFixed(1)):tx('原角度'));
    set('lensNote',k>1.0001?tx('内圈为真实方向，外圈放大红黄线夹角'):tx('内圈保留真实方向，绿色弧线表示本轮相对太阳转角'));
    set('angleName',s.gap<.0005?tx('太阳对齐'):s.gap>=179.9995?tx('午夜夹角'):s.solarOffset<0?tx('正午前夹角'):tx('正午后夹角'));
    set('angle',fmt(s.gap));
  }
  if(closeUp&&magnify){targets=[];return}
  const px=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(w*px)||canvas.height!==Math.round(h*px)){
    canvas.width=Math.round(w*px);canvas.height=Math.round(h*px);
  }
  c.setTransform(px,0,0,px,0,0);c.clearRect(0,0,w,h);
  c.lineCap='round';c.lineJoin='round';
  if(!journey||descent<.55)sky.field(c,w,h,yaw,elev);
  const plane=(x,y,z=0)=>[cos*x-sin*y,-(sin*x+cos*y)*tilt-z*Math.cos(elev)];
  const vec=(t,r)=>plane(Math.cos(t)*r,Math.sin(t)*r);
  const shift=([x,y],[dx,dy])=>[x+dx,y+dy];
  const ER=multi ? .169 : .184,SR=multi ? .262 : .276,ringR=ER*1.53;
  const sun=vec(0,1),path=t=>shift(sun,vec(t,-1));
  // Keep one world scale throughout a rotation. A foreshortened orbit
  // changes its projection, never the size of either sphere.
  const side=w>840||(multi&&w>480),inset=side&&magnify?$('lens').offsetWidth+25:0;
  const left=side?22:14,right=w-inset-16;
  const top=side?(showText?55:20):magnify?(multi?82:Math.min(h*.29,115)):showText?65:18;
  const bottom=h-(small?48:45);
  const span=2*(1+ringR+.028);
  const unit=Math.max(24,multi?Math.min(right-left,bottom-top)/span:
    Math.min((right-left)/1.72,(h-34)/1.7,(bottom-top)/1.08)),k=unit*zoom;
  const pivot=multi?1:.5;
  const base=[(left+right)/2-unit*sun[0]*pivot,(top+bottom)/2-unit*sun[1]*pivot];
  // Natural zoom keeps the orbital overview centred, then eases towards Earth
  // in single-day mode. Explicit focus anchors the chosen body at every zoom.
  const [fe,fs]=cameraWeights(cam);
  const origin=base.map((v,i)=>{
    const middle=i?(top+bottom)/2:(left+right)/2;
    return middle+(i?cam.y:cam.x)+(v-middle)*zoom*(1-fe-fs)-k*(fe*path(a)[i]+fs*sun[i]);
  });
  const relative=(p,[x,y])=>[p[0]+x*k,p[1]+y*k];
  const S=relative(origin,sun),E=relative(origin,path(a)),radius=ER*k;
  if(journey){
    const z=1+(Math.max(w,h)/radius*1.15-1)*descent**3;
    const cx=E[0]+(w*.5-E[0])*approach,cy=E[1]+(h*.5-E[1])*approach;
    const r=radius*z;
    const pv=vec(turn,r);
    if(descent<.54)spheres.solar(c,cx+(S[0]-E[0])*z,cy+(S[1]-E[1])*z,k*SR*z,seconds);
    spheres.earth(c,cx,cy,r,yaw,elev,turn,a);
    c.save();c.globalAlpha=1-alpha;glimpse([cx+pv[0],cy+pv[1]]);c.restore();
    function glimpse(p){disk(p,10,'#ff8d8d50');disk(p,5,red);disk(p,2,'white')}
    return;
  }
  targets=[[E,radius,'earth'],[S,k*SR,'sun']];
  const orb=t=>relative(origin,path(t)),polar=(t,r)=>relative(E,vec(t,r));
  const P=polar(turn,ER),N=relative(E,plane(0,0,ER*1.37));
  targets.unshift([P,7,"observer"]);
  const behind=Math.sin(turn+yaw)*Math.cos(elev)>.015;
  // Only the comparison copy moves. E, the Sun, light and all direction
  // vectors stay in the original geometry, even at large displacement gains.
  const startRef=origin.map((v,i)=>E[i]+(v-E[i])*gain);
  const show=ghost&&factor!==0&&seconds>0,sep=dist(startRef,E);
  const separated=show&&sep>radius*1.88;
  const occupied=[[0,0,small?145:170,small?108:117],[0,h-60,small?97:265,60],[w-167,h-62,167,62],
    [P[0]-8,P[1]-8,16,16],[E[0]-radius*.79,E[1]-radius*.79,radius*1.58,radius*1.58],
    [S[0]-k*SR,S[1]-k*SR,2*k*SR,2*k*SR]];
  if(separated)occupied.push([startRef[0]-radius,startRef[1]-radius,radius*2,radius*2]);
  if(magnify)occupied.push([w-$('lens').offsetWidth-18,0,$('lens').offsetWidth+18,$('lens').offsetHeight+16]);
  function tag(str,p,color,offsets,primary=false){
    if(!showText)return;
    const fs=small?11:primary?14:12;
    c.font=(primary?'bold ':'500 ')+fs+'px "Microsoft YaHei",sans-serif';
    const bw=c.measureText(str).width+16,bh=fs+12;
    let chosen,score=Infinity;
    for(const [ox,oy] of offsets){
      const x=clamp(p[0]+ox-bw/2,5,w-inset-bw-5),y=clamp(p[1]+oy-bh/2,5,h-bh-5);
      let s=Math.abs(x+bw/2-p[0]-ox)+Math.abs(y+bh/2-p[1]-oy);
      for(const [ax,ay,aw,ah] of occupied)if(x<ax+aw+3&&x+bw+3>ax&&y<ay+ah+3&&y+bh+3>ay)s+=500;
      if(s<score){score=s;chosen=[x,y,bw,bh]}
      if(s<.001)break;
    }
    if(score>=500&&!primary)return;
    const [x,y]=chosen;
    const end=[clamp(p[0],x,x+bw),clamp(p[1],y,y+bh)];
    if(dist(end,p)>6)line([p,end],color+'ab',1);
    c.beginPath();c.roundRect(x,y,bw,bh,5);c.fillStyle=primary?'#07272ff0':'#060b13dc';c.fill();
    if(primary){c.strokeStyle='#55ddc593';c.lineWidth=1;c.stroke()}
    c.fillStyle=color;c.textBaseline='middle';c.fillText(str,x+8,y+bh/2+1);occupied.push(chosen);
  }

  const safe=p=>[clamp(p[0],20,w-inset-20),clamp(p[1],20,h-25)];
  const on=p=>p[0]>=6&&p[0]<w-inset-6&&p[1]>=6&&p[1]<h-6;
  const ring=(p,r,col,dash=[])=>line(sample(t=>[p[0]+r*Math.cos(t),p[1]+r*Math.sin(t)],0,TAU,125),col,1.25,dash);
  const glow=(p,color,r)=>{c.save();c.shadowColor=color;c.shadowBlur=r*2;disk(p,r,color);c.restore()};

  // In orthographic projection all rays to the same distant direction are parallel.
  const d=vec(0,1),dn=Math.hypot(...d),dir=d.map(x=>x/(dn||1));
  const project=(p,u)=>shift(p,dir.map(x=>x*u));
  const far=p=>project(p,Math.hypot(w,h)*3);
  function mark(p){
    const u=Math.max(16,radius*1.97);
    for(const n of [u,u+5])arrow([project(p,n-8),project(p,n)],blue,1.5);
  }
  if(factor!==0){
    if(traces){
      line(sample(orb,0,TAU,256),'#70afd68c',1.45,[5,6]);
      if(Math.abs(tilt)>.12)arrow(sample(orb,-.69*Math.sign(factor),-.46*Math.sign(factor),20),'#88b8db',1.8);
      line(sample(orb,0,a,160),'#63dfff40',5);
      line(sample(orb,0,a,160),'#75dcffe0',1.7);
      if(gain===1&&sep>2.48*radius)arrow(sample(orb,a*.39,a*.57,18),'#8adfff',2);
    }
    if(show){
      if(guides){
        if(gain===1)line([origin,S],'#eab56894',1.8,[6,6]);
        if(dn>.05){line([startRef,far(startRef)],blue+'a6',1.4,[5,7]);if(separated)mark(startRef)}
      }
      if(gain>1&&traces&&sep>radius*.7){
        line([startRef,E],'#a7dfff9c',1.6,[3,4]);
        if(sep>radius*2.2)arrow([startRef,startRef.map((x,i)=>x+(E[i]-x)*.52)],'#c4e7ff',1.5);
      }
      if(sep>radius*.55){
        c.save();c.globalAlpha=.47*clamp((sep/radius-.55)/1.1,0,1);
        spheres.earth(c,...startRef,radius,yaw,elev,0,0,'ghost');c.restore();
        if(separated){
        ring(startRef,radius+3,'#a1dcff99',[4,5]);
        const mark0=relative(startRef,vec(0,ER));
        line([startRef,mark0],'#ffafa999',2);disk(mark0,3.5,'#ffb1af');disk(startRef,2.5,'#c6eaff');
        }
      }
    }
  }
  if(guides){
    if(dn>.05){line([E,far(E)],blue,selected==='star'?3:1.8,[6,6]);mark(E);segments.push([E,far(E),'star'])}
    line([E,S],gold,selected==='sun'?3.6:2.1);segments.push([E,S,'sun']);
  }
  const drawSun=()=>spheres.solar(c,...S,SR*k,seconds);
  const sunInFront=-Math.sin(yaw+a)*Math.cos(elev)>0;
  const overlap=dist(S,E)<k*(SR+ER);
  if(!sunInFront||!overlap)drawSun();
  if(guides)line([relative(E,plane(0,0,-ER*1.32)),N],'#9bceedad',1,[4,4]);
  spheres.earth(c,...E,radius,yaw,elev,turn,a);
  if(sunInFront&&overlap){
    c.save();c.globalAlpha=.34;drawSun();c.restore();
  }
  if(show&&(!separated||gain>1)){
    ring(origin,radius+2,'#99dbffb0',[4,5]);
    line([[origin[0]-5,origin[1]],[origin[0]+5,origin[1]]],'#b1dcff',1.5);
    line([[origin[0],origin[1]-5],[origin[0],origin[1]+5]],'#b1dcff',1.5);
  }

  const arc=sample(t=>polar(t,ringR),a,a+sweep,144);
  if(traces){
    line(sample(t=>polar(t,ringR),0,TAU,125),'#9bd4f847',1.2);
    if(Math.abs(tilt)>.14)arrow(sample(t=>polar(t,ER*1.24),turn-1.16,turn-.3,28),red,1.9);
    const inner=sample(t=>polar(t,ringR*.81),a+sweep,a,144);
    c.save();c.beginPath();arc.forEach(p=>c.lineTo(...p));inner.forEach(p=>c.lineTo(...p));c.closePath();
    c.fillStyle='#62ffe72b';c.fill();c.shadowColor=mint;c.shadowBlur=8;line(arc,mint,2.5);c.restore();
    for(let j=1;j<=18&&j*.042<=turn;j++)disk(polar(turn-j*.042,ER),2.5-j*.1,'rgba(255,137,122,'+(.78-j*.04)+')');
    disk(arc[0],3,gold);disk(arc.at(-1),3,red);
  }
  if(guides){
    segments.push([E,polar(turn,ringR),'observer']);
    line([E,polar(a,ringR*1.16)],gold,selected==='sun'?4.4:3);
    line([E,polar(turn,ringR)],red,2.5,behind?[5,4]:[]);
    disk(E,2.8,'white');
  }
  if(selected&&guides){
    const t=selected==='star'?0:selected==='sun'?a:turn;
    const col=selected==='star'?blue:selected==='sun'?gold:red;
    const end=polar(t,ringR*1.25);
    c.save();c.shadowColor=col;c.shadowBlur=9;
    line([E,end],col,3.2,selected==='star'?[5,4]:[]);disk(end,3.4,col);c.restore();
  }
  disk(P,10,'#ffa19538');glow(P,red,5);disk(P,2.4,'white');
  const M=arc[72],v=Math.atan2(M[1]-E[1],M[0]-E[0]);
  const labels=[[0,-30],[0,30],[56,-26],[56,26],[-56,26],[-56,-26]];
  const q=small?46:70;
  const orbitLabel=relative(S,vec(a*.5,-.48));
  const stem=small?18:26;
  const outer=r=>[[0,-r-stem],[0,r+stem],[-r-45,0],[r+45,0],[-r-38,-r*.6],[r+38,r*.6]];
  if(traces&&(on(M)||on(E))){
    tag((w<400?'':w<585?tx('已转 '):tx('相对太阳 '))+s.elapsed.toFixed(3)+'°',safe(M),mint,
    [[q*Math.cos(v),Math.sin(v)*32],
      [small?43:61,3],[small?43:61,14],[-q,0],...labels,[0,-55],[0,55]],true);
  }
  if(show&&on(startRef)&&separated){
    tag(gain>1?tx('起始位置 ×')+Number(gain.toFixed(1)):tx('起始正午'),startRef,'#afdcff',[[radius+45,0],...outer(radius)]);
  }
  if(show&&!separated&&on(origin))tag(tx('起点'),origin,'#acd8ff',[[0,-radius-32],[-radius-29,-17],[0,radius+32]]);
  if((seconds===0||factor===0)&&on(E))tag(factor===0?tx('位置不变'):tx('起始正午'),E,'#afdcff',outer(radius));
  if(show&&!on(startRef)){
    const aim=safe(startRef),dir=Math.atan2(startRef[1]-aim[1],startRef[0]-aim[0]);
    const icon=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(dir*4/Math.PI)+8)%8];
    tag(icon+tx(' 起点'),aim,'#b2e3ff',[[0,0],...labels]);
  }
  if(on(P))tag(behind?tx('观察点 · 背面'):tx('观察点'),P,red,[[0,48],[0,-48],...labels,[-68,42],[68,42]]);
  if(gain===1&&traces&&show&&separated&&a>.42&&w>650&&on(orbitLabel)&&!overlap&&Math.abs(tilt)>.3){
    tag(tx('公转 ')+(a/deg).toFixed(3)+'°',orbitLabel,gold,[[0,0],...labels]);
  }
  if(guides&&dn>.05&&on(E)){
    // Put the direction label near the edge. No finite-distance star in the orbit plane.
    const limit=(p,v,m)=>Math.abs(v)<1e-6?Infinity:((v>0?m-11:11)-p)/v;
    const edge=Math.min(limit(E[0],dir[0],w-inset),limit(E[1],dir[1],h));
    const end=project(E,edge);
    if(edge>radius*1.7){
      arrow([project(E,edge-11),end],blue,1.6);
      tag(tx('恒星方向 ∞'),end,blue,[[-44,25],[-44,-26],[44,-25],[44,26],[-43,66],[-43,-66],[43,66],[43,-66],...labels]);
    }
  }
  if(on(S)&&!overlap)tag(tx('太阳'),S,'#ffdb88',outer(k*SR));
  else if(on(E)&&!overlap)tag(tx('太阳方向'),safe(polar(a,ringR*1.45)),gold,labels);
  if(w>655&&dist(E,N)>radius*.75&&on(N)&&!overlap&&Math.abs(tilt)>.23)tag(tx('北极'),N,'#acd9fa',[[-75,-2],[55,-28],...labels]);
  if(gain===1&&traces&&show&&separated&&!small&&sep>2.65*radius&&on(orb(a*.48)))
    tag(tx('公转'),orb(a*.48),'#99dbff',[[-63,-18],[58,0],...labels]);
}
function clock(s){
  const n=Math.round(s);
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(v=>String(v).padStart(2,'0')).join(':');
}

const duration=t=>{const n=Math.round(t);return (n>=3600?Math.floor(n/3600)+tx(' 时 '):'')+Math.floor(n/60)%60+tx(' 分 ')+n%60+tx(' 秒')};
const stamp=t=>t>=day&&wideOrbit()?Math.floor(Math.round(t)/day)+tx(' 天 ')+clock(Math.round(t)%day):clock(t);
const fmt=x=>Number(x.toFixed(3)).toFixed(3)+'°';
const unitTime=()=>solarBasis?day:sid;
const endTime=()=>mode==='free'?year:mode==='multi'?days*unitTime():axis.end;
let rangeA=0,rangeB=0,expandedTime=false,repeating=false,custom=false;
const normalPos=t=>wideOrbit()?t/endTime()*10000:axis.pos(t);
const bounded=()=>expandedTime||repeating;
const inside=t=>t>=rangeA-1e-6&&t<=rangeB+1e-6;
const progress=()=>expandedTime?(seconds-rangeA)/(rangeB-rangeA)*10000:normalPos(seconds);
function resetRange(){
  expandedTime=repeating=custom=false;
  rangeA=wideOrbit()||!axis.split?0:axis.first;rangeB=endTime();
  updateRange();
}
function updateRange(){
  const split=!expandedTime&&!wideOrbit()&&axis.split;
  $('breakMark').hidden=!split;
  $('abBand').hidden=expandedTime||(!repeating&&!custom);
  $('abBand').style.left=normalPos(rangeA)/100+'%';
  $('abBand').style.right=(100-normalPos(rangeB)/100)+'%';
  $('clearRange').hidden=!custom&&!expandedTime&&!repeating;
  $('limits').hidden=!expandedTime;
  document.querySelector('.stops').hidden=expandedTime;
  const show=t=>mode==='multi'?Math.round(t/unitTime())+tx(' 日'):stamp(t);
  const labels=[show(rangeA),show(rangeB)];
  [...$('limits').children].forEach((v,i)=>v.textContent=labels[i]);
  set('windowBtn',expandedTime?tx('完整时间轴'):custom?tx('展开 A–B'):split?tx('展开末段'):tx('展开选区'));
  $('windowBtn').disabled=!expandedTime&&close(rangeA,0)&&close(rangeB,endTime());
  const ratio=split?axis.first*3/7/(axis.end-axis.first):1;
  set('rangeLabel',expandedTime?tx('等距刻度'):custom?labels.join(' – '):split?tx('金色段 ×')+ratio.toFixed(1):'');
  $('rangeLabel').title=split&&!custom?tx('金色段每秒的显示宽度是前段的 ')+ratio.toFixed(1)+tx(' 倍'):labels.join(' – ');
  $('markA').title=tx('起点 A · ')+labels[0];$('markB').title=tx('终点 B · ')+labels[1];
  pressed($('windowBtn'),expandedTime);pressed($('repeat'),repeating);
  const breakpoint=expandedTime?(wideOrbit()||!axis.split?1:clamp((axis.first-rangeA)/(rangeB-rangeA),0,1)):split?.7:1;
  for(const id of ['dim','ending','mintEnd','goldStart'])$(id).setAttribute('offset',String(breakpoint));
  clearProbe();drawBars();
}
$('windowBtn').onclick=()=>{
  expandedTime=!expandedTime;
  if(expandedTime&&!inside(seconds))go(rangeA);
  updateRange();draw();
};
$('repeat').onclick=()=>{
  repeating=!repeating;
  if(repeating){
    if(!inside(seconds)||close(seconds,rangeB))go(rangeA);
    if(!playing)toggle();
  }
  updateRange();draw();
};
$('clearRange').onclick=()=>{resetRange();draw()};
for(const key of ['A','B'])$('mark'+key).onclick=()=>{
  if(!custom&&!expandedTime){rangeA=0;rangeB=endTime()}
  if(key==='A')rangeA=seconds;else rangeB=seconds;
  custom=true;updateRange();draw();
};
function timeAt(value){
  const v=clamp(Math.round(value),0,10000);
  if(expandedTime){
    const t=rangeA+(rangeB-rangeA)*v/10000;
    return mode==='multi'?Math.round(t/unitTime())*unitTime():t;
  }
  if(mode==='multi')return Math.round(v/10000*days)*unitTime();
  return mode==='free'?v/10000*year:axis.at(v);
}
const index=()=>Math.round(seconds/unitTime());
const eventTimes=['start','midnight','sidereal','solar'];
const cards=['firstCard','nightCard','starCard','sunCard'];
const stops=eventTimes.map(id=>$(id));
let events=[];
// Extra readings stay idle while collapsed.
const study=$('study'),trialRows=all('[data-orbit]').map(row=>({
  f:Number(row.dataset.orbit),dot:row.querySelector('i'),value:row.querySelector('b')
}));
const annualHours=n=>n*(day-sid)/3600;
$('annualLine').setAttribute('d','M0 24L365 '+(24-annualHours(365)));
for(const b of all('[data-day]'))b.onclick=()=>{
  const n=Number(b.dataset.day);
  if(days<n){days=365;configure()}
  go(n*unitTime());
};
for(const b of all('[data-answer]'))b.onclick=()=>{
  for(const item of all('[data-answer]'))pressed(item,item===b);
  showAnswer(b);
  $('comparison').hidden=false;go(sid);
};
function showAnswer(b){
  set('answer',(b.dataset.answer==='-1'?tx('判断正确。'):tx('再比较一下。'))+tx('反向公转时，太阳方向迎着自转方向移动，正午先到。只自转时两者同时到达，正常公转时还需再转一点。'));
}
$('matchStar').onclick=()=>go(sid);
study.ontoggle=()=>draw();
function studyReadout(){
  if(study.hidden||!study.open)return;
  if(mode==='multi'){
    const n=index(),cursor=$('annualCursor');
    cursor.style.left=n/365*100+'%';cursor.style.bottom=annualHours(n)/24*100+'%';
    set('annualValue',n+tx(' 日 · 累计相差 ')+duration(n*(day-sid)));
  }else if(!$('comparison').hidden){
    for(const {f,dot,value} of trialRows){
      const a=state(seconds,f).solarOffset;
      dot.style.left=(50+a/3.6)+'%';
      value.textContent=Math.abs(a)<.0005?tx('正午'):(a<0?tx('东 '):tx('西 '))+fmt(Math.abs(a));
    }
  }
}
function configure(keepRange=false){
  axis=scale(factor);
  const multi=mode==='multi',free=mode==='free',exp=mode==='experiment';
  set('speed',speed+'×');
  for(const b of all('[data-mode]'))pressed(b,b.dataset.mode===mode);
  for(const b of all('[data-factor]'))pressed(b,+b.dataset.factor===factor);
  for(const b of all('[data-n]'))pressed(b,+b.dataset.n===days);
  $('spans').hidden=!multi;$('steps').hidden=!free;$('factors').hidden=!exp;
  study.hidden=!multi&&!exp;
  $('annual').hidden=!multi;$('testOrbit').hidden=!exp;
  if(study.dataset.mode!==mode){
    study.open=false;study.dataset.mode=mode;
    $('comparison').hidden=true;set('answer','');
    for(const b of all('[data-answer]'))pressed(b,false);
  }
  set('studyCaption',multi?tx('一年里，时差怎样累积？'):tx('先猜一猜 · 三种公转方式同步对照'));
  const split=!wideOrbit()&&axis.split;
  const order=factor<0;
  const period=axis.period;
  const gap=period-sid;
  const offsets=multi?[0,Math.round(days/3),Math.round(days*2/3),days]:[0,1,2,3];
  if(multi){
    events=offsets.map(n=>[n*unitTime(),n?n+tx(' 日'):tx('起点'),n?(tx('第 ')+n+tx(' 个')+(solarBasis?tx('太阳日'):tx('恒星日'))):tx('起始正午'),tx('相差 ')+duration(n*(day-sid))]);
  }else if(free){
    events=[0,.25,.5,1].map((v,i)=>[v*year,[tx('起点'),tx('¼ 圈'),tx('半圈'),tx('一圈')][i],[tx('起始正午'),tx('公转四分之一圈'),tx('公转半圈'),tx('公转一圈')][i],tx('公转 ')+v*360+'°']);
  }else{
    const star=[sid,tx('转满一圈'),tx('恒星日 · 转满一圈'),tx('相对远方恒星，自转 360°')];
    const noon=[period,tx('再次正午'),exp?tx('实验太阳日 · 再次正午'):tx('平均太阳日 · 再次正午'),tx('相对远方恒星，自转 ')+fmt(360*period/sid)];
    if(!split)star.splice(1,3,tx('一圈即正午'),tx('恒星日与太阳日重合'),tx('自转 360°，太阳也回到子午线'));
    events=[[0,tx('起始正午'),tx('起始正午'),tx('观察点同时对准太阳和恒星')],[period/2,tx('午夜'),tx('午夜'),tx('观察点背向太阳')],...(order?[noon,star]:[star,noon])];
  }
  stops.forEach((b,i)=>{
    const [t,label,name,desc]=events[i],card=$(cards[i]);
    const hidden=(!split&&!wideOrbit()&&i===3)||(multi&&days===1&&(i===1||i===2));
    card.hidden=b.hidden=hidden;
    b.querySelector('span').textContent=label;
    b.querySelector('time').textContent=wideOrbit()?(t/day).toFixed(2)+' d':clock(t);
    b.style.left=(wideOrbit()?t/endTime():axis.pos(t)/10000)*100+'%';
    b.style.transform='translateX('+(i===0?0:close(t,endTime())?-100:-50)+'%)';
    b.classList.toggle('final',close(t,endTime()));
    card.querySelector('strong').textContent=name;card.querySelector('small').textContent=desc;
    card.querySelector('time').textContent=stamp(t);
  });
  const extra=multi?days*(day-sid):Math.abs(gap);
  set('moreAngle',free?tx('完整公转'):multi?tx('累计相差'):!factor?tx('两个周期重合'):(order?tx('少转 '):tx('多转 '))+fmt(360*extra/sid));
  set('moreTime',free?tx('约 365.256 天'):duration(extra));
  set('timeNote',multi?tx('按整日取样，刻度下方为实际经过的平均太阳日数。'):free?tx('时间轴覆盖一次完整公转，可选最高 100 倍速快进。高速时相邻画面可能跨过整圈自转。'):split?tx('完整时间轴用金色标出两个时刻之间的 ')+duration(extra)+tx('。'):tx('只自转时，转满一圈就回到正午。'));
  for(const id of ['dim','ending','mintEnd','goldStart'])$(id).setAttribute('offset',split?'.7':'1');
  set('prev',multi?tx('−1 日'):free?tx('−1 分'):tx('−1 秒'));
  set('next',multi?tx('+1 日'):free?tx('+1 分'):tx('+1 秒'));
  for(const id of ['prev','next'])$(id).setAttribute('aria-label',$(id).textContent);
  if(keepRange)updateRange();else resetRange();
}
function explainEnglish(s){
  const gap=s.period-sid;
  if(mode==='multi'){
    const n=index(),kind=solarBasis?'solar':'sidereal';
    return ['Daily samples',n+' '+kind+' day'+(n===1?'':'s')+' · '+duration(n*(day-sid))+' apart',
      (solarBasis?'At each noon the star shifts west.':'At each stellar transit the Sun shifts east.')+' The difference compares equal day counts. Angles wrap after one turn.'];
  }
  if(mode==='free')return ['Explore','Orbit '+fmt(s.orbit*360)+' · '+s.spin.toFixed(3)+' spins',
    'Earth has made '+s.solar.toFixed(3)+' turns relative to the Sun. The difference from its spin count equals the orbital fraction, '+s.orbit.toFixed(3)+'.'];
  if(factor===0)return ['Spin only','One spin brings noon back','Without an orbit the Sun and star stay aligned. Both cross the meridian together after 360° of spin.'];
  if(factor<0)return ['Retrograde orbit',s.noon?'Noon arrives '+fmt(360-360*s.spin)+' before a full spin':'Noon comes before a full spin',
    'The Sun moves toward the turning observer. The solar day lasts '+clock(s.period)+', shorter than the sidereal day by '+duration(-gap)+'.'];
  if(s.noon)return ['Next noon',ground?'Sun at transit, star to the west':'The red and gold rays meet at noon',
    'The Sun moved another '+fmt(gap/year*factor*360)+' during the final stretch. Earth needed '+fmt(gap/sid*360)+' of extra spin in total.'];
  if(ground&&s.star)return ['Sidereal day','The star crosses first',
    'The violet diamond is on the meridian. The gold Sun is still '+fmt(s.orbit*360)+' east of it. Noon is '+duration(gap)+' away.'];
  if(s.star)return ['Sidereal day','360° of spin · '+duration(gap)+' to noon',
    'The observer faces the star again. The Sun has moved '+fmt(s.orbit*360)+'. Watch the red ray catch the gold one in slow motion.'];
  if(seconds>sid)return ['Near noon',clock(s.period-seconds)+' to noon',ground?'The star moves west as the Sun approaches the meridian.':'The gap shrinks to 0° as the red ray catches the gold one.'];
  if(ground&&(heading||pitch))return ['Sky view','Above the equator','The lower scale always shows east on the left. Select “Face south” to reset the view.'];
  if(ground)return ['Sky view','Watch the meridian crossing','Face south with east on the left. The Sun and star cross the meridian at the zenith, then set in the west.'];
  if(close(seconds,s.period/2))return ['Midnight','The observer faces away from the Sun','Red and gold point in opposite directions. Earth has advanced '+fmt(s.orbit*360)+' in orbit and spun '+fmt(s.spin*360)+'.'];
  return [seconds?'Spin and orbit':'Starting noon',factor>1?'A faster orbit makes a longer solar day':'Follow the red dot on Earth',
    factor>1?'Spin speed is fixed. At '+factor+'× orbital speed the solar day lasts '+clock(s.period)+'.':'The violet rays stay parallel. The gold ray follows the Sun. Which one will the red ray meet first?'];
}
function explain(s){
  if(window.i18n.language==="en")return explainEnglish(s);
  if(mode==='multi'){
    const n=index(),kind=solarBasis?'太阳日':'恒星日';
    return [kind+' · 逐日取样',n+' 个'+kind+'，累计相差 '+duration(n*(day-sid)),
      '每次前进一个'+kind+'，'+(solarBasis?'太阳回到子午线，恒星逐日向西偏。':'恒星回到子午线，太阳逐日向东偏。')+'累计差比较同样日数的时长，当前夹角按一圈折算。'];
  }
  if(mode==='free')return ['自由探索','公转 '+fmt(s.orbit*360)+'，自转 '+s.spin.toFixed(3)+' 圈',
    '拖动时间轴探索一整圈公转。此刻相对于太阳已转 '+s.solar.toFixed(3)+' 圈，和相对于恒星的圈数相差 '+s.orbit.toFixed(3)+' 圈。'];
  if(factor===0)return ['只自转','没有公转，两个周期重合','太阳方向始终与恒星方向重合。自转满 360° 时，两者同时回到子午线。'];
  if(factor<0)return ['反向公转',s.noon?'正午先到，自转还差 '+fmt(360-360*s.spin):'公转反向，太阳先回到子午线',
    '太阳方向迎着自转方向移动，太阳日缩短到 '+clock(s.period)+'，比恒星日短 '+duration(sid-s.period)+'。'];
  const gap=s.period-sid;
  if(s.noon)return ['再次正午',ground?'太阳过中天，恒星已在西侧':'红线追上黄线，又到正午','最后这段时间太阳方向又前移了 '+fmt(gap/year*factor*360)+'。回到正午，地球共多转 '+fmt(gap/sid*360)+'。'];
  if(ground&&s.star)return ['一个恒星日','恒星先过中天，太阳还在东侧','看底部刻度，金点代表太阳，紫色菱形代表恒星方向。恒星已经对准子午线，太阳还差 '+fmt(s.orbit*360)+'，再等 '+duration(gap)+'。'];
  if(s.star)return ['一个恒星日','转满 360°，离正午还差 '+duration(gap),
    '红线回到恒星方向，太阳方向已偏转 '+fmt(s.orbit*360)+'。'+(playing?'即将慢放最后一段。':'慢放最后一段，看红线追上黄线。')];
  if(seconds>sid)return ['接近正午','距离下次正午还有 '+clock(s.period-seconds),ground?'恒星正向西移，太阳逐渐接近子午线。':'随着红线追上黄线，剩余角度逐渐减至 0°。'];
  if(ground&&(heading||pitch))return ['地表观察','环视赤道上空','底部时角刻度固定为东左西右。点击「面南复位」恢复初始方向。'];
  if(ground)return ['地表观察','从赤道上看太阳和恒星过中天','左侧是东，右侧是西。经过天顶的竖线是当地子午线。两者都会从东向西移动，落下后在地平线以下。'];
  if(close(seconds,s.period/2))return ['午夜','观察点背向太阳','红线与黄线反向。因为地球也公转了 '+fmt(s.orbit*360)+'，到午夜时已经自转 '+fmt(s.spin*360)+'。'];
  return [seconds?'自转与公转':'起始正午',factor>1?'公转加快，太阳日变长':'跟着地表上的红点转动',
    factor>1?'保持自转速度不变。公转速度放大到 '+factor+' 倍时，太阳日为 '+clock(s.period)+'。':'蓝紫色虚线始终平行，黄线随公转缓慢偏移。看红线先回到哪个方向。'];
}
// One repaint per display refresh, whether input, playback or camera is active.
let dirty=false,flight=null,zoomGoal=null,zoomStamp=0,closeUp=false;
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
function expandPole(on){
  closeUp=on;
  $('lens').classList.toggle('expanded',on);
  $('lensZoom').setAttribute('aria-expanded',String(on));
  $('lensZoom').title=on?tx('收起北极特写'):tx('展开北极特写');
  $('lensZoom').setAttribute('aria-label',$('lensZoom').title);
  set('lensZoom',on?'×':'↗');
  draw();
}
function highlight(id){
  selected=selected===id?'':id;
  for(const b of all('[data-ray]'))pressed(b,b.dataset.ray===selected);
  draw();
}
for(const b of all('[data-ray]'))b.onclick=e=>{e.stopPropagation();highlight(b.dataset.ray)};
$('lens').onclick=()=>expandPole(!closeUp);
let firstPaint=0,paintCount=0,previousPaint=0;
function draw(){
  dirty=true;
  if(!frame)frame=requestAnimationFrame(refresh);
}
function refresh(now){
  frame=0;
  const oldTime=seconds,wasPlaying=playing;
  if(journey)travelFrame(now);
  else if(playing)advance(now);
  if(flight){flight(now);dirty=true}
  if(zoomGoal!==null){
    const dt=clamp(now-zoomStamp,1,64);zoomStamp=now;
    cam.zoom+=(zoomGoal-cam.zoom)*(1-Math.exp(-dt/54));
    if(Math.abs(cam.zoom-zoomGoal)<.001){cam.zoom=zoomGoal;zoomGoal=null}
    dirty=true;
  }
  if(dirty||seconds!==oldTime||wasPlaying!==playing){
    dirty=false;
    render();
    if(ready&&opts.fps){
      if(!firstPaint||now-previousPaint>250){
        firstPaint=now;paintCount=0;
        set('fpsReadout','');
      }else{
        paintCount++;
        if(now-firstPaint>=500){
          set('fpsReadout',Math.round(1000*paintCount/(now-firstPaint))+' FPS');
          firstPaint=now;paintCount=0;
        }
      }
      previousPaint=now;
    }
  }
  if(opts.fps&&previousPaint&&now-previousPaint>250){
    firstPaint=previousPaint=paintCount=0;
    set('fpsReadout',playing?(mode==='multi'?tx('逐日取样'):tx('定格')):'');
  }
  if(playing||journey||flight||zoomGoal!==null||dirty||(opts.fps&&previousPaint))frame=requestAnimationFrame(refresh);
}
$('clockHelp').onclick=()=>{
  $('basis').hidden=!$('basis').hidden;
  $('clockHelp').setAttribute('aria-expanded',String(!$('basis').hidden));
};
const dial=$('dial').getContext('2d');
function twinClocks(s){
  $('clockPair').hidden=!opts.clocks;
  $('basis').hidden=!opts.clocks||$('clockHelp').getAttribute('aria-expanded')!=='true';
  if(!opts.clocks)return;
  const read=n=>wideOrbit()?n.toFixed(4)+tx(' 圈'):clock(n*day);
  $('clockPair').dataset.ray=selected;
  set('sidClock',read(s.spin));set('sunClock',read(s.solar));
  set('solarName',factor===1?tx('太阳钟'):tx('实验太阳钟'));
  const g=dial;
  g.setTransform(2,0,0,2,56,56);g.clearRect(-28,-28,56,56);
  for(let i=0;i<24;i++){
    const a=i*TAU/24;
    g.fillStyle=i%6?'#ffffff60':'#efffff';g.beginPath();g.arc(23*Math.sin(a),-23*Math.cos(a),i%6?.64:1.3,0,TAU);g.fill();
  }
  for(const [n,r,col] of [[s.spin,21,blue],[s.solar,14,gold]]){
    const x=r*Math.sin(n*TAU),y=-r*Math.cos(n*TAU);
    g.strokeStyle=col;g.lineWidth=1.6;g.beginPath();g.moveTo(0,0);g.lineTo(x,y);g.stroke();
    g.fillStyle=col;g.beginPath();g.arc(x,y,2.35,0,TAU);g.fill();
  }
  g.fillStyle='#fff';g.beginPath();g.arc(0,0,2,0,TAU);g.fill();
}
function render(){
  $('fpsReadout').hidden=!opts.fps;
  const s=state(seconds,factor),end=close(seconds,endTime()),multi=mode==='multi',free=mode==='free';
  const [phase,title,desc]=explain(s);
  twinClocks(s);studyReadout();
  const reading=multi?index()+' / '+days+tx(' 日'):stamp(seconds);
  $('lab').classList.toggle('longClock',free);
  set('miniTime',reading);set('miniPlay',playing?'Ⅱ':'▶');$('miniPlay').setAttribute('aria-label',playing?tx('暂停'):tx('播放'));
  set('phase',phase+(multi?'':tx(' · 已过')));set('clock',reading);set('question',title);set('desc',desc);
  set('spin',wideOrbit()?s.spin.toFixed(3)+tx(' 圈'):fmt(s.spin*360));
  set('orbit',fmt(s.orbit*360));set('elapsed',fmt(s.elapsed));set('home',Math.round(cam.zoom*100)+'%');
  set('groundTime',tx('地方时 ')+clock(Math.round((s.solar+.5)*day)%day).slice(0,5));
  $('locate').hidden=cam.zoom<=1&&!cam.x&&!cam.y&&cam.target==='orbit';
  set('play',playing?tx('Ⅱ 暂停'):bounded()&&close(seconds,rangeB)?tx('▶ 重播选区'):end?tx('▶ 重新播放'):!wideOrbit()&&close(seconds,axis.first)?tx('▶ 慢放最后一段'):seconds?tx('▶ 继续播放'):tx('▶ 开始播放'));
  set('compareOrbit',free?tx('前进一恒星日'):multi?(solarBasis?tx('切到恒星日'):tx('切到太阳日')):factor===0?tx('恢复公转'):s.star?tx('切到再次正午'):tx('切到转满一圈'));
  $('compareOrbit').disabled=free&&seconds+sid>year;
  if(free)for(const b of all('[data-step]'))b.disabled=seconds+Number(b.dataset.step)<0||seconds+Number(b.dataset.step)>year;
  $('prev').disabled=seconds===0;$('next').disabled=end;
  $('markA').disabled=seconds>=((custom||expandedTime)?rangeB:endTime())-1e-6;
  $('markB').disabled=seconds<=((custom||expandedTime)?rangeA:0)+1e-6;
  for(const [id,value] of Object.entries({...opts,surface:ground,focus:!ground&&cam.target==='earth',top:!ground&&cam.elev===Math.PI/2,angled:!ground&&cam.elev!==Math.PI/2}))pressed($(id),value);
  $('focus').disabled=ground||opts.lock;
  $('displace').disabled=wideOrbit()||!factor||ground||!opts.ghost;
  $('atmosphere').disabled=!ground&&!opts.strip;
  if(canvas.dataset.view!==String(ground)){
    canvas.dataset.view=String(ground);
    canvas.setAttribute('aria-label',ground?tx('赤道地表视角，方向键环视，双击返回三维模型'):tx('地日三维模型，方向键旋转，加减键缩放，空格播放'));
  }
  for(const key of ['guides','ghost','traces','labels','magnify','strip','lock'])$(key).disabled=ground;
  canvas.style.touchAction=opts.lock&&!ground?'pan-y':'none';
  for(const id of ['plus','minus','locate'])$(id).disabled=opts.lock;
  set('hint',closeUp?tx('读数为模型原角度　 /　 点击特写或按 Esc 返回'):ground?tx('拖动环视　 /　 底部刻度始终东左西右　 /　 双击返回'):opts.lock?tx('视角已锁定　 /　 在图层中解锁'):tx('拖动旋转　 /　 右键平移　 /　 滚轮缩放　 /　 点红点进入地表'));
  stops.forEach((b,i)=>{const on=close(seconds,events[i][0]);pressed(b,on);pressed($(cards[i]),on)});
  const pos=progress();
  if(clean){$('pureSlider').value=pos;set('pureClock',reading);set('purePlay',playing?tx('Ⅱ 暂停'):tx('▶ 播放'))}
  $('time').value=pos;$('time').setAttribute('aria-valuetext',reading);
  $('track').style.setProperty('--t',pos/100+'%');
  if(ready)model(s);
}
function stop(){playing=false;last=0;hold=0;set('fpsReadout','')}
function go(t){
  stop();seconds=clamp(t,0,endTime());
  if(bounded()&&!inside(seconds)){repeating=expandedTime=false;updateRange()}
  draw();
}
function switchMode(name,f=1){
  const before=wideOrbit();if(name!==mode)speed=1;mode=name;factor=f;
  if(before!==wideOrbit()&&!opts.lock){interrupt();delete cam.weights;Object.assign(cam,{x:0,y:0,zoom:1,target:"orbit"})}
  configure();go(mode==='multi'?endTime():mode==='free'?0:sid);
}
for(const b of all('[data-mode]'))b.onclick=()=>switchMode(b.dataset.mode);
for(const b of all('[data-factor]'))b.onclick=()=>switchMode('experiment',+b.dataset.factor);
for(const b of all('[data-n]'))b.onclick=()=>{days=+b.dataset.n;configure();go(endTime())};
for(const b of all('[data-step]'))b.onclick=()=>go(seconds+Number(b.dataset.step));
$('compareOrbit').onclick=()=>{
  if(mode==='multi'){const n=index();solarBasis=!solarBasis;configure();go(n*unitTime())}
  else if(mode==='free')go(seconds+sid);
  else if(!factor)switchMode('experiment');
  else go(close(seconds,sid)?axis.period:sid);
};
function step(n){go(seconds+n*(mode==='multi'?unitTime():mode==='free'?60:1))}
$('prev').onclick=()=>step(-1);$('next').onclick=()=>step(1);
function advance(now){
  if(repeating&&seconds>=rangeB-1e-6){seconds=rangeA;hold=0;last=now;return}
  const dt=last?Math.min(160,now-last)*speed:0;last=now;
  if(mode==='multi'){
    hold+=dt;
    const delay=clamp(13500/days,65,900);
    if(hold>=delay){seconds=Math.min(endTime(),(index()+1)*unitTime());hold-=delay}
  }else if(bounded())seconds=Math.min(rangeB,seconds+dt*(rangeB-rangeA)/6200);
  else if(mode==='free')seconds=Math.min(year,seconds+dt*day/5000);
  else if(seconds<axis.first){
    seconds=Math.min(axis.first,seconds+dt*axis.first/13500);
  }else seconds=Math.min(axis.end,seconds+dt*(axis.end-axis.first)/6200);
  if(bounded()&&seconds>=rangeB-1e-6){
    seconds=rangeB;
    if(!repeating)stop();
  }else if(close(seconds,endTime()))stop();
}
function toggle(){
  if(playing){stop();draw();return}
  if(bounded()&&(!inside(seconds)||close(seconds,rangeB)))seconds=rangeA;
  else if(close(seconds,endTime()))seconds=0;
  playing=true;draw();
}
$('speed').onclick=()=>{
  const choices=mode==='free'?[1,2,10,50,100,.5]:[1,2,.5];
  speed=choices[(choices.indexOf(speed)+1)%choices.length];
  $('speed').textContent=speed+'×';
};
$('play').onclick=$('miniPlay').onclick=toggle;
$('restart').onclick=()=>{go(bounded()?rangeA:0);toggle()};
stops.forEach((b,i)=>{
  b.onclick=()=>go(events[i][0]);
  $(cards[i]).onclick=()=>{b.click();showPlayer()};
});
const scrubber=$('scrubber'),slider=$('time');
function drawBars(){
  const {width:w,height:h}=scrubber.querySelector('.wave').getBoundingClientRect();
  if(!w||!h)return;
  // Decorative waveform. Only horizontal position encodes the elapsed time.
  const n=Math.max(2,Math.floor(w/4.5)),bars=[];
  for(let i=0;i<n;i++){
    const x=(i+.5)/n;
    const p=expandedTime||wideOrbit()||!axis.split?x:x<.7?x/.7:(x-.7)/.3;
    const envelope=.16+.80*Math.sin(Math.PI*p)**.65;
    const rhythm=.53+.23*Math.sin(i*.48)+.12*Math.sin(i*1.67)+.12*Math.cos(i*2.86);
    const dy=(h/2-2)*(.08+envelope*(.24+.76*rhythm));
    bars.push('M'+(x*w).toFixed(2)+' '+(h/2-dy).toFixed(1)+'v'+(dy*2).toFixed(1));
  }
  $('bars').setAttribute('d',bars.join(''));
}
function probe(v){
  scrubber.style.setProperty('--probe',v/100+'%');
  const t=timeAt(v),s=state(t,factor);
  $('preview').textContent=(mode==='multi'?Math.round(t/unitTime())+tx(' 日'):mode==='free'?(t/day).toFixed(2)+tx(' 天'):clock(t))+' · '+fmt(s.elapsed);
  scrubber.classList.add('previewing');
}
function clearProbe(){scrubber.classList.remove('previewing','dragging')}
function probePointer(e){
  const box=scrubber.getBoundingClientRect();
  const v=clamp((e.clientX-box.left)/box.width,0,1)*10000;
  probe(scrubber.classList.contains('dragging')?+slider.value:v);
}
slider.onpointerdown=e=>{
  if(e.button!==0)return;
  stop();draw();scrubber.classList.add('dragging');probePointer(e);
};
slider.onpointermove=e=>{
  if(!e.buttons||scrubber.classList.contains('dragging'))probePointer(e);
};
slider.onkeydown=e=>{
  if(!['ArrowLeft','ArrowDown','ArrowRight','ArrowUp'].includes(e.key))return;
  e.preventDefault();clearProbe();step((e.key==='ArrowLeft'||e.key==='ArrowDown'?-1:1)*(e.shiftKey?10:1));
};
slider.oninput=()=>{
  go(timeAt(+slider.value));
  if(scrubber.classList.contains('dragging'))probe(+slider.value);
  else clearProbe();
};
slider.onpointerleave=()=>{if(!scrubber.classList.contains('dragging'))clearProbe()};
slider.onblur=slider.onpointercancel=slider.onchange=clearProbe;
window.addEventListener('pointerup',clearProbe);
new ResizeObserver(drawBars).observe(scrubber);
configure();
function layers(open){
  $('layerBox').hidden=!open;$('layerBtn').setAttribute('aria-expanded',open);
}
$('layerBtn').onclick=()=>layers($('layerBox').hidden);
document.addEventListener('click',e=>{if(!e.target.closest('#layerBox,#layerBtn'))layers(false)});
for(const id of Object.keys(opts))$(id).onclick=()=>{
  opts[id]=!opts[id];if(id==='lock')interrupt();
  if(id==='displace'&&opts.displace)opts.ghost=true;
  if(id==='magnify'&&!opts.magnify)expandPole(false);
  if(id==='fps'){set('fpsReadout','');firstPaint=previousPaint=paintCount=0;layers(false)}
  if(id==='stretch'&&opts.stretch)opts.magnify=true;
  draw();
};
$('offsetToggle').onclick=()=>$('displace').click();
function cameraWeights(camera){
  if(camera.weights)return camera.weights;
  if(camera.target==='earth')return [1,0];
  if(camera.target==='sun')return [0,1];
  return [wideOrbit()?0:clamp((camera.zoom-1)/.8,0,1),0];
}
function fly(settings){
  interrupt();
  const start={...cam},end={...cam,...settings};
  delete end.weights;
  const source=cameraWeights(start),dest=cameraWeights(end);
  const begin=performance.now(),ms=reducedMotion.matches?0:415;
  end.yaw=start.yaw+Math.atan2(Math.sin(end.yaw-start.yaw),Math.cos(end.yaw-start.yaw));
  function tween(now){
    const f=ms?clamp((now-begin)/ms,0,1):1,q=f*f*(3-2*f);
    cam.weights=source.map((v,i)=>v+q*(dest[i]-v));
    for(const k of ['zoom','x','y','yaw','elev'])cam[k]=start[k]+q*(end[k]-start[k]);
    if(f===1){Object.assign(cam,end);delete cam.weights;flight=null}
  }
  flight=tween;draw();
}
function interrupt(){flight=null;zoomGoal=null}
function view(top){
  if(ground||journey){
    travelTo(false);
    if(top)Object.assign(cam,defaults,{elev:Math.PI/2,yaw:0});
    return;
  }
  expandPole(false);opts.lock=false;fly(top?{...defaults,elev:Math.PI/2,yaw:0}:defaults);
}
$('angled').onclick=$('home').onclick=()=>view(false);
$('top').onclick=()=>view(true);
$('surface').onclick=$('ground').onclick=()=>travelTo(!(journey?journey.to:ground));
$('airToggle').onclick=()=>$('atmosphere').click();
$('lookHome').onclick=()=>{heading=0;pitch=0;draw()};
function focusOn(target){
  if(ground||opts.lock)return;
  expandPole(false);fly({target,x:0,y:0,zoom:target==='orbit'?1:target==='earth'?(wideOrbit()?3:1.65):(wideOrbit()?2:1.28)});
}
$('focus').onclick=()=>focusOn(cam.target==='earth'?'orbit':'earth');
$('locate').onclick=()=>{if(!opts.lock)fly({x:0,y:0,target:'earth'})};
function zoom(z){
  if(ground||opts.lock)return;
  interrupt();cam.zoom=clamp(z,.54,5);
  draw();
}
function pan(dx,dy){
  const x=canvas.clientWidth*.65*cam.zoom,y=canvas.clientHeight*.65*cam.zoom;
  cam.x=clamp(cam.x+dx,-x,x);cam.y=clamp(cam.y+dy,-y,y);
}
function easeZoom(ratio){
  if(ground||opts.lock)return;
  const next=clamp((zoomGoal??cam.zoom)*ratio,.54,5);
  if(reducedMotion.matches){zoom(next);return}
  if(zoomGoal===null)zoomStamp=performance.now()-8;
  flight=null;zoomGoal=next;draw();
}
$('plus').onclick=()=>easeZoom(1.2);
$('minus').onclick=()=>easeZoom(1/1.2);
canvas.addEventListener('wheel',e=>{
  if(ground||opts.lock)return;
  e.preventDefault();
  const unit=e.deltaMode===1?16:e.deltaMode===2?canvas.clientHeight:1;
  easeZoom(Math.exp(-clamp(e.deltaY*unit,-130,130)*.0019));
},{passive:false});
const touches=new Map();
let panning=false,down=null;
const gap=()=>dist(...touches.values());
canvas.onpointerdown=e=>{
  if(journey||(!ground&&opts.lock))return;
  interrupt();down=touches.size||e.shiftKey||e.button!==0?null:[e.clientX,e.clientY];
  panning=e.shiftKey||e.button===2;
  canvas.setPointerCapture(e.pointerId);touches.set(e.pointerId,[e.clientX,e.clientY]);
};
canvas.onpointermove=e=>{
  if(!touches.has(e.pointerId)||journey||(!ground&&opts.lock))return;
  if(down&&dist(down,[e.clientX,e.clientY])<4)return;
  down=null;
  const prev=touches.get(e.pointerId),d=touches.size===2?gap():0;
  touches.set(e.pointerId,[e.clientX,e.clientY]);
  if(ground){
    heading=(heading-(e.clientX-prev[0])*Math.PI/canvas.clientWidth)%TAU;
    pitch=clamp(pitch+(e.clientY-prev[1])/canvas.clientHeight,-.18,.18);draw();return;
  }
  if(d>0){pan((e.clientX-prev[0])*.5,(e.clientY-prev[1])*.5);zoom(cam.zoom*gap()/d);return}
  if(panning){pan(e.clientX-prev[0],e.clientY-prev[1]);draw();return}
  const sensitivity=.008/Math.sqrt(Math.max(1,cam.zoom));
  cam.yaw+=(e.clientX-prev[0])*sensitivity;
  cam.elev=clamp(cam.elev+(e.clientY-prev[1])*sensitivity,-Math.PI/2,Math.PI/2);draw();
};
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
  if(e.type==='pointerup'&&down&&touches.has(e.pointerId)){
    const box=canvas.getBoundingClientRect(),p=[e.clientX-box.left,e.clientY-box.top];
    const hit=targets.find(([a,r])=>dist(a,p)<=r+6);
    if(ground){const id=sky.pick(...p);if(id)highlight(id)}
    else if(hit?.[2]==='observer')travelTo(true);
    else{
      const hits=segments.map(([a,b,id])=>{
        const x=b[0]-a[0],y=b[1]-a[1];
        const f=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1),0,1);
        return [dist(p,[a[0]+x*f,a[1]+y*f]),id];
      }).sort((a,b)=>a[0]-b[0]);
      if(hits[0]?.[0]<6&&(!hit||hit[2]==='earth'&&dist(p,hit[0])>12))highlight(hits[0][1]);
      else if(hit)focusOn(hit[2]);
      else if(selected)highlight(selected);
    }
  }
  down=null;touches.delete(e.pointerId);
};
canvas.oncontextmenu=e=>e.preventDefault();
canvas.ondblclick=()=>{$('home').click()};
let ownFullscreen=false;
async function pure(on,fromEscape=false){
  clean=on;expandPole(false);layers(false);
  const lab=$('lab');lab.classList.toggle('pure',on);$('pureBar').hidden=!on;
  pressed($('clean'),on);
  if(on){
    ownFullscreen=!document.fullscreenElement&&!lab.classList.contains('wide');
    if(ownFullscreen)try{await lab.requestFullscreen()}catch{lab.classList.add('wide')}
    canvas.focus({preventScroll:true});
  }else if(ownFullscreen){
    ownFullscreen=false;
    lab.classList.remove('wide');
    if(!fromEscape&&document.fullscreenElement)await document.exitFullscreen();
  }
  draw();
}
$('clean').onclick=()=>pure(true);$('leavePure').onclick=()=>pure(false);
$('purePlay').onclick=toggle;
$('pureSlider').oninput=e=>go(timeAt(Number(e.target.value)));
document.addEventListener('fullscreenchange',()=>{if(clean&&!document.fullscreenElement)pure(false,true);draw()});
$('full').onclick=async()=>{
  const lab=$('lab');
  if(document.fullscreenElement)await document.exitFullscreen();
  else if(lab.classList.contains('wide'))lab.classList.remove('wide');
  else try{await lab.requestFullscreen()}catch{lab.classList.add('wide')}
};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&clean){pure(false);return}
  if(e.key==='Escape'&&closeUp){expandPole(false);return}
  if(e.key==='Escape'){layers(false);$('lab').classList.remove('wide')}
  if(e.target!==canvas)return;
  if(e.key===' ')toggle();
  else if(['+','='].includes(e.key))$('plus').click();
  else if(e.key==='-')$('minus').click();
  else if(e.key.startsWith('Arrow')){
    if(ground){
      heading+=({ArrowLeft:-.1,ArrowRight:.1}[e.key]||0);
      pitch=clamp(pitch+({ArrowUp:.025,ArrowDown:-.025}[e.key]||0),-.18,.18);
      draw();e.preventDefault();return;
    }
    if(opts.lock)return;
    interrupt();cam.yaw+=({ArrowLeft:-.1,ArrowRight:.1}[e.key]||0);
    cam.elev=clamp(cam.elev+({ArrowUp:.1,ArrowDown:-.1}[e.key]||0),-Math.PI/2,Math.PI/2);draw();
  }else return;
  e.preventDefault();
});
function showPlayer(){
  $('lab').scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
}
$('return').onclick=showPlayer;
const header=document.querySelector('header');
function syncHeader(){
  header.classList.toggle('scrolled',scrollY>12);
  $('mini').hidden=$('lab').getBoundingClientRect().top>=-48;
}
window.addEventListener('scroll',syncHeader,{passive:true});
window.addEventListener('resize',syncHeader);syncHeader();
function menu(open){
  $('menu').hidden=!open;
  $('menuButton').setAttribute('aria-expanded',String(open));
}
$('menuButton').onclick=()=>menu($('menu').hidden);
document.addEventListener('click',e=>{
  if(!e.target.closest('#menuButton'))menu(false);
  if(e.target.closest('a[href="#notes"]'))$('notes').open=true;
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!$('menu').hidden){menu(false);$('menuButton').focus()}
});
window.addEventListener('languagechange:model',()=>{
  configure(true);
  const answered=document.querySelector('[data-answer][aria-pressed="true"]');
  if(answered)showAnswer(answered);
  delete canvas.dataset.view;
  expandPole(closeUp);
  draw();
});
new ResizeObserver(draw).observe(canvas);
Promise.all([spheres.ready,sky.ready]).then(()=>{
  ready=true;draw();
  const bg=$('cover').getContext('2d');
  spheres.earth(bg,457,337,322,.15,.33,0,-1.3,'cover');
}).catch(err=>{
  $('question').textContent=tx('纹理未加载，请检查本目录的纹理与星图文件');console.error(err);
});
draw();
})();
