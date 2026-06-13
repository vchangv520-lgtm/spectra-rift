/* ============ MAIN — 标题 / 片头 / 结局 / 启动 ============ */
(function(){
  G.load();

  /* ---------- 标题画面 three.js 背景 ---------- */
  let titleRenderer, titleScene, titleCam, titleLoop, titleStars, titleCore;
  function buildTitleBG(host){
    const canvas = G.el('canvas','title-bgcanvas');
    host.appendChild(canvas);
    try{
      titleRenderer = new THREE.WebGLRenderer({ canvas, antialias:true, alpha:true });
      titleRenderer.setPixelRatio(Math.min(2, devicePixelRatio));
      titleScene = new THREE.Scene();
      titleScene.fog = new THREE.FogExp2(0x05070f, 0.006);
      titleCam = new THREE.PerspectiveCamera(60, innerWidth/innerHeight, 0.1, 500);
      titleCam.position.z = 40;
      // starfield
      const geo = new THREE.BufferGeometry();
      const N = 2600, pos = new Float32Array(N*3), col = new Float32Array(N*3);
      const palette = [[0.75,0.85,1],[0.55,0.7,1],[1,0.85,0.6],[0.6,0.95,0.85],[0.85,0.65,1]];
      for(let i=0;i<N;i++){
        const r = 30 + Math.random()*200;
        const th = Math.random()*TAU, ph = Math.acos(2*Math.random()-1);
        pos[i*3]=r*Math.sin(ph)*Math.cos(th); pos[i*3+1]=r*Math.sin(ph)*Math.sin(th); pos[i*3+2]=r*Math.cos(ph);
        const c = palette[Math.floor(Math.random()*palette.length)];
        col[i*3]=c[0]; col[i*3+1]=c[1]; col[i*3+2]=c[2];
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos,3));
      geo.setAttribute('color', new THREE.BufferAttribute(col,3));
      const stc = document.createElement('canvas'); stc.width=stc.height=64;
      const stx = stc.getContext('2d');
      const sg = stx.createRadialGradient(32,32,0,32,32,32);
      sg.addColorStop(0,'rgba(255,255,255,1)'); sg.addColorStop(.4,'rgba(255,255,255,.7)'); sg.addColorStop(1,'rgba(255,255,255,0)');
      stx.fillStyle=sg; stx.beginPath(); stx.arc(32,32,32,0,TAU); stx.fill();
      const stTex = new THREE.CanvasTexture(stc);
      titleStars = new THREE.Points(geo, new THREE.PointsMaterial({ size:2.0, sizeAttenuation:true, vertexColors:true, map:stTex, transparent:true, opacity:.95, depthWrite:false, blending:THREE.AdditiveBlending }));
      titleScene.add(titleStars);
      // central wireframe core
      titleCore = new THREE.Mesh(new THREE.IcosahedronGeometry(7, 1), new THREE.MeshBasicMaterial({ color:0x7c8cff, wireframe:true, transparent:true, opacity:.32 }));
      titleScene.add(titleCore);
      const core2 = new THREE.Mesh(new THREE.IcosahedronGeometry(4.4, 0), new THREE.MeshBasicMaterial({ color:0x5eead4, wireframe:true, transparent:true, opacity:.5 }));
      titleCore.add(core2);
      function fit(){ titleRenderer.setSize(innerWidth, innerHeight, false); titleCam.aspect=innerWidth/innerHeight; titleCam.updateProjectionMatrix(); }
      fit(); window.addEventListener('resize', fit);
      titleLoop = G.loop((dt,t)=>{
        titleStars.rotation.y += dt*0.02; titleStars.rotation.x += dt*0.006;
        titleCore.rotation.y += dt*0.18; titleCore.rotation.x += dt*0.1;
        core2.rotation.y -= dt*0.3;
        titleCam.position.x = Math.sin(t*0.1)*4;
        titleCam.lookAt(0,0,0);
        titleRenderer.render(titleScene, titleCam);
      });
    }catch(e){ console.warn('WebGL title bg failed', e); }
  }
  const TAU = Math.PI*2;

  /* ---------- 标题画面 ---------- */
  function showTitle(){
    G.show('title');
    AudioSys.music('galaxy');
    const scr = G.screens.title;
    scr.innerHTML = '';
    buildTitleBG(scr);
    const inner = G.el('div','title-inner');
    inner.innerHTML =
      '<div class="title-tag">VCE · SPECIALIST MATHEMATICS</div>' +
      '<h1 class="logo">SPECTRA</h1>' +
      '<div class="title-sub">公 式 星 河 · R I F T</div>' +
      '<div style="font-size:12.5px;color:var(--dim);letter-spacing:.18em;margin-top:6px">🚀 驾驶星舰 · 自由探索版</div>';
    const c = G.counts();
    const hasSave = c.got > 0 || c.crystals > 0 || G.state.intro;
    const btns = G.el('div','title-btns');
    btns.appendChild(G.btn(hasSave ? '▸ 继续航行' : '▸ 启程', 'primary', startGame));
    if (hasSave){
      btns.appendChild(G.el('div','', '<div style="font-size:12.5px;color:var(--dim);letter-spacing:.1em;margin:2px 0">已收录 <b style="color:var(--gold)">'+c.got+'</b>/'+c.total+' 残片 · <b style="color:var(--cyan)">'+c.crystals+'</b>/8 星核</div>'));
    }
    btns.appendChild(G.btn('📖 公式图鉴', 'ghost', ()=> G.openCodex()));
    btns.appendChild(G.btn('❔ 玩法说明', 'ghost', showHelp));
    if (hasSave){
      const rb = G.btn('重置进度', 'ghost small', ()=>{
        G.dialog({ title:'重置进度？', html:'<div style="color:var(--dim)">所有残片、星核与任务记录将被清空，无法恢复。</div>',
          buttons:[ {label:'取消',cls:'ghost'}, {label:'确认重置',cls:'danger',fn:()=>{ G.reset(); showTitle(); }} ] });
      });
      rb.style.opacity = .6; btns.appendChild(rb);
    }
    inner.appendChild(btns);
    scr.appendChild(inner);
    const foot = G.el('div','title-foot', '一个让你忘记自己正在学习的数学游戏 · 覆盖 VCAA 2025 Formula Sheet 全部公式 · 点击任意处启用声音');
    scr.appendChild(foot);
    const unlock = ()=>{ AudioSys.unlock(); window.removeEventListener('pointerdown', unlock); };
    window.addEventListener('pointerdown', unlock);
  }

  function showHelp(){
    G.dialog({
      title:'❔ 如何航行 SPECTRA · RIFT',
      html:
        '<div style="line-height:1.95;color:var(--txt);font-size:14.5px">'+
        '<p><b style="color:var(--cyan)">🚀 驾驶飞船</b> — 移动鼠标转向，<span class="kbd">W</span> 推进、<span class="kbd">S</span> 刹车、<span class="kbd">Shift</span> 加速。自由飞向 8 颗行星。</p>'+
        '<p><b style="color:var(--cyan)">🪐 进入星域</b> — 飞近行星，按 <span class="kbd">E</span> 或点击即可降落进入。每个星域有 3 个互动任务，完成后解锁 BOSS 战。</p>'+
        '<p><b style="color:var(--gold)">🔷 公式残片</b> — 通关任务/击败 BOSS 会掉落残片，自动收入「公式图鉴」。集齐 72 枚 = 通晓整张 Formula Sheet。</p>'+
        '<p><b style="color:var(--vio)">🔬 直觉实验室</b> — 图鉴里每枚残片都能进入一个可拖拽的可视化实验，让你「看见」公式为什么成立。</p>'+
        '<p><b style="color:var(--red)">⚔ BOSS 战</b> — 答题削减守卫者护甲（3 层护盾）。击败后点亮该星域的「星核」。</p>'+
        '<p><b style="color:var(--cyan)">💠 终极目标</b> — 集齐 8 枚星核，重铸公理之核，解锁终极试炼与结局。</p>'+
        '<p style="color:var(--dim)">进度自动保存在本机浏览器。键盘：BOSS 战可按 1–4 选项、Enter 继续。</p>'+
        '</div>',
      buttons:[{label:'明白了，出发！',cls:'primary'}]
    });
  }

  function startGame(){
    AudioSys.unlock();
    if (!G.state.intro){
      G.state.intro = true; G.save();
      G.story([
        { emoji:'🛸', who:'AXIOM-7 · 领航智核', text:'……信号恢复。你醒了，Mathnaut。' },
        { emoji:'🛸', who:'AXIOM-7 · 领航智核', text:'我是 AXIOM-7，你的领航智核。我们的处境……不太妙。' },
        { emoji:'💠', who:'AXIOM-7 · 领航智核', text:'维系这片星河的「公理之核」破碎了。它的力量散落成 $72$ 枚<b>公式残片</b>，飞向八大星域。' },
        { emoji:'🌌', who:'AXIOM-7 · 领航智核', text:'每个星域都被一位「守卫者」占据。它们守着星核碎片，只对真正理解数学的人低头。' },
        { emoji:'🔷', who:'AXIOM-7 · 领航智核', text:'你的任务：在每个星域完成试炼、收集残片、击败守卫者、夺回 $8$ 枚星核。' },
        { emoji:'✨', who:'AXIOM-7 · 领航智核', text:'当 Formula Sheet 上每一条公式都重新在你心中点亮，公理之核将复原 —— 星河，也将重生。' },
        { emoji:'🚀', who:'AXIOM-7 · 领航智核', text:'你的星舰已修复。<b>移动鼠标转向，按 W 推进、S 刹车</b> —— 飞向任意一颗行星，靠近后按 E 降落。' },
        { emoji:'🚀', who:'AXIOM-7 · 领航智核', text:'别担心「学习」这回事。在这里，你只是在<b>玩</b>。引擎已点火 —— 出发吧，Mathnaut！' }
      ], ()=> G.show('galaxy'));
    } else {
      G.show('galaxy');
    }
  }

  /* ---------- 结局 ---------- */
  G.showEnding = function(){
    G.show('ending');
    AudioSys.music('resonance');
    const scr = G.screens.ending;
    scr.innerHTML = '';
    const bg = G.el('canvas','world-bg'); scr.appendChild(bg);
    G.paintWorldBG(bg, '#ffd166');
    const wrap = G.el('div','ending-wrap');
    const c = G.counts();
    wrap.innerHTML =
      '<div class="ending-core">💠</div>'+
      '<div class="ending-h">公理之核 · 重生</div>'+
      '<div class="ending-p">八枚星核归位，破碎的公理之核重新点亮整片星河。<br>你收录了 <b style="color:var(--gold)">'+c.got+'/'+c.total+'</b> 枚公式残片 —— VCAA Formula Sheet 上的每一条公式，如今都在你心中闪耀。<br>从弦月之刃到德摩弗冲锋，从置信之网到旋面镀膜，你不再是背诵它们，而是<b>理解</b>它们。</div>';
    const btns = G.el('div','title-btns'); btns.style.marginTop='26px';
    if (c.got < c.total){
      btns.appendChild(G.btn('🔷 收集剩余残片', 'gold', ()=> G.show('galaxy')));
    }
    btns.appendChild(G.btn('🏆 终极试炼 · 大师挑战', 'primary', masterTrial));
    btns.appendChild(G.btn('📖 回顾公式图鉴', 'ghost', ()=> G.openCodex()));
    btns.appendChild(G.btn('★ 返回星图', 'ghost', ()=> G.show('galaxy')));
    wrap.appendChild(btns);
    scr.appendChild(wrap);
    setTimeout(()=> G.bigBurst(), 300);
    setTimeout(()=> G.bigBurst(), 1100);
    AudioSys.play('win');
  };

  /* ---------- 终极试炼：跨星域综合 20 题 ---------- */
  function masterTrial(){
    // gather all banks
    const all = [];
    G.worlds.forEach(w => CODEX.bank(w.id).forEach(q => all.push({ q, w })));
    const quiz = G.shuffle(all).slice(0, 20);
    let idx = 0, correct = 0, streak = 0, best = 0;
    G.show('boss');
    AudioSys.music('boss');
    const scr = G.screens.boss; scr.innerHTML = '';
    const stage = G.el('div','boss-stage');
    const bg = G.el('canvas','world-bg'); stage.appendChild(bg); G.paintWorldBG(bg,'#a78bfa');
    const arena = G.el('div','boss-arena');
    arena.appendChild(G.el('div','boss-sprite','💠'));
    const head = G.el('div','boss-hpwrap');
    arena.appendChild(head);
    const qbox = G.el('div','boss-qbox');
    stage.appendChild(arena); stage.appendChild(qbox); scr.appendChild(stage);
    const exit = G.btn('‹ 退出试炼','ghost small',()=>G.showEnding());
    exit.style.cssText='position:absolute;top:14px;left:16px;z-index:8'; arena.appendChild(exit);

    function ask(){
      if (idx >= quiz.length) return finish();
      head.innerHTML = '<div class="boss-name">🏆 大师挑战 · 第 '+(idx+1)+'/20 题</div>'+
        '<div class="hud-pill" style="margin:0 auto;display:inline-flex">✓ '+correct+' · 连击 '+streak+'（最佳 '+best+'）</div>';
      const item = quiz[idx], q = item.q;
      qbox.innerHTML = '';
      qbox.appendChild(G.el('div','boss-q', '<span class="tag" style="color:'+item.w.colHex+';border-color:'+item.w.colHex+'66">'+item.w.emoji+' '+item.w.nameCN+'</span><br><br>'+MathText.rich(q.q,17)));
      const grid = G.el('div','boss-opts');
      const order = G.shuffle(q.opts.map((o,i)=>({o,i})));
      order.forEach((it,k)=>{
        const b = G.el('button','boss-opt','<span class="key">'+(k+1)+'</span><span>'+MathText.rich(it.o,15.5)+'</span>');
        b.onclick = ()=>{
          [...grid.children].forEach((bb,j)=>{ bb.disabled=true; if(order[j].i===q.a)bb.classList.add('right'); });
          if (it.i===q.a){ correct++; streak++; best=Math.max(best,streak); AudioSys.play('success'); G.burst(innerWidth/2,innerHeight*0.4,['#ffd166','#5eead4'],28); }
          else { streak=0; b.classList.add('wrong'); AudioSys.play('fail'); }
          qbox.appendChild(G.el('div','boss-expl', MathText.rich(q.expl,14)));
          const nx = G.btn(idx>=quiz.length-1?'查看成绩 ▸':'下一题 ▸','primary',()=>{ idx++; ask(); });
          nx.style.marginTop='12px'; qbox.appendChild(nx);
          const kh=G.onKey(e=>{ if(e.key==='Enter'||e.key===' '){kh.stop(); idx++; ask();} });
        };
        grid.appendChild(b);
      });
      qbox.appendChild(grid);
      G.onKey(e=>{ const k=parseInt(e.key); if(k>=1&&k<=order.length) grid.children[k-1].click(); });
    }
    function finish(){
      const pct = Math.round(correct/quiz.length*100);
      const rank = pct>=95?'★★★ 星河大师':pct>=80?'★★ 公式宗师':pct>=60?'★ 见习领航员':'继续修行';
      G.bigBurst();
      G.dialog({
        title:'🏆 终极试炼 · 成绩',
        closable:false,
        html:'<div style="text-align:center;line-height:2"><div style="font-size:40px;font-weight:900;color:var(--gold)">'+correct+' / '+quiz.length+'</div>'+
          '<div style="font-size:14px;color:var(--dim)">正确率 '+pct+'% · 最长连击 '+best+'</div>'+
          '<div style="font-size:22px;margin-top:14px;color:var(--cyan);letter-spacing:.1em">'+rank+'</div></div>',
        buttons:[ {label:'再来一次',cls:'gold',fn:masterTrial}, {label:'返回结局',cls:'primary',fn:()=>G.showEnding()} ]
      });
    }
    ask();
  }
  G.masterTrial = masterTrial;

  /* ---------- 启动 ---------- */
  window.addEventListener('DOMContentLoaded', ()=>{}); // scripts already at body end
  showTitle();
})();
