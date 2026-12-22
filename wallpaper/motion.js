'use strict';
(() => {
  const P=window.Portrait;
  const {tau, glow, red, rose, warm, pearl, heart, star, clamp, smooth, mix, random, buffer, ramp}=P;
  const el=document.getElementById('scene'), art=document.getElementById('art');
  const g=el.getContext('2d',{alpha:false});
  const options=window.CHARA;
  const query=new URLSearchParams(location.search);
  const cast=window.createCast(options,query);
  const rehearsal=query.has('preview') && query.has('transformation');
  if(rehearsal)cast.pick('chara','natural');
  const rng=random(13072025), range=(a,b)=>mix(a,b,rng());
  const s={t:0,lookX:0,lookY:0,dark:+(cast.profile()!=='natural'),pulse:0,flash:0,light:1,focus:0,iris:cast.profile(),previous:null,blend:1};
  const swapEnabled=()=>rehearsal || !!(options.swapStory??options.holdStory);
  const formEnabled=()=>s.iris==='forms'?cast.active('secondform'):
    (s.iris==='natural'||s.iris==='eclipse') && swapEnabled() && cast.active('storyform');
  let shadowPhase=+(s.iris==='demons' && cast.active('demonshadow'));
  s.shade=shadowPhase;
  s.bloom=+(s.iris==='storyfell' && cast.active('blackrose'));
  s.roseTime=0;s.form=+formEnabled();
  const view={x:0,y:0,sc:1};
  const mouse={x:0,y:0,idle:50,held:false};
  const shake={x:0,y:0};
  let W=1920,H=1080,unit=1,sceneWidth=1920;
  let camX=0,camY=0,nextLook=3,fixX=0,fixY=0;
  let running=false,paused=false,frame=0,last=0,acc=0;
  let demo=!rehearsal && query.has('demo');
  let demonstrationTime=0;
  const sparks=[],bursts=[],dust=[],trail=[];
  // Cache the small particle textures. No blur pass per frame.
  const hotShard=buffer(136,66,c=>{
    c.globalCompositeOperation='screen';
    glow(c,red,70,33,64,33,.88); glow(c,warm,79,33,39,12,.98);
    c.fillStyle=ramp(c,20,33,103,33,[[0,'#ff071600'],[.47,'#ff2915bb'],[.86,'#ffb366'],[1,'#ffebe0']]);
    c.beginPath(); c.moveTo(20,34); c.lineTo(91,29); c.lineTo(103,32); c.lineTo(84,36); c.closePath(); c.fill();
  });
  const softShard=buffer(108,96,c=>{
    glow(c,red,52,48,53,48,.85); glow(c,rose,56,48,25,18,.74);
    glow(c,warm,63,46,16,10,.85);
  });
  const moteLight=buffer(64,64,c=>{
    const fall=c.createRadialGradient(32,32,0,32,32,32);
    for(const [at,color] of [[0,'#fff4f3'],[.15,'#ffabc9'],[.26,'#f64b8992'],[.49,'#ef125032'],[1,'#de164300']])fall.addColorStop(at,color);
    c.fillStyle=fall;c.fillRect(0,0,64,64);
  });
  function size() {
    W=Math.max(1,innerWidth); H=Math.max(1,innerHeight);
    const dpr=Math.min(window.devicePixelRatio || 1,1.8,Math.sqrt(3340000/(W*H)));
    el.width=Math.max(1,Math.round(W*dpr)); el.height=Math.max(1,Math.round(H*dpr));
    // Screen-space particles retain their apparent size on a vertical monitor.
    unit=Math.min(W/1000,H/900)*.86;
    sceneWidth=W/unit;
    trail.length=sparks.length=bursts.length=dust.length=0;
    for(let i=0;i<Math.min(240,Math.ceil(151*W*H/(1920*1080*unit*unit)));i++) dust.push(mote(true));
    if(mouse.idle>5){mouse.x=W*.55;mouse.y=H*.53;}
  }
  function mote(initial) {
    const z=rng()**1.45, angle=range(-.36,.74);
    return {
      x:range(-105,sceneWidth+105), y:initial?range(-25,H/unit+35):H/unit+range(26,102),
      z, a:range(.28,.92), seed:range(0,tau), angle, rate:range(.68,1.8),
      scale:range(.36,1.36), speed:range(30,65)*(1+1.62*z), flare:rng()<.07,
      soft:z>.865
    };
  }
  function paintDust(dt) {
    const t=s.t, heat=s.dark, u=unit;
    const story=P.storyWeight(s);
    const demons=s.iris==='demons';
    const count=Math.floor(dust.length*clamp(options.embers/100));
    if(count===0) return;
    g.save(); g.globalCompositeOperation='screen'; g.scale(u,u);
    for(let i=0;i<count;i++){
      let m=dust[i];
      const a=m.angle+.24*Math.cos(t*m.rate+m.seed);
      const v=m.speed*(1+.58*heat+1.3*s.flash);
      m.x+=dt*Math.sin(a)*v; m.y-=dt*Math.cos(a)*v;
      if(m.y< -64 || m.x>sceneWidth+138 || m.x< -138) m=dust[i]=mote(false);
      const z=m.z, x=m.x+camX*(12-52*z), y=m.y+camY*(9-28*z);
      const beat=.64+.36*Math.sin(t*m.rate*2.7+m.seed*18);
      let alpha=clamp((.42+.63*beat)*m.a*(.78+.49*heat)*(.58+s.light*.53));
      if(story>0){
        const px=(x*u-view.x)/view.sc, py=(y*u-view.y)/view.sc;
        const d=Math.min(((px-641)/433)**2,((px-1540)/182)**2)+((py-536)/185)**2;
        alpha*=1-story*(.24+.74*(1-smooth(d)));
        if(s.bloom>0)alpha*=1-.66*smooth(s.bloom);
      }
      const b=(.42+1.65*z)*m.scale*(1+.3*heat);
      if(demons){
        const px=x+12*Math.sin(t*.92+m.seed),py=y;
        const r=b*(m.soft?14:5.1);
        g.globalAlpha=alpha*(m.soft?.28:.65);
        g.drawImage(moteLight,px-r,py-r,2*r,2*r);
        if(m.flare&&beat>.69)star(g,px,py,6*b,.76,alpha*smooth((beat-.69)/.31));
        g.globalAlpha=1;
        continue;
      }
      g.save(); g.translate(x,y); g.rotate(a-1.5708);
      g.globalAlpha=alpha;
      if(m.soft) g.drawImage(softShard,-26*b,-20*b,52*b,40*b);
      else {
        const stretch=1+z*.87+s.flash;
        g.drawImage(hotShard,-14*b*stretch,-10*b,28*b*stretch,20*b);
      }
      g.restore();
      if(m.flare && !m.soft && beat>.7)star(g,x,y,10*b,.79,alpha*smooth((beat-.7)/.3));
    }
    g.restore();
  }
  // Falling silk. A separate seed keeps the three original idle scenes
  // identical. Project each petal's turn over its curved falling path.
  let rosePetal;
  const petalSeed=random(618368);
  const scatter=Array.from({length:34},()=>({
    x:petalSeed(), y:petalSeed(), phase:petalSeed()*tau, z:petalSeed()**1.5,
    spin:.74+petalSeed()*.96, speed:.072+petalSeed()*.081
  }));
  function paintPetals(){
    const progress=smooth((s.bloom-.34)/.49);
    if(progress<=0||!options.embers)return;
    if(!rosePetal)rosePetal=buffer(136,106,c=>{
      const shape=new Path2D('M17 81 Q27 53 24 31 C21 9 54 3 71 22 C114 16 127 48 110 64 Q82 97 17 81Z');
      c.fillStyle=ramp(c,28,5,75,92,[[0,'#ff4962'],[.21,'#ee0d38'],[.55,'#ac0225'],[1,'#340323']]);
      c.fill(shape);
      c.fillStyle='#ff78858a';
      c.fill(new Path2D('M24 28 Q27 4 57 16 L71 22 Q36 10 24 28Z M71 22 C120 16 124 55 109 65 Q126 26 71 22Z'));
      c.fillStyle='#44011e92';
      c.fill(new Path2D('M17 81 Q70 70 97 37 Q68 97 17 81Z'));
      c.fillStyle='#ff314267';
      c.fill(new Path2D('M17 81 Q67 87 104 62 Q71 97 17 81Z'));
    });
    const t=s.roseTime,span=H/unit,n=Math.floor(Math.min(scatter.length,9+16*W/H)*clamp(options.embers/100));
    g.save();g.scale(unit,unit);
    for(let i=0;i<n;i++){
      const p=scatter[i],angle=t*p.spin+p.phase;
      const v=(p.y+t*p.speed*(1+p.z*.55))%1;
      const y=v*(span+184)-92+Math.sin(angle*2.35)*12;
      const x=p.x*sceneWidth+(v-.5)*206+Math.sin(angle)*(57+43*p.z)+camX*(12-52*p.z);
      const px=(x*unit-view.x)/view.sc,py=(y*unit-view.y)/view.sc;
      const free=smooth((Math.min(((px-648)/493)**2,((px-1540)/230)**2)+((py-527)/217)**2-.48)*1.5);
      const a=progress*free*(.41+.49*p.z);
      if(a<.018)continue;
      const length=26+94*p.z*p.z;
      const curl=Math.cos(angle*2.47);
      g.save();g.translate(x,y);
      g.rotate(.73*Math.sin(angle*1.72)+p.phase+.29*t);
      g.scale(1,.17+.83*Math.abs(curl));
      g.globalAlpha=clamp(a*(.89+curl*.21));
      g.drawImage(rosePetal,-length*.5,-length*.39,length,length*.78);
      g.restore();
    }
    g.restore();
  }
  function makeSpark(x,y,angle,power,life) {
    if(sparks.length>=215) sparks.shift();
    sparks.push({x,y,vx:Math.cos(angle)*power,vy:Math.sin(angle)*power,life,age:0,
      size:range(.6,1.7),twist:range(-.72,.72),cube:rng()<.28});
  }
  function onEye(x,y) {
    return P.onEye(g,(x-view.x)/view.sc,(y-view.y)/view.sc,s);
  }
  function choose(next,immediate=false) {
    if(s.iris===next) return;
    s.previous=immediate?null:s.iris; s.iris=next; s.blend=immediate?1:0;
    s.form=+formEnabled();
    if(next==='storyfell'||s.previous!=='storyfell'){
      s.bloom=+(next==='storyfell' && cast.active('blackrose'));
      s.roseTime=0;
    }
    if(next==='demons')shadowPhase=s.shade=+cast.active('demonshadow');
    else if(s.previous!=='demons')shadowPhase=s.shade=0;
    if(!immediate)s.flash=Math.max(.22,s.flash);
    if(next==='demons'||next==='forms')for(const b of bursts)b.showHeart=false;
  }
  function erupt(x,y,big,showHeart=false) {
    if(bursts.length>=5) bursts.shift();
    // Measure in the same scaled coordinates as the click. Both ends of
    // the slash must stay past the farthest corner, even on a wide screen.
    const reach=big?Math.hypot(Math.max(x,sceneWidth-x),Math.max(y,H/unit-y))+12:0;
    bursts.push({x,y,big,a:0,showHeart,reach});
    s.flash=Math.max(s.flash,big?1:.24);
    const magnitude=clamp(options.embers/100);
    const n=Math.floor((big?92:35)*magnitude);
    for(let i=0;i<n;i++) makeSpark(x,y,i*tau/n+range(-.14,.14),range(110,big?970:495),range(.4,big?1.57:1.04));
  }
  function point(x,y) {
    if(mouse.held && (x-mouse.startX)**2+(y-mouse.startY)**2>144)mouse.dragged=true;
    if(mouse.idle<.24 && options.interact && (x-mouse.x)**2+(y-mouse.y)**2>9) {
      if(trail.length>36) trail.shift();
      trail.push({x:mouse.x/unit,y:mouse.y/unit,life:1});
    }
    mouse.x=x; mouse.y=y; mouse.idle=0;
  }
  // A completed click changes one choice. Pointer capture, drag detection
  // and cancellation are independent of frame rate and click duration.
  function press(pointerId) {
    if(!ready || !options.interact || mouse.held) return;
    mouse.held=true; mouse.pointerId=pointerId;
    mouse.startX=mouse.x; mouse.startY=mouse.y; mouse.dragged=false;
    mouse.eye=onEye(mouse.x,mouse.y);
  }
  function transform() {
    if(s.iris==='demons')cast.toggle('demonshadow');
    else if(s.iris==='storyfell')cast.toggle('blackrose');
    else if(s.iris==='forms')cast.toggle('secondform');
    else if(swapEnabled())cast.toggle('storyform');
    else {
      choose(cast.toggleExpression());
      erupt(mouse.x/unit,mouse.y/unit,true);
    }
  }
  function release(cancel=false) {
    if(!mouse.held)return;
    mouse.held=false;
    mouse.pointerId=undefined;
    if(cancel || mouse.dragged || !options.interact)return;
    if(rehearsal){transform();return;}
    const eye=onEye(mouse.x,mouse.y);
    if(mouse.eye && eye)choose(cast.next());
    else if(!mouse.eye && !eye)transform();
  }
  function updateGesture(dt) {
    // Animate towards the saved choice, even after pointerup or a pause.
    if(s.iris==='demons'){
      shadowPhase=clamp(shadowPhase+(cast.active('demonshadow')?dt/.32:-dt/.22));
      s.shade=smooth(shadowPhase);
    }
    s.form=clamp(s.form+(formEnabled()?dt/.38:-dt/.30));
    if(s.iris==='storyfell')s.bloom=clamp(s.bloom+(cast.active('blackrose')?dt/.96:-dt/.54));
    s.roseTime=s.bloom>0?s.roseTime+dt:0;
  }
  function interaction(dt) {
    const mx=mouse.x/unit,my=mouse.y/unit;

    g.save(); g.globalCompositeOperation='screen'; g.scale(unit,unit);
    if(trail.length && options.interact) {
      const first=trail[0];
      g.lineWidth=1.5; g.lineCap='round'; g.beginPath(); g.moveTo(first.x,first.y);
      for(const pt of trail) {
        pt.life-=dt*3.35;
        g.lineTo(pt.x,pt.y);
        glow(g,red,pt.x,pt.y,10,10,.16*clamp(pt.life));
      }
      g.lineTo(mx,my);
      g.strokeStyle='rgba(255,66,74,'+(.35*clamp(1-mouse.idle*4))+')'; g.stroke();
      while(trail.length && trail[0].life<0)trail.shift();
    }
    if(mouse.idle<1.6 && options.interact) {
      const factor=1-smooth(mouse.idle/1.6);
      glow(g,red,mx,my,161,161,.28*s.light*factor);
      glow(g,rose,mx,my,44,44,.20*s.light*factor);
    }
    for(let i=bursts.length-1;i>=0;i--) {
      const b=bursts[i]; b.a+=dt;
      const big=b.big, p=b.a/(big?1.26:1.04);
      if(p>1){bursts.splice(i,1);continue;}
      const q=1-p, x=b.x,y=b.y,rt=(big?656:182)*(1-q*q*q);
      g.save(); g.globalAlpha=q*q;
      glow(g,red,x,y,big?537:193,big?435:193,.88);
      glow(g,warm,x,y,big?721:153,big?11:7,.95);
      g.lineWidth=2.2*q; g.strokeStyle=big?'#fc6272':'#ff5164bd';
      g.beginPath(); g.arc(x,y,rt,0,tau); g.stroke();
      if(big) {
        const reach=b.reach;
        g.save(); g.translate(x,y); g.rotate(-.427);
        glow(g,red,0,0,Math.max(1723,reach*1.15),115,.86);
        glow(g,pearl,0,0,Math.max(1500,reach),5,.9*q);
        for(let j=0;j<6;j++){
          g.strokeStyle='rgba(255,68,72,'+(.72-j*.083)+')';g.lineWidth=2.5;
          const yy=(j%2?1:-1)*j*4;
          g.beginPath();g.moveTo(-reach,yy); g.lineTo(reach,yy); g.stroke();
        }
        g.restore();
      }
      g.restore();
      if(b.showHeart) {
        const yy=y-63*(1-q*q);
        const rad=28*(.84+.29*Math.sin(Math.min(1,p*2.9)*Math.PI))*smooth(p*14)*smooth(q*1.65);
        if(onEye(x*unit,yy*unit) || onEye(x*unit,(yy-rad)*unit)) b.showHeart=false;
        if(b.showHeart) {
          glow(g,red,x,yy,rad*2.52,rad*2.19,q);
          g.save();g.globalCompositeOperation='source-over'; g.globalAlpha=smooth(q*2);
          heart(g,x,yy,rad,.3);g.restore();
          star(g,x-rad*.56,yy-rad*.48,rad*.58,.97,q);
        }
      } else if(big) star(g,x,y,83*q*q,.27,q);
    }
    for(let i=sparks.length-1;i>=0;i--) {
      const a=sparks[i]; a.age+=dt;
      if(a.age>a.life){sparks.splice(i,1);continue;}
      const drag=Math.exp(-1.96*dt), q=1-a.age/a.life;
      a.vx*=drag; a.vy=a.vy*drag+115*dt;
      a.x+=a.vx*dt; a.y+=a.vy*dt;
      g.save(); g.translate(a.x,a.y);
      g.rotate(Math.atan2(a.vy,a.vx)+a.twist*a.age);
      g.globalAlpha=clamp(q*1.56);
      const r=a.size;
      if(a.cube && s.iris!=='demons') {
        glow(g,red,0,0,11*r,11*r,.88);
        g.fillStyle='#ff3e42'; g.fillRect(-2*r,-2*r,4*r,4*r);
      } else {
        const extent=(12+Math.hypot(a.vx,a.vy)*.079)*r;
        g.drawImage(hotShard,-extent*.65,-12*r,extent,24*r);
      }
      g.restore();
    }
    g.restore();
  }
  function autoPlay(dt) {
    // At any time, real input takes over from the optional guided preview.
    const prev=demonstrationTime;
    demonstrationTime=(demonstrationTime+dt)%15;
    const t=demonstrationTime;
    point(W*(.503+.264*Math.sin(t*.92)),H*(.51+.26*Math.sin(t*1.26)));
    if(t<prev)choose(cast.pick('chara','natural'));
    if(prev<2.60&&t>=2.60)choose(cast.pick('chara','eclipse'));
    if(prev<5.70&&t>=5.70){
      // Start each pass without Shadow, independent of the desktop setting.
      if(cast.active('demonshadow'))cast.toggle('demonshadow');
      choose(cast.pick('demons','natural'));
    }
    if(prev<8&&t>=8)transform();
    if(prev<10.36&&t>=10.36)choose(cast.pick('storyfell'));
    if(prev<1.24&&t>=1.24)erupt(mouse.x/unit,mouse.y/unit,false,true);
    for(const at of [11.60,14.26])if(prev<at&&t>=at)cast.toggle('blackrose');
  }
  function step(dt) {
    if(demo) autoPlay(dt);
    s.t+=dt; mouse.idle+=dt;
    updateGesture(dt);

    const t=s.t, phase=t%1.94;
    const bell=x=>Math.exp(-x*x);
    s.pulse=bell((phase-.35)*10)+.47*bell((phase-.59)*12);
    s.flash*=Math.exp(-5*dt);
    s.blend=Math.min(1,s.blend+dt*3.1);
    if(s.blend===1){
      s.previous=null;
      if(s.iris!=='demons')shadowPhase=s.shade=0;
      if(s.iris!=='storyfell'){s.bloom=0;s.roseTime=0;}
    }
    s.dark=mix(+(s.previous!=='natural'),+(s.iris!=='natural'),smooth(s.blend));
    if(s.iris==='natural' && s.form>0)s.dark=mix(s.dark,1,smooth(s.form));
    s.light=options.light/76;
    const watching=1-smooth((mouse.idle-3.1)/2.1);
    const x=clamp(mouse.x/W)*2-1, y=clamp(mouse.y/H)*2-1;
    if(t>nextLook){
      fixX=range(-.38,.26); fixY=range(-.26,.27);
      nextLook=t+range(1.7,4.4);
    }
    const tx=mix(fixX+.042*Math.sin(t*1.3),x,watching);
    const ty=mix(fixY+.042*Math.cos(t),y,watching);
    const follow=1-Math.exp(-dt*12.7), k=options.gaze/100;
    s.lookX=mix(s.lookX,tx*k,follow);s.lookY=mix(s.lookY,ty*k,follow);
    s.focus=mix(s.focus,watching*.34,1-Math.exp(-dt*6));
    camX=mix(camX,tx,1-Math.exp(-dt*3.1));camY=mix(camY,ty,1-Math.exp(-dt*3.1));
    const motion=options.parallax/100;
    const shadowZoom=s.shade*mix(+(s.previous==='demons'),+(s.iris==='demons'),smooth(s.blend));
    const zoom=1+motion*(.028+.005*Math.cos(t*.95)+.021*s.flash+.017*shadowZoom+.042*smooth(s.bloom));
    const sc=Math.max(W/1920,H/1080)*zoom, visible=W/sc;
    // The large iris stays centered on the upright display. Keep both eyes on 4:3.
    let anchor=mix(710,1014,smooth((visible-904)/489))-54*smooth((visible-1400)/400);
    // Let the blossom remain on screen next to the pupil in portrait mode.
    anchor-=83*smooth(s.bloom)*(1-smooth((visible-690)/420));
    anchor=Math.max(visible/2,Math.min(1920-visible/2,anchor));
    shake.x=Math.sin(t*109)*6*s.flash; shake.y=Math.cos(t*93)*4*s.flash;
    const dx=Math.min(0,Math.max(W-1920*sc,W*.5-sc*(anchor+motion*(camX*14+shake.x+Math.sin(t*.67)*3))));
    const dy=Math.min(0,Math.max(H-1080*sc,H*.5-sc*(540+motion*(camY*7+shake.y+Math.cos(t*1.03)*2.5))));
    view.x=dx;view.y=dy;view.sc=sc;
    s.centerX=(W*.5-dx)/sc;s.centerY=(H*.5-dy)/sc;
    s.frameWidth=visible;s.frameHeight=H/sc;
    g.setTransform(el.width/W,0,0,el.height/H,0,0);
    g.save(); g.translate(dx,dy); g.scale(sc,sc); P.render(g,s); g.restore();
    P.vignette(g,W,H);
    paintDust(dt);
    if(s.bloom>0)paintPetals();
    interaction(dt);
  }
  function tick(now) {
    if(!running) return;
    frame=requestAnimationFrame(tick);
    const elapsed=Math.min(.1,Math.max(0,(now-last)/1000));
    last=now; acc+=elapsed;
    const interval=1/options.fps;
    if(acc+.0001<interval) return;
    const dt=Math.floor((acc+.0001)/interval)*interval;
    acc=Math.max(0,acc-dt);
    step(Math.min(.1,dt));
  }
  function sync() {
    const active=!document.hidden&&!paused&&ready;
    if(active===running)return;
    running=active;
    if(active){last=performance.now();acc=0;frame=requestAnimationFrame(tick);}
    else {cancelAnimationFrame(frame);release(true);}
  }
  window.wallpaperPropertyListener={
    applyGeneralProperties(props) {
      if(Number(props.fps)>0)options.fps=Math.min(120,Math.max(1,Number(props.fps)));
    },
    applyUserProperties(props) {
      for(const k of ['gaze','parallax','embers','light']){
        if(props[k] && Number.isFinite(+props[k].value)) options[k]=100*clamp(+props[k].value/100);
      }
      if(props.interact)options.interact=[true,'true',1].includes(props.interact.value);
      if(props.swapStory){
        const enabled=[true,'true',1].includes(props.swapStory.value);
        if(enabled!==swapEnabled() && (s.iris==='natural'||s.iris==='eclipse'))release(true);
        options.swapStory=enabled;
      }
      const next=rehearsal?'natural':cast.apply(props);
      if(!options.interact || next!==s.iris)release(true);
      choose(next,s.t<.15);
    },
    setPaused(v){paused=!!v;sync();}
  };

  function input(e){
    if(demo){demo=false;release(true);}
    point(e.clientX,e.clientY);
  }
  const pointer=!!window.PointerEvent;
  const owner=e=>!mouse.held || e.pointerId===mouse.pointerId;
  window.addEventListener(pointer?'pointermove':'mousemove',e=>{if(owner(e))input(e);});
  window.addEventListener(pointer?'pointerdown':'mousedown',e=>{
    if(e.button!==0 || (mouse.held&&!demo))return;
    input(e); press(e.pointerId);
    if(mouse.held && pointer && el.setPointerCapture)try{el.setPointerCapture(e.pointerId);}catch(_){}
  });
  window.addEventListener(pointer?'pointerup':'mouseup',e=>{
    if(e.button===0 && owner(e)){input(e);release();}
  });
  const cancel=e=>{if(owner(e))release(true);};
  window.addEventListener('pointercancel',cancel);
  window.addEventListener('lostpointercapture',cancel);

  window.addEventListener('blur',()=>release(true));
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('resize',size);
  let ready=false, pair=null, loading=false;
  function loadPair() {
    const spots=options.forms.eyes;
    if(!Array.isArray(spots)||!spots.length||!spots.every(pt=>Array.isArray(pt)&&pt.length===2&&pt.every(v=>Number.isFinite(v)&&v>=0&&v<=1))){
      return Promise.reject(new Error('Missing or invalid eye coordinates'));
    }
    const load=files=>Promise.all(files.map(file=>new Promise((resolve,reject)=>{
      const img=new Image();
      img.onload=()=>resolve(img);
      img.onerror=()=>reject(new Error('Could not load image '+file));
      img.src=file;
    })));
    // Older installations used Italian filenames. Keep each pair together.
    return load(['form-base.png','form-alternate.png']).catch(()=>
      load(['forma-base.png','forma-adulta.png']).catch(()=>{
        throw new Error('Could not load form-base.png and form-alternate.png');
      })
    );
  }
  function start() {
    if(ready || loading) return;
    if(!art.naturalWidth){
      el.style.display='none'; document.getElementById('error').style.display='block'; return;
    }
    options.fps=Math.max(10,Math.min(120,+options.fps||30));
    if(options.forms && !pair){
      loading=true;
      loadPair().then(images=>{pair=images;},error=>{
        console.warn(error.message);
        options.forms=null;cast.unavailable();choose(cast.profile(),true);
      }).then(()=>{loading=false;start();});
      return;
    }
    P.init(art,pair); size(); ready=true;
    step(0); sync();
  }
  if(art.complete)start();
  else{art.addEventListener('load',start);art.addEventListener('error',start);}
})();
