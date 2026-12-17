// Inertial sky and two synchronized projections. No independent animation clocks.
function skyViews(spheres){
  const tau=Math.PI*2,rad=tau/360,blue='#c1c4ff',gold='#ffd078',red='#ff8484';
  const tx=s=>window.i18n?window.i18n.text(s):s;
  const wrap=d=>((d+180)%360+360)%360-180;
  const clamp=x=>Math.max(0,Math.min(1,x));
  // Equatorial frame, +X is RA 0, +Z is north. Star positions are independent
  // of the orbital time and camera translation. Only the viewing basis rotates.
  const land=mountainPanorama(),stars=[];
  const colors=['#b3caff','#d0dfff','#f4f7ff','#fff2d9','#ffd8ab','#ffba8e'];
  for(let i=0;i<starData.length;i+=4){
    const ra=starData[i]/1000,dec=starData[i+1]/1000,m=starData[i+2]/100,ci=starData[i+3]/100;
    const z=Math.sin(dec*rad),r=Math.cos(dec*rad);
    stars.push({x:r*Math.cos(ra*rad),y:r*Math.sin(ra*rad),z,ra,m,
      color:colors[ci<-.1?0:ci<.18?1:ci<.55?2:ci<.92?3:ci<1.4?4:5],
      alpha:clamp(.25+(6.55-m)*.155),size:.38+Math.max(0,6.55-m)**1.52*.073});
  }
  const sky=document.createElement('canvas'),fog=document.createElement('canvas');
  const atlas=new Image();
  atlas.src=skyRadiance;
  let radiance=null,signature='';
  const ready=atlas.decode().then(()=>{
    // Remove individual stars from the low-frequency layer. Draw them from HYG.
    const sample=document.createElement('canvas');
    sample.width=512;sample.height=256;
    const g=sample.getContext('2d');
    g.imageSmoothingQuality='high';g.drawImage(atlas,0,0,512,256);
    radiance=g.getImageData(0,0,512,256).data;
  }).catch(()=>{console.warn('未载入银河底图，保留星表')});
  function point(g,x,y,s,factor,scale=1){
    const r=s.size*scale;
    g.fillStyle=s.color;
    if(s.m<2.8){
      g.globalAlpha=factor*.065;g.beginPath();g.arc(x,y,r*3.4,0,tau);g.fill();
      g.globalAlpha=factor*.17;g.beginPath();g.arc(x,y,r*1.72,0,tau);g.fill();
    }
    g.globalAlpha=s.alpha*factor;
    if(r<.9)g.fillRect(x-r,y-r,r*2,r*2);
    else {g.beginPath();g.arc(x,y,r,0,tau);g.fill()}
  }
  function field(c,w,h,yaw,elev){
    const id=[w,h,yaw,elev].join();
    if(signature!==id){
      signature=id;
      const px=Math.min(2,window.devicePixelRatio||1);
      if(sky.width!==Math.round(w*px)||sky.height!==Math.round(h*px)){
        sky.width=Math.round(w*px);sky.height=Math.round(h*px)
      }
      const g=sky.getContext('2d');g.setTransform(px,0,0,px,0,0);
      g.fillStyle='#010205';g.fillRect(0,0,w,h);
      const co=Math.cos(yaw),si=Math.sin(yaw),ce=Math.cos(elev),se=Math.sin(elev);
      const f=Math.max(w,h)*.58;
      if(radiance){
        // Inverse projection, evaluated on a small grid only while rotating.
        const W=196,H=Math.round(W*h/w);
        if(fog.width!==W||fog.height!==H){fog.width=W;fog.height=H}
        const a=fog.getContext('2d'),img=a.createImageData(W,H),p=img.data;
        for(let j=0,k=0;j<H;j++){
          const v=(.5-(j+.5)/H)*h/f,t=ce+se*v,z=ce*v-se;
          for(let i=0;i<W;i++,k+=4){
            const u=((i+.5)/W-.5)*w/f;
            const lon=Math.atan2(t,u)-yaw,lat=Math.atan2(z,Math.sqrt(t*t+u*u));
            const b=((256-lon*512/tau)&511)+512*Math.min(255,Math.floor(128-lat*512/tau));
            const val=Math.max(0,radiance[b*4+1]-16)*.22;
            p[k]=1+val*.84;p[k+1]=2+val*.92;p[k+2]=5+val*1.14;p[k+3]=255;
          }
        }
        a.putImageData(img,0,0);g.drawImage(fog,0,0,w,h);
      }
      for(const s of stars){
        const t=s.x*si+s.y*co,D=ce*t-se*s.z;
        if(D<=.25)continue;
        const x=w*.5+f*(co*s.x-si*s.y)/D,y=h*.5-f*(se*t+ce*s.z)/D;
        if(x<0||y<0||x>w||y>h)continue;
        point(g,x,y,s,.91);
      }
      g.globalAlpha=1;
    }
    c.drawImage(sky,0,0,w,h);
  }
  function setup(el){
    const w=el.clientWidth,h=el.clientHeight;
    if(!w||!h)return;
    if(el.width!==w*2||el.height!==h*2){el.width=w*2;el.height=h*2}
    const g=el.getContext('2d');g.setTransform(2,0,0,2,0,0);g.clearRect(0,0,w,h);
    return {w,h,g};
  }
  // A strictly increasing mapping avoids reversing a moving hand as zoom changes.
  function lensScale(degrees){
    if(degrees<=1)return 36;
    if(degrees>=71)return 1;
    return (36+(degrees-1)*.5)/degrees;
  }
  function pole(el,s,magnify,selected){
    const dims=setup(el);if(!dims)return 1;
    const {g,w,h}=dims;
    // The globe and its inner compass always use the unscaled angles.
    const k=magnify?lensScale(s.gap):1;
    const expanded=el.parentElement.classList.contains('expanded');
    const r=Math.min(w*.375,h*.43);
    g.translate(w*.5,h*.51);
    const a=s.a,b=s.turn;
    if(expanded){
      for(const radius of [.77,1,1.08]){
        g.beginPath();g.arc(0,0,r*radius,0,tau);g.strokeStyle='#92c8ec38';g.stroke();
      }
      for(let i=0;i<180;i++){
        if(i%3===0)continue;
        const t=i*tau/180,x=Math.cos(t),y=Math.sin(t);
        g.beginPath();g.moveTo(x*r,y*r);g.lineTo(x*(r+2),y*(r+2));
        g.strokeStyle='#92c8ec4a';g.stroke();
      }
    }
    for(let i=0;i<60;i++){
      const t=i*tau/60;
      g.strokeStyle=i%5?'#779db785':'#cbdeefbb';g.lineWidth=1;
      g.beginPath();g.moveTo(r*Math.cos(t),r*Math.sin(t));g.lineTo((r+(i%5?2:4))*Math.cos(t),(r+(i%5?2:4))*Math.sin(t));g.stroke();
    }
    spheres.earth(g,0,0,r*.66,0,Math.PI/2,s.turn,s.a,'detail');
    const ray=(t,len,color,dashed=false)=>{
      const x=Math.cos(t)*len,y=-Math.sin(t)*len;
      const active=selected===(color===blue?'star':color===red?'observer':'sun');
      g.save();
      if(active){g.shadowColor=color;g.shadowBlur=9}
      else if(selected)g.globalAlpha=.52;
      g.beginPath();g.moveTo(0,0);g.lineTo(x,y);g.strokeStyle=color;g.lineWidth=active?3.5:dashed?1.5:2;g.setLineDash(dashed?[3,2]:[]);g.stroke();g.setLineDash([]);
      g.beginPath();g.arc(x,y,expanded?4:2.3,0,tau);g.fillStyle=color;g.fill();
      if(expanded){
        g.beginPath();g.arc(x,y,7,0,tau);g.strokeStyle=color+'70';g.lineWidth=1;g.stroke();
      }
      g.restore();
    };
    g.beginPath();g.arc(0,0,r*.72,-a,-a-s.sweep,true);g.strokeStyle='#75e7cbaf';g.lineWidth=1.6;g.stroke();
    ray(0,r*.94,blue,true);ray(a,r*.85,gold);ray(b,r*.78,red);
    // The external sector is centred on the real angular bisector. Its
    // endpoints are connected to the true rays, never painted on the globe.
    if(k>1&&s.gap>.0001){
      const delta=s.solarOffset*rad,mid=a+delta/2,half=delta*k/2;
      const p=mid-half,q=mid+half;
      g.beginPath();g.arc(0,0,r*1.04,-p,-q,q>p);
      g.arc(0,0,r*.90,-q,-p,q<p);g.closePath();
      g.fillStyle='#ffcf7850';g.fill();
      g.beginPath();g.arc(0,0,r*.97,-p,-q,q>p);
      g.strokeStyle='#ffd480';g.lineWidth=expanded?2:1.35;g.stroke();
      for(const [t,u,color,len] of [[a,p,gold,.85],[b,q,red,.78]]){
        g.beginPath();g.moveTo(r*len*Math.cos(t),-r*len*Math.sin(t));
        g.lineTo(r*.97*Math.cos(u),-r*.97*Math.sin(u));g.lineWidth=1;g.strokeStyle=color;g.stroke();
        g.beginPath();g.arc(r*.97*Math.cos(u),-r*.97*Math.sin(u),expanded?4:2.25,0,tau);g.fillStyle=color;g.fill();
      }
    }
    g.beginPath();g.arc(0,0,2.2,0,tau);g.fillStyle='white';g.fill();
    return k;
  }
  const band=stars.filter(s=>s.m<5.85);
  const compactBand=band.filter(s=>s.m<4.85);
  let stripKey='',sites=[];
  function pick(x,y){return sites.find(p=>Math.hypot(x-p.x,y-p.y)<p.r)?.id}
  function surface(el,s,large,magnify,options){
    const {air,heading,pitch,selected,clean}=options;
    if(large)sites=[];
    // Rotating the space camera does not change the ground panorama.
    if(!large){
      const key=[window.i18n.language,s.spin,s.solar,air,selected,clean,el.clientWidth,el.clientHeight].join();
      if(stripKey===key)return;
      stripKey=key;
    }
    const dims=setup(el);if(!dims)return;
    const {g,w,h}=dims,sh=wrap(s.sunHour),st=wrap(s.starHour);
    const altitude=90-Math.abs(sh),east=sh<0,center=w/2;
    const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
    const day=smooth(-4,26,altitude),dusk=smooth(-18,-1,altitude)*(1-smooth(5,28,altitude));
    const horizon=h*((large?.73:.80)+pitch),zenith=h*((large?.24:.36)+pitch);
    // At latitude zero, North = sin(dec), West = cos(dec)sin(H), Up = cos(dec)cos(H).
    // Project the hemisphere stereographically about the horizontal gaze axis.
    const cs=Math.cos(heading),sn=Math.sin(heading),rx=(w-32)/2,ry=horizon-zenith;
    function project(west,north,up){
      const d=1+west*sn-north*cs;
      if(d<.0001)return [Infinity,Infinity];
      return [center+rx*(west*cs+north*sn)/d,horizon-ry*up/d];
    }
    const equator=t=>project(Math.sin(t*rad),0,Math.cos(t*rad));
    const [sunX,sunY]=equator(sh),[starX,starY]=equator(st);
    const [eastX]=equator(-90),[westX]=equator(90);
    const pointOnScreen=(x,y)=>x>=-20&&x<=w+20&&y>=-20&&y<=h+20;

    const bandFill=(colors,amount)=>{
      if(amount<=.002)return;
      const grad=g.createLinearGradient(0,0,0,horizon);
      for(const [i,col] of colors.entries())grad.addColorStop([0,.55,.86,1][i],col);
      g.globalAlpha=amount;g.fillStyle=grad;g.fillRect(0,0,w,h);
    };
    g.fillStyle='#010207';g.fillRect(0,0,w,h);
    if(air){
    bandFill(['#010207','#040810','#0b1523','#192536'],1);
    bandFill(['#101636','#384977','#ac7970','#ffaf65'],dusk);
    bandFill(['#134687','#3f93d3','#93cce9','#deebef'],day);
    g.globalAlpha=1;
    }
    function haze(x,y,r,colors,alpha){
      if(alpha<=.002||!Number.isFinite(x+y))return;
      const a=g.createRadialGradient(x,y,0,x,y,r);
      colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));
      g.globalAlpha=alpha;g.fillStyle=a;g.fillRect(0,0,w,h);g.globalAlpha=1;
    }
    if(air)haze(east?eastX:westX,horizon,Math.min(w*.85,h*2.2),['#ffefa8','#ff994997','#f2784100'],dusk);
    const night=air?1-smooth(-16,-1,altitude):1;
    if(night>.002){
      const co=Math.cos(s.turn),si=Math.sin(s.turn);
      for(const star of (large?band:compactBand)){
        const up=co*star.x+si*star.y;
        if(up<0)continue;
        const west=si*star.x-co*star.y;
        const d=1+west*sn-star.z*cs;
        if(d<.0001)continue;
        const x=center+rx*(west*cs+star.z*sn)/d,y=horizon-ry*up/d;
        if(x<0||x>w||y<0||y>horizon)continue;
        point(g,x,y,star,night*(air?.22+.78*up:1)*(large?.94:.7),large?.98:.78);
      }
      g.globalAlpha=1;
    }
    const line=(x,y,X,Y,color,dash=[])=>{
      g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=color;g.lineWidth=1;g.setLineDash(dash);g.stroke();g.setLineDash([]);
    };
    function label(t,x,y,col,size=11,align='center'){
      g.font='600 '+size+'px "Microsoft YaHei",sans-serif';g.textAlign=align;g.fillStyle=col;
      g.shadowColor='#03162dbb';g.shadowBlur=5;g.fillText(t,x,y);g.shadowBlur=0;
    }
    // Ground observers see a luminous disc. Granulation belongs in the space view.
    const sunR=large?Math.min(18,h*.041):7;
    if(altitude>=0&&pointOnScreen(sunX,sunY)){
      const x=sunX,y=sunY;
      if(large)sites.push({x,y,id:'sun',r:sunR+3});
      if(air)haze(x,y,sunR*7,['#fffcecbc','#fffbd134','#ffedbf0c','#fff9f000'],1);
      if(air)haze(x,y,sunR*2.6,['#ffffff','#ffed9ccc','#ffd97b00'],.88);
      g.fillStyle=altitude<6?'#fff1b7':'#fffef4';
      g.beginPath();g.arc(x,y,sunR,0,tau);g.fill();
    }
    function skyArc(at){
      let drawing=false;
      g.beginPath();
      for(let i=-90;i<=90;i++){
        const [x,y]=at(i);
        if(Math.abs(x)>w*5||Math.abs(y)>h*5){drawing=false;continue}
        if(drawing)g.lineTo(x,y);else g.moveTo(x,y);
        drawing=true;
      }
    }
    skyArc(equator);
    g.strokeStyle='#e3f7ff87';g.setLineDash([3,5]);g.stroke();g.setLineDash([]);
    skyArc(i=>project(0,Math.sin(i*rad),Math.cos(i*rad)));
    g.strokeStyle='#d0fff5aa';g.setLineDash([5,3]);g.stroke();g.setLineDash([]);
    if(Math.abs(sn)<.01)line(center,large?38:21,center,zenith,'#ddffefaa',[5,3]);
    const bearing=(Math.round(heading/rad+180)%360+360)%360;
    label(large?(heading||pitch?tx('方位 ')+bearing+'°':tx('当地子午线 · 天顶')):tx('子午线'),center,large?26:15,'#f1fffc',large?12:10);
    land(g,w,h,large,day,dusk,east,heading,pitch,air);
    const markerY=starY+Math.min(large?34:17,Math.max(0,horizon-8-starY));
    if(Math.abs(st)<=90&&pointOnScreen(starX,starY)){
      const x=starX,top=starY,r=large?7:4;
      const y=markerY;
      if(large)sites.unshift({x,y,id:'star',r:10});
      line(x,top,x,y-r,'#e3dfff',[2,2]);
      g.save();g.translate(x,y);g.rotate(Math.PI/4);
      g.fillStyle='#13244688';g.strokeStyle='#eeeaff';g.lineWidth=1.45;
      g.fillRect(-r*.72,-r*.72,r*1.44,r*1.44);g.setLineDash([3,1.5]);
      g.strokeRect(-r*.72,-r*.72,r*1.44,r*1.44);g.restore();
      if(large&&y<h*.54)label(tx('恒星方向'),x+(x>w*.73?-14:14),y+4,'#f3f0ff',11,x>w*.73?'right':'left');
    }
    if(selected){
      const x=selected==='star'?starX:selected==='sun'?sunX:center;
      const y=selected==='star'?markerY:selected==='sun'?sunY:zenith;
      if(pointOnScreen(x,y)&&(selected==='star'?Math.abs(st)<=90:selected==='sun'?altitude>=0:true)){
        g.save();g.strokeStyle=selected==='star'?blue:selected==='sun'?gold:red;
        g.lineWidth=1.6;g.shadowColor=g.strokeStyle;g.shadowBlur=6;
        g.beginPath();g.arc(x,y,selected==='star'?(large?11:7):sunR+5,0,tau);g.stroke();g.restore();
      }
    }
    if(large&&clean)return;
    if(large){
      // Relative hour angles share one ruler. Keep the sight line to the sun clear.
      const k=magnify?lensScale(Math.max(Math.abs(sh),Math.abs(st))):1;
      const near=k>=1.05;
      const nightOnly=Math.abs(sh)>90&&Math.abs(st)>90;
      const tight=w<390,edge=tight?13:21;
      const tickY=h-(h<300?30:40),half=Math.min(145,w/2-(tight?88:110));
      const fade=g.createLinearGradient(0,h-105,0,h);
      fade.addColorStop(0,'#03060a00');fade.addColorStop(.62,'#030609be');fade.addColorStop(1,'#030508ef');
      g.fillStyle=fade;g.fillRect(0,h-105,w,105);
      if(eastX>=0&&eastX<w)label(tx('东'),eastX,Math.min(horizon+12,h-87),'#f8fbff',12);
      if(westX>=0&&westX<w)label(tx('西'),westX,Math.min(horizon+12,h-87),'#f8fbff',12);
      if(nightOnly){
        label(tx('太阳和参考恒星均在地平线下'),center,tickY+4,'#b8c5dc',12);
      }else{
        line(center-half,tickY,center+half,tickY,'#ebf7ff4d');
        for(let i=-12;i<=12;i++){
          const x=center+i*half/12,size=i%3?2.3:4.4;
          line(x,tickY-size,x,tickY+size,'#d6eeff66');
        }
        line(center,tickY-16,center,tickY+16,'#82eac3');
        for(const [angle,col,title,isSun] of [[sh,gold,tx('太阳'),true],[st,blue,tx('恒星方向'),false]]){
          const x=isSun?edge:w-edge,align=isSun?'left':'right';
          const visible=Math.abs(angle)<=90;
          const value=!visible?tx('地平线下'):Math.abs(angle)<.0005?tx('过中天'):(angle<0?tx('东 '):tx('西 '))+Math.abs(angle).toFixed(3)+'°';
          label(title,x,tickY-5,col,11,align);
          g.font='600 '+(tight?12:14)+'px Consolas,"Microsoft YaHei",monospace';
          g.fillStyle='#f6f9ff';g.textAlign=align;g.fillText(value,x,tickY+15);
          if(!visible)continue;
          const mark=center+angle*k/90*half,y=tickY+(isSun?-8:8);
          if(large)sites.unshift({x:mark,y,id:isSun?'sun':'star',r:9});
          if(selected===(isSun?'sun':'star')){
            g.strokeStyle=col;g.beginPath();g.arc(mark,y,6.8,0,tau);g.stroke();
          }
          line(mark,tickY,mark,y,col);
          g.fillStyle=col;g.save();g.translate(mark,y);
          if(isSun){g.beginPath();g.arc(0,0,3.6,0,tau);g.fill()}
          else{g.rotate(Math.PI/4);g.fillRect(-3,-3,6,6)}
          g.restore();
        }
        label(near?tx('过线特写 ×')+Number(k.toFixed(1)):tx('原角度'),center,tickY-22,'#93efd1',10);
      }
    }else{
      label(tx('东'),15,h-7,'#f6fbff');label(tx('西'),w-15,h-7,'#f6fbff');
    }
  }
  return {ready,field,pole,surface,pick};
}
