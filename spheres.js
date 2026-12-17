// Orthographic sphere rasterizer. The body frame and the guides share one camera basis.
// Embedded images allow sampling canvas pixels directly from a local file URL.
function makeSpheres(){
  // An orthographic ray intersects the unit sphere at (X,Y,sqrt(1-X²-Y²)).
  // Keep all three maps on the GPU. Only the camera and rotation uniforms change.
  function planetRenderer(){
    const surface=document.createElement('canvas');
    const gl=surface.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false});
    if(!gl)return null;
    const program=gl.createProgram();
    function attach(type,source){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,source);gl.compileShader(shader);
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,`#version 300 es
      out vec2 p;
      void main(){
        p=vec2(gl_VertexID==1 ? 3. : -1.,gl_VertexID==2 ? 3. : -1.);
        gl_Position=vec4(p,0.,1.);
      }`);
    attach(gl.FRAGMENT_SHADER,`#version 300 es
      precision highp float;
      in vec2 p;
      out vec4 pixel;
      uniform sampler2D land,lights,cloud;
      uniform vec4 camera;
      uniform float offset,cloudDrift;
      void main(){
        float d=1.-dot(p,p);
        if(d<=0.){pixel=vec4(0.);return;}
        float D=sqrt(d);
        float z=dot(vec2(p.y,D),camera.xy);
        float B=p.y*camera.y-D*camera.x;
        float lon=atan(B,p.x);
        vec2 uv=vec2((lon+offset)*0.15915494309+.5,acos(clamp(z,-1.,1.))*.31830988618);
        // Filter the projected footprint without blurring the longitude seam.
        vec2 dx=dFdx(uv),dy=dFdy(uv);
        dx.x-=round(dx.x);dy.x-=round(dy.x);
        vec3 albedo=textureGrad(land,uv,dx*.68,dy*.68).rgb;
        vec3 night=textureGrad(lights,uv,dx*.64,dy*.64).rgb;
        vec2 weather=uv+vec2(cloudDrift,0.);
        float cl=min(.96,textureGrad(cloud,weather,dx*.74,dy*.74).r*1.11842105);
        float cloudShadow=textureGrad(cloud,weather+vec2(.0018,.0006),dx,dy).r;
        albedo*=1.-.18*cloudShadow;
        float incidence=dot(vec2(p.x,B),camera.zw);
        float lit=sqrt(max(0.,incidence+.032));
        float city=smoothstep(.025,.26,-incidence);
        float lightsMask=smoothstep(.075,.37,night.r);
        night*=vec3(.64,.59,.5)+lightsMask*vec3(1.8,1.51,1.16);
        float rim=pow(1.-D,3.9)*(.19+1.29*lit);
        float air=pow(1.-D,1.65)*lit;
        float twilight=pow(max(0.,1.-abs(incidence+.03)*9.),2.)*(1.-D*.6);
        float glint=pow(max(0.,(incidence+D)*inversesqrt(max(.002,2.-2.*camera.x*camera.w))),60.)*
          clamp((albedo.b-albedo.r)*5.6666667,0.,1.)*(1.-cl)*lit;
        vec3 color=albedo*((.068+1.16*lit)*(1.-cl))+night*city*(1.-cl*.64);
        color+=(cl*(14.+250.*lit)+rim*vec3(83.,160.,240.)+air*vec3(0.,62.,100.)+
          vec3(0.,2.,7.)+twilight*vec3(78.,31.,9.)+glint*vec3(102.,106.,114.))/255.;
        pixel=vec4(color,1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    for(const [i,pixels] of [day,night,clouds].entries()){
      gl.activeTexture(gl.TEXTURE0+i);
      gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,2048,1024,0,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.uniform1i(gl.getUniformLocation(program,['land','lights','cloud'][i]),i);
    }
    if(gl.getError()!==gl.NO_ERROR)return null;
    const camera=gl.getUniformLocation(program,'camera'),offset=gl.getUniformLocation(program,'offset');
    const drift=gl.getUniformLocation(program,'cloudDrift');
    surface.addEventListener('webglcontextlost',()=>{accelerate=null});
    return (size,yaw,elev,spin,light)=>{
      // Bucket sizes to avoid reallocating the drawing buffer on every zoom event.
      const side=Math.ceil(size/64)*64;
      if(surface.width!==side||surface.height!==side){
        surface.width=surface.height=side;gl.viewport(0,0,side,side);
      }
      gl.uniform4f(camera,Math.cos(elev),Math.sin(elev),Math.cos(yaw+light),Math.sin(yaw+light));
      gl.uniform1f(offset,(1.98-yaw-spin)%TAU);
      gl.uniform1f(drift,(-spin/TAU/60)%1);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return surface;
    };
  }
  let accelerate=null;
  const buffer=document.createElement('canvas'),ctx=buffer.getContext('2d',{willReadFrequently:true});
  const star=document.createElement('canvas'),sc=star.getContext('2d');
  const TAU=Math.PI*2;
  const loadMap=async url=>{
    const img=new Image();img.src=url;await img.decode();
    buffer.width=2048;buffer.height=1024;
    ctx.drawImage(img,0,0,2048,1024);
    return ctx.getImageData(0,0,2048,1024).data;
  };
  let day,night,clouds,sun,loaded=false;
  const ready=Promise.all(planetMaps.map(loadMap)).then(maps=>{
    [day,night,clouds,sun]=maps;
    try{accelerate=planetRenderer()}catch(e){console.warn('使用兼容绘制模式',e)}
    star.width=star.height=768;
    const pix=sc.createImageData(768,768);
    let grain=135;
    const random=()=>{grain=grain*16807%2147483647;return grain/2147483647};
    for(let y=0,k=0;y<768;y++)for(let x=0;x<768;x++,k+=4){
      const X=(x-383.5)/384,Y=(y-383.5)/384,z=1-X*X-Y*Y;
      if(z<=0)continue;
      const Z=Math.sqrt(z),i=(Math.floor(1024+Math.atan2(X,Z)*2048/TAU)+2048*Math.floor(1024*Math.acos(-Y)/Math.PI))*4;
      const source=(sun[i]+sun[i+1]*2+sun[i+2])/(4*255);
      const heat=(.29+.78*source+.125*(random()-.5))*(.56+.44*Z);
      pix.data[k]=Math.min(255,192+96*heat);
      pix.data[k+1]=48+162*heat;
      pix.data[k+2]=12+heat*heat*81;
      pix.data[k+3]=Math.min(255,z*60000);
    }
    sc.putImageData(pix,0,0);sun=null;
    // Bake the fine, irregular limb once, in the same coordinate frame as the disc.
    const corona=document.createElement('canvas');corona.width=corona.height=1152;
    const coronaCtx=corona.getContext('2d');coronaCtx.translate(576,576);
    for(let j=0;j<7500;j++){
      const a=random()*TAU,d=384+random()**3*(32+21*Math.cos(a*17)+9*Math.sin(a*31));
      coronaCtx.strokeStyle=j%5?'#ff78211a':'#ffdc8330';
      coronaCtx.beginPath();coronaCtx.moveTo(382*Math.sin(a),382*Math.cos(a));
      coronaCtx.lineTo(d*Math.sin(a+.005),d*Math.cos(a+.005));coronaCtx.stroke();
    }
    coronaCtx.drawImage(star,-384,-384);
    star.width=star.height=1152;sc.drawImage(corona,0,0);loaded=true;
  });
  const cache=new Map();
  function paint(c,surface,x,y,r){
    c.save();
    c.shadowColor='#247fef70';c.shadowBlur=Math.min(26,r*.21);
    c.drawImage(surface,x-r,y-r,r*2,r*2);
    c.shadowBlur=0;c.beginPath();c.arc(x,y,r,0,TAU);c.strokeStyle='#90d7ff66';c.lineWidth=Math.min(1.4,.58+r*.004);c.stroke();c.restore();
  }
  function earth(c,x,y,r,yaw,elev,spin,light,key='live'){
    if(!loaded||x+r<0||y+r<0||x-r>c.canvas.width||y-r>c.canvas.height)return;
    const size=Math.min(760,Math.ceil(r*(r>130?1.04:1.38))*2);
    if(accelerate&&(key==='live'||(key==='detail'&&size>120))){
      paint(c,accelerate(size,yaw,elev,spin,light),x,y,r);
      return;
    }
    let item=cache.get(key);
    const signature=[size,yaw,elev,spin,light].join('/');
    if(!item||item.sig!==signature){
      const surface=item?.surface||document.createElement('canvas');
      if(surface.width!==size||surface.height!==size)surface.width=surface.height=size;
      const context=surface.getContext('2d');
      const img=item?.img?.width===size?item.img:context.createImageData(size,size),out=img.data;
      const se=Math.sin(elev),ce=Math.cos(elev),sy=Math.sin(yaw+light),cy=Math.cos(yaw+light);
      for(let j=0,k=0;j<size;j++)for(let i=0;i<size;i++,k+=4){
        const X=(2*i+1)/size-1,Y=1-(2*j+1)/size,d=1-X*X-Y*Y;
        if(d<=0)continue;
        const D=Math.sqrt(d),Z=ce*Y+se*D,B=se*Y-ce*D;
        const u=(Math.atan2(B,X)-yaw-spin+1.98)/TAU+.5,v=Math.acos(Math.min(1,Math.max(-1,Z)))/Math.PI;
        const idx=4*((Math.floor(u*2048)&2047)+2048*Math.min(1023,Math.floor(v*1024)));
        const dot=X*cy+B*sy,lit=Math.sqrt(Math.max(0,dot+.032));
        const city=Math.min(1,Math.max(0,-dot*7)),cl=Math.min(.96,clouds[(idx&~8191)+((idx-4*Math.floor(spin/TAU/60*2048))&8191)]/228);
        const rim=(1-D)**3.9*(.19+1.29*lit),air=(1-D)**1.65*lit;
        const strength=(.068+1.16*lit)*(1-cl),white=cl*(14+250*lit);
        const twilight=Math.max(0,1-Math.abs(dot+.03)*9)**2*(1-D*.6);
        const glint=Math.max(0,(dot+D)/Math.sqrt(2+2*Math.max(-.999,-ce*sy)))**60*
          Math.max(0,Math.min(1,(day[idx+2]-day[idx])/45))*(1-cl)*lit;
        const dark=city*(1-cl*.64)*(.6+1.56*Math.min(1,Math.max(0,(night[idx]-18)/76)));
        out[k]=day[idx]*strength+night[idx]*dark+white+rim*83+twilight*78+glint*102;
        out[k+1]=day[idx+1]*strength+night[idx+1]*dark+white+rim*160+air*62+2+twilight*31+glint*106;
        out[k+2]=day[idx+2]*strength+night[idx+2]*dark+white+rim*240+air*100+7+twilight*9+glint*114;
        out[k+3]=Math.min(255,d*size*90);
      }
      context.putImageData(img,0,0);cache.set(key,{surface,img,sig:signature});item=cache.get(key);
    }
    paint(c,item.surface,x,y,r);
  }
  function solar(c,x,y,r,time=0){
    if(!loaded)return;
    const glow=c.createRadialGradient(x,y,r*.98,x,y,r*2.45);
    for(const [offset,col] of [[0,'#ffd078c9'],[.023,'#ff842fa1'],[.10,'#ff8a2849'],[.34,'#ff681414'],[1,'#ff7e0800']])glow.addColorStop(offset,col);
    c.fillStyle=glow;c.fillRect(x-r*3,y-r*3,6*r,6*r);
    c.save();c.translate(x,y);c.rotate(-time/86400*TAU/27);
    c.drawImage(star,-1.5*r,-1.5*r,r*3,r*3);c.restore();
  }
  return {ready,earth,solar,get renderer(){return accelerate?"WebGL 2":"Canvas 2D"}};
}
