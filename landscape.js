// Deterministic relief. Bake a depth panorama once and blend lighting passes at runtime.
function mountainPanorama(){
  const W=1620,H=240,side=256;
  const noise=new Float32Array(side*side);
  let seed=387;
  for(let i=0;i<noise.length;i++){seed=seed*16807%2147483647;noise[i]=seed/2147483647}
  const mix=(a,b,f)=>a+(b-a)*f;
  const limit=x=>Math.max(0,Math.min(1,x));
  function field(x,y){
    const a=Math.floor(x),b=Math.floor(y),i=a&255,j=(a+1)&255,u=(b&255)*256,v=((b+1)&255)*256;
    x-=a;y-=b;x*=x*(3-2*x);y*=y*(3-2*y);
    return mix(mix(noise[u+i],noise[u+j],x),mix(noise[v+i],noise[v+j],x),y);
  }
  function relief(x,z){
    let total=0,amp=1;
    for(let j=0;j<7;j++){
      const ridge=1-Math.abs(2*field(x,z)-1);
      total+=amp*ridge*ridge;
      const a=x*1.79+z*1.12;
      z=z*1.79-x*1.12;x=a;
      amp*=.52;
    }
    return total;
  }
  let maps,clouds;
  function skyVeil(){
    const veil=document.createElement('canvas');veil.width=1024;veil.height=128;
    const ctx=veil.getContext('2d'),img=ctx.createImageData(1024,128),p=img.data;
    for(let i=0;i<1024*128;i++){
      const x=i%1024/80,y=(i>>10)/11;
      const height=field(x*.65,y*.45)+.5*field(x*2,y*2)+.25*field(x*5,y*4);
      const k=i*4;p[k]=255;p[k+1]=250;p[k+2]=242;
      p[k+3]=Math.max(0,(height-.87)*80)*Math.sin(Math.PI*y*11/128);
    }
    ctx.putImageData(img,0,0);return veil;
  }
  function bake(){
    const depth=new Float32Array(W*H);
    const normal=new Float32Array(W*H);
    const light=new Float32Array(W*H);
    depth.fill(-1);
    // Sweep near to far. Store only the face visible above the previous ridge.
    const edge=new Int16Array(W).fill(H);
    const last=new Float32Array(W);
    for(let j=0;j<190;j++){
      const t=j/189;
      let prev=0;
      for(let i=0;i<W;i++){
        const u=i/W,x=u*(6+6*t)+31,z=t*6+12;
        const valley=.39+.5*Math.abs(2*u-1);
        const m=relief(x,z)*.43+field(x*.67,z*.61)*.65;
        const peak=Math.exp(-((u-.295)**2)/.005)+.64*Math.exp(-((u-.86)**2)/.0036);
        const top=H*(1.17-.58*t-.31*m*valley-.09*m-.22*peak*t+.09*Math.cos(9*u+3*t));
        const dx=(top-prev)*.42,dz=(top-last[i])*.12;
        prev=last[i]=top;
        const inv=1/Math.sqrt(1+dx*dx+dz*dz);
        for(let y=Math.max(0,Math.round(top));y<edge[i];y++){
          const k=y*W+i;depth[k]=t;normal[k]=dx*inv;light[k]=inv;
        }
        edge[i]=Math.min(edge[i],Math.max(0,Math.round(top)));
      }
    }
    return [0,1,2,3].map(pass=>{
      const el=document.createElement('canvas');el.width=W;el.height=H;
      const ctx=el.getContext('2d'),img=ctx.createImageData(W,H),p=img.data;
      for(let k=0;k<W*H;k++){
        const t=depth[k];if(t<0)continue;
        const fog=t*t,d=light[k],x=normal[k],y=Math.floor(k/W)/H;
        const rough=(noise[k&65535]-.5)*(1-.72*fog);
        const lit=pass===1?Math.max(0,d*.87-.12*x):Math.max(0,d*.32+x*(pass===2?-.86:.86));
        const high=limit((.26-y)*12+rough*1.3);
        const shade=(.13+.87*lit)*(1-.65*fog);
        let r,g,b;
        if(pass===0){
          r=1+fog*10+d*2;g=3+fog*15+d*3;b=7+fog*23+d*6;
        }else if(pass===1){
          const stone=shade*(1+rough*.21);
          r=8+96*stone+fog*100;g=24+93*stone+fog*122;b=33+88*stone+fog*144;
          const snow=high*(.38+.62*lit);
          r=mix(r,245,snow);g=mix(g,248,snow);b=mix(b,255,snow);
        }else{
          const warm=shade*(.43+high*.97+rough*.36);
          r=8+102*warm+fog*135;g=10+46*warm+fog*87;b=21+19*warm+fog*80;
        }
        p[k*4]=r;p[k*4+1]=g;p[k*4+2]=b;p[k*4+3]=255;
      }
      ctx.putImageData(img,0,0);return el;
    });
  }
  return function draw(g,w,h,large,day,dusk,east,heading=0,pitch=0,air=true){
    if(!maps)maps=bake();
    const height=h*(large?.39:.43);
    const shift=w*((heading/Math.PI%2+2)%2),y=h-height+pitch*h;
    if(air&&day+dusk>.02){
      if(!clouds)clouds=skyVeil();
      g.globalAlpha=Math.min(1,day+dusk);
      g.drawImage(clouds,0,y-h*.21,w,h*.28);
    }
    const pass=(i,a)=>{
      if(a<=.002)return;
      g.globalAlpha=a;
      g.drawImage(maps[i],-shift,y,w,height);
      if(shift>0){
        g.save();g.translate(2*w-shift,0);g.scale(-1,1);g.drawImage(maps[i],0,y,w,height);g.restore();
        if(shift>w)g.drawImage(maps[i],2*w-shift,y,w,height);
      }
    };
    pass(0,1);pass(east?2:3,dusk);pass(1,day);
    g.globalAlpha=1;
    if(pitch<0){g.fillStyle='#080e15';g.fillRect(0,y+height-1,w,h)}
    const fade=g.createLinearGradient(0,h-height*.55,0,h);
    fade.addColorStop(0,'#02071000');fade.addColorStop(1,'#01050cc9');
    g.fillStyle=fade;g.fillRect(0,h-height*.55,w,height*.55);
  };
}
