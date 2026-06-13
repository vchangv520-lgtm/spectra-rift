/* ============ GALAXY — 飞船探索主页（驾驶飞船选关） ============ */
(function(){
  const TAU = Math.PI*2;
  let inited=false, renderer, scene, camera, raycaster;
  let starLayers=[], nebulae=[], planets=[], core, coreGlow, ship, shipFlames=[], shipLight, headLight, engineTrail;
  let loopHandle=null, hud, prompt, hint, navPointer, panel, crosshair, boostFx;
  let spawnNear=null;

  const LAND_DIST = 11;       // 距离行星多近可进入
  const BOUND = 90;           // 软边界半径
  const flight = {
    yaw:0, pitch:0,
    pos:new THREE.Vector3(0,4,72),
    vel:new THREE.Vector3(),
    forward:new THREE.Vector3(0,0,-1),
    mouse:{x:0,y:0}, keys:new Set(),
    nearest:null, nearestDist:1e9, canEnter:false, entering:false
  };

  /* ---------- 纹理 ---------- */
  let _starTex=null;
  function starTexture(){
    if(_starTex) return _starTex;
    const c=document.createElement('canvas'); c.width=c.height=64;
    const x=c.getContext('2d'); const g=x.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.35,'rgba(255,255,255,.85)');
    g.addColorStop(.7,'rgba(255,255,255,.18)'); g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g; x.beginPath(); x.arc(32,32,32,0,TAU); x.fill();
    _starTex=new THREE.CanvasTexture(c); return _starTex;
  }
  function glowTexture(hex, inner){
    const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d');
    const g=x.createRadialGradient(64,64,0,64,64,64);
    g.addColorStop(0, inner||'rgba(255,255,255,.95)'); g.addColorStop(.25, hex+'cc');
    g.addColorStop(.6, hex+'44'); g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=g; x.fillRect(0,0,128,128); return new THREE.CanvasTexture(c);
  }
  function shade(hex,a){ const n=parseInt(hex.slice(1),16); let r=(n>>16)+a,g=((n>>8)&255)+a,b=(n&255)+a;
    r=Math.max(0,Math.min(255,r));g=Math.max(0,Math.min(255,g));b=Math.max(0,Math.min(255,b)); return 'rgb('+r+','+g+','+b+')'; }
  function planetTexture(hex){
    const c=document.createElement('canvas'); c.width=256;c.height=128; const x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,0,128); g.addColorStop(0,shade(hex,60)); g.addColorStop(.5,hex); g.addColorStop(1,shade(hex,-70));
    x.fillStyle=g; x.fillRect(0,0,256,128);
    for(let i=0;i<26;i++){ x.fillStyle='rgba('+(Math.random()<.5?'255,255,255':'0,0,20')+','+(Math.random()*.1+.03)+')'; x.fillRect(0,Math.random()*128,256,Math.random()*9+2); }
    for(let i=0;i<40;i++){ x.fillStyle='rgba(255,255,255,'+(Math.random()*.12)+')'; x.beginPath(); x.arc(Math.random()*256,Math.random()*128,Math.random()*8+2,0,TAU); x.fill(); }
    return new THREE.CanvasTexture(c);
  }

  /* ---------- 初始化 ---------- */
  function init(){
    if(inited) return; inited=true;
    const scr=G.screens.galaxy; scr.innerHTML='';
    const canvas=G.el('canvas',''); canvas.id='galaxy-canvas'; scr.appendChild(canvas);
    renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true});
    renderer.setPixelRatio(Math.min(2,devicePixelRatio));
    scene=new THREE.Scene(); scene.fog=new THREE.FogExp2(0x05070f,0.0036);
    camera=new THREE.PerspectiveCamera(62,1,0.1,800);
    raycaster=new THREE.Raycaster();
    scene.add(new THREE.AmbientLight(0xaab4e0,1.35));
    const dir=new THREE.DirectionalLight(0xffffff,0.6); dir.position.set(20,30,10); scene.add(dir);
    headLight=new THREE.PointLight(0xcfe0ff,1.6,60); scene.add(headLight); // 跟随相机照亮飞船

    // 星空 3 层
    const sTex=starTexture();
    [[1800,300,1.6,0xbfd0ff],[1000,180,2.4,0x8fb6ff],[460,120,3.6,0xfff0d0]].forEach(([n,R,size,col])=>{
      const geo=new THREE.BufferGeometry(); const pos=new Float32Array(n*3);
      for(let i=0;i<n;i++){ const r=R*Math.cbrt(Math.random()); const t=Math.random()*TAU, p=Math.acos(2*Math.random()-1);
        pos[i*3]=r*Math.sin(p)*Math.cos(t); pos[i*3+1]=r*Math.cos(p)*0.6; pos[i*3+2]=r*Math.sin(p)*Math.sin(t); }
      geo.setAttribute('position',new THREE.BufferAttribute(pos,3));
      const pts=new THREE.Points(geo,new THREE.PointsMaterial({color:col,size,sizeAttenuation:true,map:sTex,transparent:true,opacity:.92,depthWrite:false,blending:THREE.AdditiveBlending}));
      scene.add(pts); starLayers.push(pts);
    });
    // 星云
    const nebCols=['#7c3aed','#0ea5e9','#db2777','#0d9488','#f59e0b'];
    for(let i=0;i<9;i++){ const col=nebCols[i%nebCols.length];
      const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(col,col+'55'),transparent:true,opacity:.14,depthWrite:false,blending:THREE.AdditiveBlending}));
      const a=i/9*TAU; sp.position.set(Math.cos(a)*G.rf(45,90),G.rf(-30,30),Math.sin(a)*G.rf(45,90));
      const s=G.rf(55,100); sp.scale.set(s,s,1); scene.add(sp); nebulae.push(sp);
    }

    // 行星：金角螺旋分布
    planets=[];
    G.worlds.forEach((w,i)=>{
      const ga=i*2.399963; // golden angle
      const rad=26+i*2.4;
      const y=Math.sin(i*1.7)*11;
      const pos=new THREE.Vector3(Math.cos(ga)*rad, y, Math.sin(ga)*rad);
      const group=new THREE.Group(); group.position.copy(pos);
      const mesh=new THREE.Mesh(new THREE.SphereGeometry(3.4,40,28), new THREE.MeshBasicMaterial({map:planetTexture(w.colHex)}));
      mesh.userData.world=w.id; group.add(mesh);
      const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(w.colHex),transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));
      glow.scale.set(13,13,1); group.add(glow);
      const ring=new THREE.Mesh(new THREE.TorusGeometry(5.1,0.12,8,64), new THREE.MeshBasicMaterial({color:0xffd166,transparent:true,opacity:0}));
      ring.rotation.x=Math.PI/2.3; group.add(ring);
      const lock=new THREE.Mesh(new THREE.RingGeometry(5.6,5.95,48), new THREE.MeshBasicMaterial({color:new THREE.Color(w.colHex), transparent:true, opacity:0, side:THREE.DoubleSide}));
      group.add(lock);
      scene.add(group);
      planets.push({w,group,mesh,glow,ring,lock,pos,phase:Math.random()*6.28});
    });

    // 公理之核
    core=new THREE.Mesh(new THREE.IcosahedronGeometry(4,1), new THREE.MeshBasicMaterial({color:0x8899ff,wireframe:true,transparent:true,opacity:.55}));
    scene.add(core);
    const core2=new THREE.Mesh(new THREE.IcosahedronGeometry(2.6,0), new THREE.MeshBasicMaterial({color:0x5eead4,wireframe:true,transparent:true,opacity:.5}));
    core.add(core2);
    coreGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture('#7c8cff'),transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending}));
    coreGlow.scale.set(16,16,1); scene.add(coreGlow); core.userData.isCore=true;

    buildShip();
    bindControls(canvas);
    buildHUD(scr);
    window.addEventListener('resize', resize);
  }

  /* ---------- 飞船模型 ---------- */
  function buildShip(){
    ship=new THREE.Group();
    const body=new THREE.Mesh(new THREE.ConeGeometry(0.5,2.2,5), new THREE.MeshStandardMaterial({color:0xeef2ff,metalness:.5,roughness:.35,emissive:0x4a5fb0,emissiveIntensity:.85}));
    body.rotation.x=Math.PI/2; ship.add(body);
    const cockpit=new THREE.Mesh(new THREE.SphereGeometry(0.32,16,12), new THREE.MeshStandardMaterial({color:0x7ff5e6,emissive:0x2ad0c0,emissiveIntensity:1.1,metalness:.3,roughness:.2}));
    cockpit.position.set(0,0.13,0.25); cockpit.scale.set(1,0.7,1.3); ship.add(cockpit);
    [-1,1].forEach(s=>{
      const wing=new THREE.Mesh(new THREE.BoxGeometry(1.1,0.07,0.7), new THREE.MeshStandardMaterial({color:0xc3d2f5,metalness:.4,roughness:.45,emissive:0x394e9a,emissiveIntensity:.7}));
      wing.position.set(s*0.7,-0.05,-0.35); wing.rotation.z=s*0.25; ship.add(wing);
      const tip=new THREE.Mesh(new THREE.SphereGeometry(0.1,8,8), new THREE.MeshBasicMaterial({color:s>0?0xff7b7b:0x7bff9c}));
      tip.position.set(s*1.2,-0.05,-0.35); ship.add(tip);
    });
    for(let i=0;i<2;i++){
      const flame=new THREE.Mesh(new THREE.ConeGeometry(0.22,1.1,10), new THREE.MeshBasicMaterial({color:0xffb14f,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}));
      flame.rotation.x=-Math.PI/2; flame.position.set((i?0.22:-0.22),-0.02,-1.15); flame.userData.flame=true; ship.add(flame); shipFlames.push(flame);
    }
    shipLight=new THREE.PointLight(0x6fc8ff,1.4,30); ship.add(shipLight);
    ship.scale.setScalar(0.85);
    scene.add(ship);
    const tgeo=new THREE.BufferGeometry(); const TN=120; const tp=new Float32Array(TN*3);
    for(let i=0;i<TN*3;i++) tp[i]=9999;
    tgeo.setAttribute('position',new THREE.BufferAttribute(tp,3));
    engineTrail={geo:tgeo, mat:new THREE.PointsMaterial({color:0x6fd0ff,size:0.5,sizeAttenuation:true,map:starTexture(),transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending}), pts:null, buf:tp, head:0, n:TN, life:new Float32Array(TN)};
    engineTrail.pts=new THREE.Points(tgeo, engineTrail.mat); scene.add(engineTrail.pts);
  }
  function emitTrail(){
    const t=engineTrail; const back=flight.pos.clone().addScaledVector(flight.forward,-1.4);
    t.buf[t.head*3]=back.x+G.rf(-.2,.2); t.buf[t.head*3+1]=back.y+G.rf(-.2,.2); t.buf[t.head*3+2]=back.z+G.rf(-.2,.2);
    t.life[t.head]=1; t.head=(t.head+1)%t.n; t.geo.attributes.position.needsUpdate=true;
  }

  /* ---------- 控制 ---------- */
  function bindControls(canvas){
    window.addEventListener('pointermove', e=>{
      if(G.current!=='galaxy') return;
      flight.mouse.x=(e.clientX/innerWidth)*2-1;
      flight.mouse.y=(e.clientY/innerHeight)*2-1;
    });
    window.addEventListener('keydown', e=>{
      if(G.current!=='galaxy') return;
      const k=e.key.toLowerCase();
      const kk = e.key==='ArrowUp'?'w' : e.key==='ArrowDown'?'s' : k;
      if(['w','a','s','d','shift',' '].includes(kk)) e.preventDefault();
      flight.keys.add(kk);
      if((kk==='e'||kk===' ') && flight.canEnter && !flight.entering) enterPlanet();
    });
    window.addEventListener('keyup', e=>{
      const k=e.key.toLowerCase();
      flight.keys.delete(e.key==='ArrowUp'?'w':e.key==='ArrowDown'?'s':k);
    });
    canvas.addEventListener('click', ()=>{ if(flight.canEnter && !flight.entering){ enterPlanet(); } });
    let touching=false;
    canvas.addEventListener('touchmove', e=>{ const t=e.touches[0]; flight.mouse.x=(t.clientX/innerWidth)*2-1; flight.mouse.y=(t.clientY/innerHeight)*2-1; flight.keys.add('w'); touching=true; e.preventDefault(); }, {passive:false});
    canvas.addEventListener('touchend', ()=>{ if(touching){ flight.keys.delete('w'); touching=false; } if(flight.canEnter)enterPlanet(); });
  }

  /* ---------- HUD ---------- */
  function buildHUD(scr){
    hud=G.hud(scr,{title:'SPECTRA · RIFT', sub:'公式星河 · 自由航行'});
    hint=G.el('div','galaxy-hint','🖱 移动鼠标转向　·　<span class="kbd">W</span> 推进　<span class="kbd">S</span> 刹车　<span class="kbd">Shift</span> 加速　·　飞近行星按 <span class="kbd">E</span> / 点击 进入');
    scr.appendChild(hint);
    prompt=G.el('div','enter-prompt hidden'); scr.appendChild(prompt);
    panel=G.el('div','rift-panel hidden'); scr.appendChild(panel);
    crosshair=G.el('div','rift-crosshair','✛'); scr.appendChild(crosshair);
    navPointer=G.el('div','rift-nav hidden','▲<span class="lbl"></span>'); scr.appendChild(navPointer);
    boostFx=G.el('div','rift-speed','<span class="v">0</span> <small>u/s</small>'); scr.appendChild(boostFx);
    const codexBtn=G.btn('📖 公式图鉴','ghost small',()=>G.openCodex()); codexBtn.style.cssText='position:absolute;bottom:56px;right:16px;z-index:25'; scr.appendChild(codexBtn);
    const coreBtn=G.btn('💠 公理之核','ghost small',()=>coreInfo()); coreBtn.style.cssText='position:absolute;bottom:18px;right:16px;z-index:25'; scr.appendChild(coreBtn);
    const resetBtn=G.btn('⚠ 重置','ghost small',()=>{
      G.dialog({title:'重置进度？',html:'<div style="color:var(--dim)">所有残片、星核与任务记录将被清空。</div>',
        buttons:[{label:'取消',cls:'ghost'},{label:'确认重置',cls:'danger',fn:()=>{G.reset();location.reload();}}]});
    }); resetBtn.style.cssText='position:absolute;bottom:18px;left:16px;z-index:25;opacity:.6'; scr.appendChild(resetBtn);
  }
  function coreInfo(){
    const c=G.counts();
    if(c.crystals>=8){ G.showEnding(); return; }
    G.dialog({title:'💠 公理之核',
      html:'<div style="color:var(--dim);line-height:2">破碎的公理之核沉睡于星河中心。<br>集齐 <b style="color:var(--cyan)">8 枚星核</b>（击败每个星域守卫者）即可重铸它。<br>当前：<b style="color:var(--gold)">'+c.crystals+' / 8</b></div>',
      buttons:[{label:'继续航行',cls:'primary'}]});
  }

  /* ---------- 进入世界 ---------- */
  function enterPlanet(){
    const p=flight.nearest; if(!p) return;
    flight.entering=true; spawnNear=p;
    AudioSys.play('warp');
    prompt.classList.add('hidden');
    const start=performance.now();
    const anim=G.loop(()=>{
      const t=Math.min(1,(performance.now()-start)/600);
      flight.pos.lerp(p.group.position, 0.08);
      if(t>=1){ anim.stop(); G.openWorld(p.w.id); }
    });
  }

  /* ---------- 主循环 ---------- */
  function frame(dt,time){
    dt=Math.min(0.05,dt);
    const m=flight.mouse;
    const yawIn=Math.abs(m.x)<0.05?0:m.x;
    const targetPitch=G.clamp(-m.y*0.6,-0.6,0.6);
    flight.yaw -= yawIn*dt*1.25;
    flight.pitch += (targetPitch-flight.pitch)*Math.min(1,dt*5.5);
    flight.forward.set(Math.sin(flight.yaw)*Math.cos(flight.pitch), Math.sin(flight.pitch), Math.cos(flight.yaw)*Math.cos(flight.pitch));
    const thrust=flight.keys.has('w'), brake=flight.keys.has('s'), boost=flight.keys.has('shift');
    if(!flight.entering){
      if(thrust){ flight.vel.addScaledVector(flight.forward, (boost?30:19)*dt); emitTrail(); if(Math.random()<.25)AudioSys.play('tick'); }
      flight.vel.multiplyScalar(Math.pow(brake?0.02:0.9, dt));
      const maxS=boost?30:19; if(flight.vel.length()>maxS) flight.vel.setLength(maxS);
      flight.pos.addScaledVector(flight.vel, dt);
      const d=flight.pos.length(); if(d>BOUND){ flight.vel.addScaledVector(flight.pos.clone().normalize(), -(d-BOUND)*dt*2); }
    }
    ship.position.copy(flight.pos);
    ship.rotation.set(-flight.pitch, flight.yaw, -m.x*0.4);
    shipFlames.forEach(f=>{ const tv=thrust?1:0, bv=brake?1:0;
      f.scale.set(1+tv*.3+bv*.15, 1+tv*.3, 1+tv*2.1+bv*.5);
      f.material.opacity=.3+tv*.5+bv*.25; f.material.color.setHex(brake?0x8ef5ff:boost?0xff6fae:0xffb14f);
    });
    shipLight.position.copy(flight.pos);
    const desired=flight.pos.clone().addScaledVector(flight.forward,-8.5).add(new THREE.Vector3(0,1.4,0));
    camera.position.lerp(desired, 1-Math.pow(0.0025,dt));
    camera.lookAt(flight.pos.clone().addScaledVector(flight.forward,7).add(new THREE.Vector3(0,1.6,0)));
    if(headLight) headLight.position.copy(camera.position).addScaledVector(flight.forward,2).add(new THREE.Vector3(0,1,0));

    starLayers.forEach((p,i)=>{ p.rotation.y+=dt*0.003*(i+1); });
    nebulae.forEach((n,i)=>{ n.material.opacity=0.11+0.05*Math.sin(time*0.4+i*2); });
    const cn=G.counts();
    core.rotation.x+=dt*0.2; core.rotation.y+=dt*0.3;
    core.scale.setScalar((0.7+cn.crystals*0.05)*(1+0.05*Math.sin(time*2)));
    coreGlow.position.copy(core.position); coreGlow.material.opacity=0.4+0.18*Math.sin(time*2)+cn.crystals*0.04;

    let nearest=null, nd=1e9;
    planets.forEach(p=>{
      p.group.position.y=p.pos.y+Math.sin(time*0.6+p.phase)*0.8;
      p.mesh.rotation.y+=dt*0.22;
      const done=G.bossDone(p.w.id);
      p.ring.material.opacity=done?0.8+0.2*Math.sin(time*3):0; if(done)p.ring.rotation.z+=dt*0.5;
      const d=flight.pos.distanceTo(p.group.position);
      if(d<nd){ nd=d; nearest=p; }
    });
    flight.nearest=nearest; flight.nearestDist=nd;
    flight.canEnter = !!nearest && nd<LAND_DIST && !flight.entering;
    planets.forEach(p=>{
      const hot = p===nearest && nd<LAND_DIST*2.2;
      p.lock.material.opacity = hot ? (0.4+0.4*Math.sin(time*4)) : 0;
      p.lock.lookAt(camera.position);
      const sc=hot?1.12:1; p.mesh.scale.setScalar(p.mesh.scale.x+(sc-p.mesh.scale.x)*0.1);
      p.glow.material.opacity=hot?1:0.72;
    });

    updateOverlays();
    renderer.render(scene,camera);
  }

  /* ---------- HTML 叠加层 ---------- */
  function updateOverlays(){
    const p=flight.nearest;
    boostFx.querySelector('.v').textContent=Math.round(flight.vel.length()*10)/10;
    boostFx.style.borderColor=flight.keys.has('shift')?'rgba(255,111,174,.6)':'var(--line)';
    if(p){
      const ws=G.worldShards(p.w.id);
      panel.classList.remove('hidden');
      panel.innerHTML='<div class="rp-emoji">'+p.w.emoji+'</div>'+
        '<div class="rp-body"><div class="rp-name" style="color:'+p.w.colHex+'">'+p.w.nameCN+' <small>'+p.w.nameEN+'</small></div>'+
        '<div class="rp-meta">残片 <b>'+ws.got+'/'+ws.total+'</b>'+(G.bossDone(p.w.id)?' · <span style="color:var(--gold)">💠星核已点亮</span>':'')+' · 距离 <b>'+Math.round(flight.nearestDist)+'</b></div></div>';
    } else panel.classList.add('hidden');
    if(flight.canEnter){
      prompt.classList.remove('hidden');
      prompt.innerHTML='进入 <b style="color:'+p.w.colHex+'">'+p.w.nameCN+'</b>　按 <span class="kbd">E</span> 或点击';
    } else prompt.classList.add('hidden');
    if(p && flight.nearestDist>LAND_DIST){
      const v=p.group.position.clone().project(camera);
      const onScreen=v.z<1 && v.x>-0.92&&v.x<0.92&&v.y>-0.92&&v.y<0.92;
      if(!onScreen){
        const margin=70, W=innerWidth, H=innerHeight, cx=W/2, cy=H/2;
        let x,y;
        if(v.z<1){ x=(v.x*0.5+0.5)*W; y=(-v.y*0.5+0.5)*H; } else { x=cx - v.x*W; y=cy + v.y*H; }
        let dx=x-cx, dy=y-cy; const L=Math.max(1,Math.hypot(dx,dy)); dx/=L; dy/=L;
        const sc=Math.min((W/2-margin)/Math.abs(dx||.001),(H/2-margin)/Math.abs(dy||.001));
        x=cx+dx*sc; y=cy+dy*sc;
        navPointer.classList.remove('hidden');
        navPointer.style.left=x+'px'; navPointer.style.top=y+'px';
        navPointer.style.transform='translate(-50%,-50%) rotate('+(Math.atan2(dy,dx)+Math.PI/2)+'rad)';
        navPointer.querySelector('.lbl').textContent=' '+p.w.nameCN;
      } else navPointer.classList.add('hidden');
    } else navPointer.classList.add('hidden');
    crosshair.style.color = flight.canEnter ? 'var(--gold)' : 'rgba(160,190,255,.35)';
    crosshair.style.transform = 'translate(-50%,-50%) scale('+(flight.canEnter?1.3:1)+')';
  }

  function resize(){
    if(!renderer) return;
    const w=innerWidth,h=innerHeight;
    renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();
  }

  window.GALAXY={
    enter(){
      init(); resize(); AudioSys.music('galaxy');
      flight.entering=false; flight.vel.set(0,0,0); flight.mouse.x=0; flight.mouse.y=0; flight.keys.clear();
      if(spawnNear){
        const out=spawnNear.pos.clone().normalize();
        flight.pos.copy(spawnNear.pos.clone().addScaledVector(out, 24).add(new THREE.Vector3(0,4,0)));
        const toCore=spawnNear.pos.clone().sub(flight.pos).normalize();
        flight.yaw=Math.atan2(toCore.x,toCore.z); flight.pitch=0;
      } else {
        flight.pos.set(0,4,56); flight.yaw=Math.PI; flight.pitch=0;
      }
      if(loopHandle) loopHandle.stop();
      loopHandle=G.loop(frame);
    },
    leave(){ if(loopHandle){ loopHandle.stop(); loopHandle=null; } }
  };
})();
