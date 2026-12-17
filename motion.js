// Uniform, circular, prograde reference orbit. Seconds are elapsed SI seconds.
function dayMotion(){
  const day=86400, year=365.25636*day, sid=1/(1/day+1/year);
  const ta=2*Math.PI,deg=ta/360;
  const close=(x,y)=>Math.abs(x-y)<1e-6;
  const solarPeriod=factor=>1/(1/sid-factor/year);
  function state(t,factor=1){
    const period=solarPeriod(factor);
    const spin=t/sid,orbit=t/year*factor,solar=t/period;
    // Keep complete turns at their endpoint, including the last frame before noon.
    function cycle(n){
      if(n>0&&Math.abs(n-Math.round(n))<1e-11)return 1;
      return n-Math.floor(n);
    }
    const signed=n=>((n*360+180)%360+360)%360-180;
    return {t,period,spin,orbit,solar,solarOffset:signed(solar),starOffset:signed(spin),
      gap:Math.abs(signed(solar)),turn:spin*ta,a:orbit*ta,sweep:cycle(solar)*ta,
      noon:close(t,period),star:close(t,sid),elapsed:cycle(solar)*360,
      sunHour:cycle(solar)*360,starHour:cycle(spin)*360};
  }
  function scale(factor){
    const period=solarPeriod(factor),split=factor!==0;
    const first=Math.min(sid,period),end=Math.max(sid,period);
    const point=split?7000:10000;
    const middle=Math.round(point*period/2/first);
    function at(v){
      if(v===middle)return period/2;
      if(v===point)return first;
      if(v===10000)return end;
      return v<point?first*v/point:first+(end-first)*(v-point)/(10000-point);
    }
    const pos=t=>t<=first?point*t/first:point+(10000-point)*(t-first)/(end-first);
    return {period,split,first,end,point,middle,at,pos};
  }
  return {day,year,sid,ta,deg,close,solarPeriod,state,scale};
}
