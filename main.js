// A trefoil tube sampled along its tangent and local normal.
function knot(rows,cols){
  const {sin,cos,hypot,PI}=Math, points=[];
  function path(t){
    const r=2.16+.92*cos(3*t);
    return [r*cos(2*t),r*sin(2*t),1.14*sin(3*t)];
  }
  for(let i=0;i<rows;i++){
    const t=i*2*PI/rows, [x,y,z]=path(t), q=path(t+.001);
    let a=q[0]-x,b=q[1]-y,c=q[2]-z;
    const len=hypot(a,b,c);
    a/=len;b/=len;c/=len;
    const s=hypot(a,b), nx=-b/s,ny=a/s;
    for(let j=0;j<cols;j++){
      const v=j*2*PI/cols+.42*sin(t*3), h=.71*cos(v),g=.71*sin(v);
      const px=x+h*nx-g*c*ny,py=y+h*ny+g*c*nx,pz=z+g*s;
      const light=.5+.5*cos(v-1.15);
      const tone=.5+.5*cos(2*t-.7);
      const rgb=[90+tone*36+light*42,118+tone*120+light*15,255-tone*43];
      points.push({x:px,y:py,z:pz,light,color:'rgb('+rgb.map(Math.round).join(',')+')',
        size:(j%7===0?1.32:1)*(.75+light*.4),dx:0,dy:0,vx:0,vy:0});
    }
  }
  return points.sort((a,b)=>a.z-b.z);
}
function project(p,phase){
  const spin=.36+.12*Math.sin(phase), tilt=.28+.15*Math.cos(phase);
  const u=p.x*Math.cos(spin)-p.y*Math.sin(spin),v=p.x*Math.sin(spin)+p.y*Math.cos(spin);
  return [u,v*Math.cos(tilt)-p.z*Math.sin(tilt),p.z*Math.cos(tilt)+v*Math.sin(tilt)];
}
if(typeof document!=='undefined'){
  const $=id=>document.getElementById(id);
  let cn=false;
  const translated=document.querySelectorAll('[data-cn]');
  translated.forEach(el=>el.dataset.en=el.innerHTML);
  $('lang').onclick=()=>{
    cn=!cn;
    document.documentElement.lang=cn?'zh-CN':'en';
    translated.forEach(el=>el.innerHTML=cn?el.dataset.cn:el.dataset.en);
    $('lang').textContent=cn?'EN':'中文';
    setMotionLabel();
  };
  const scores=Array.from({length:32},(_,i)=>[Math.sin(2.1*i)+.71*Math.cos(.88*i),Math.cos(1.6*i)+.65*Math.sin(.6*i)]);
  function experiment(){
    const k=+$('k').value, d=+$('drift').value/100;
    function picks(weight){
      return new Set(scores.map(([a,b],i)=>({i,value:a*(1-weight)+b*weight}))
          .sort((x,y)=>y.value-x.value).slice(0,k).map(item=>item.i));
    }
    const a=picks(0), b=picks(d);
    const common=[...a].filter(i=>b.has(i)).length;
    $('ko').value=k;$('do').value=$('drift').value+'%';
    $('overlap').value=common+' / '+k+'  ·  '+Number((100*common/k).toFixed(1))+'%';
    function render(id,classAt){
      $(id).replaceChildren(...scores.map((_,i)=>{
        const el=document.createElement('i');el.className=classAt(i);return el;
      }));
    }
    render('a',i=>a.has(i)?'hit':'');
    render('b',i=>a.has(i)?(b.has(i)?'hit':'old'):(b.has(i)?'miss':''));
  }
  $('k').oninput=$('drift').oninput=experiment;
  experiment();
  const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
  const points=knot(330,35);
  const pointer={down:false,x:0,y:0,inside:false};
  let w,h,phase=0,visible=true,frame=0,previous=0;
  let paused=matchMedia('(prefers-reduced-motion: reduce)').matches;
  function setMotionLabel(){
    $('motion').textContent=paused?'▶':'Ⅱ';
    $('motion').ariaLabel=cn?(paused?'播放动画':'暂停动画'):(paused?'Play animation':'Pause animation');
  }
  function request(){
    if(!frame&&visible) frame=requestAnimationFrame(draw);
  }
  $('motion').onclick=()=>{paused=!paused;setMotionLabel();request()};
  setMotionLabel();
  new ResizeObserver(()=>{
    const ratio=Math.min(devicePixelRatio,2);
    w=canvas.clientWidth;h=canvas.clientHeight;
    canvas.width=w*ratio;canvas.height=h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    if(visible)request();
    else draw(performance.now(),true);
  }).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)request()}).observe(canvas);
  function locate(e){
    const rect=canvas.getBoundingClientRect();
    pointer.x=e.clientX-rect.left;pointer.y=e.clientY-rect.top;
    pointer.inside=true;request();
  }
  canvas.onpointerdown=e=>{
    if(!e.isPrimary)return;
    canvas.setPointerCapture(e.pointerId);locate(e);pointer.down=true;
    pointer.ox=pointer.x;pointer.oy=pointer.y;
  };
  canvas.onpointermove=e=>{if(e.isPrimary)locate(e)};
  canvas.onpointerup=canvas.onpointercancel=()=>{pointer.down=false;pointer.inside=false;request()};
  canvas.onpointerleave=()=>{if(!pointer.down)pointer.inside=false};
  function draw(now,still=false){
    frame=0;
    if(!w||(!visible&&!still))return;
    if(!paused)phase+=Math.min(50,now-previous)*.00049;
    previous=now;
    const scale=Math.min(w/7.95,h/8.2),size=Math.max(1.28,scale*.033);
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle='#507394';ctx.globalAlpha=.44;
    for(let x=w/2%26;x<w;x+=26)for(let y=h/2%26;y<h;y+=26)ctx.fillRect(x,y,1,1);
    let moving=false;
    for(const p of points){
      const [u,v,z]=project(p,phase),x=w*.52+u*scale,y=h*.467+v*scale;
      let tx=0,ty=0;
      if(pointer.down||(!paused&&pointer.inside)){
        const ax=x-(pointer.down?pointer.ox:pointer.x),ay=y-(pointer.down?pointer.oy:pointer.y);
        const weight=Math.exp(-(ax*ax+ay*ay)/(scale*scale*(pointer.down?2.8:1.05)));
        tx=weight*(pointer.down?pointer.x-pointer.ox:ax*.53);
        ty=weight*(pointer.down?pointer.y-pointer.oy:ay*.53);
      }
      p.vx=.78*p.vx+.09*(tx-p.dx);p.vy=.78*p.vy+.09*(ty-p.dy);
      p.dx+=p.vx;p.dy+=p.vy;
      if(Math.abs(p.vx)+Math.abs(p.vy)+Math.abs(p.dx)+Math.abs(p.dy)>.1)moving=true;
      ctx.globalAlpha=Math.max(.11,Math.min(1,.44+z*.18+p.light*.35));
      ctx.fillStyle=p.color;
      const r=size*p.size;
      ctx.fillRect(x+p.dx,y+p.dy,r,r);
    }
    if(!paused||moving)request();
  }
}
