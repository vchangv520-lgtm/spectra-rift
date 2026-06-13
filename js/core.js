/* ============ G — 游戏核心引擎 ============ */
(function(){
  const SAVE_KEY = 'spectra_save_v1';

  const G = {
    state: { shards:{}, missions:{}, bosses:{}, xp:0, intro:false, visited:{} },
    worlds: [],
    screens: {},
    _loops: new Set(),
    _keyfns: new Set(),
    _cleanups: new Set()
  };

  /* ---------- utils ---------- */
  G.el = function(tag, cls, html){
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (html !== undefined) e.innerHTML = html;
    return e;
  };
  G.btn = function(label, cls, fn){
    const b = G.el('button', 'btn' + (cls ? ' ' + cls : ''), label);
    b.addEventListener('click', e => { AudioSys.play('click'); fn && fn(e); });
    b.addEventListener('mouseenter', ()=> AudioSys.play('hover'));
    return b;
  };
  G.ri = (a,b)=> Math.floor(a + Math.random()*(b-a+1));
  G.rf = (a,b)=> a + Math.random()*(b-a);
  G.pick = arr => arr[Math.floor(Math.random()*arr.length)];
  G.shuffle = arr => { const a = arr.slice(); for (let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  G.clamp = (x,a,b)=> Math.max(a, Math.min(b, x));
  G.lerp = (a,b,t)=> a + (b-a)*t;
  G.num = function(x, dp){
    if (dp === undefined) dp = 2;
    if (typeof x !== 'number' || !isFinite(x)) return '0';
    const v = Number(x.toFixed(dp));
    return String(v);
  };

  G.fitCanvas = function(canvas){
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const r = canvas.getBoundingClientRect();
    const W = Math.max(50, r.width), H = Math.max(50, r.height);
    canvas.width = W * dpr; canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, W, H };
  };

  /* ---------- central loop ---------- */
  let lastT = performance.now();
  function tick(t){
    const dt = Math.min(0.05, (t - lastT)/1000); lastT = t;
    G._loops.forEach(fn => { try { fn(dt, t/1000); } catch(e){ console.error(e); G._loops.delete(fn); } });
    drawFX(dt);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  G.loop = function(fn){
    G._loops.add(fn);
    return { stop(){ G._loops.delete(fn); } };
  };
  G.onKey = function(fn){
    const h = e => fn(e);
    window.addEventListener('keydown', h);
    G._keyfns.add(h);
    return { stop(){ window.removeEventListener('keydown', h); G._keyfns.delete(h); } };
  };
  G.onCleanup = function(fn){ G._cleanups.add(fn); };
  G.killLoops = function(){
    G._loops.clear();
    G._keyfns.forEach(h => window.removeEventListener('keydown', h));
    G._keyfns.clear();
    G._cleanups.forEach(fn => { try{ fn(); }catch(e){} });
    G._cleanups.clear();
  };

  /* ---------- fx particles (global canvas) ---------- */
  const fxCanvas = document.createElement('canvas');
  fxCanvas.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:200;width:100vw;height:100vh';
  document.getElementById('fx-root').appendChild(fxCanvas);
  let fxParts = [];
  function fitFX(){
    const dpr = Math.min(2, window.devicePixelRatio||1);
    fxCanvas.width = innerWidth*dpr; fxCanvas.height = innerHeight*dpr;
    fxCanvas.getContext('2d').setTransform(dpr,0,0,dpr,0,0);
  }
  fitFX(); window.addEventListener('resize', fitFX);
  function drawFX(dt){
    if (!fxParts.length) return;
    const ctx = fxCanvas.getContext('2d');
    ctx.clearRect(0,0,innerWidth,innerHeight);
    fxParts = fxParts.filter(p=>{
      p.vy += p.g*dt; p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt; p.rot += p.vr*dt;
      if (p.life <= 0) return false;
      ctx.save(); ctx.globalAlpha = Math.min(1, p.life*2);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.col;
      if (p.shape === 'rect') ctx.fillRect(-p.s/2, -p.s/4, p.s, p.s/2);
      else { ctx.beginPath(); ctx.arc(0,0,p.s/2,0,6.283); ctx.fill(); }
      ctx.restore();
      return true;
    });
    if (!fxParts.length) ctx.clearRect(0,0,innerWidth,innerHeight);
  }
  G.burst = function(x, y, cols, n){
    cols = cols || ['#ffd166','#5eead4','#f472b6','#a78bfa','#60a5fa'];
    for (let i = 0; i < (n||50); i++){
      const a = Math.random()*Math.PI*2, sp = G.rf(60, 380);
      fxParts.push({ x, y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp - 120, g: 500,
        s: G.rf(4,10), col: G.pick(cols), life: G.rf(.6,1.4), rot: G.rf(0,6.3), vr: G.rf(-8,8),
        shape: Math.random()<.5?'rect':'dot' });
    }
  };
  G.bigBurst = function(){
    for (let k=0;k<5;k++) setTimeout(()=> G.burst(G.rf(innerWidth*.2,innerWidth*.8), G.rf(innerHeight*.2,innerHeight*.6)), k*180);
  };

  /* ---------- save ---------- */
  G.save = function(){
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.state)); } catch(e){}
  };
  G.load = function(){
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) Object.assign(G.state, JSON.parse(raw));
    } catch(e){}
  };
  G.reset = function(){
    G.state = { shards:{}, missions:{}, bosses:{}, xp:0, intro:false, visited:{} };
    G.save();
  };

  /* ---------- progress ---------- */
  G.hasShard = id => !!G.state.shards[id];
  G.missionDone = (w, i) => !!G.state.missions[w + '_' + i];
  G.bossDone = w => !!G.state.bosses[w];
  G.counts = function(){
    const total = CODEX.entries.length;
    let got = 0; CODEX.entries.forEach(e => { if (G.hasShard(e.id)) got++; });
    let crystals = 0; G.worlds.forEach(w => { if (G.bossDone(w.id)) crystals++; });
    return { got, total, crystals, worlds: G.worlds.length };
  };
  G.worldShards = function(wid){
    const list = CODEX.entries.filter(e => e.world === wid);
    const got = list.filter(e => G.hasShard(e.id)).length;
    return { list, got, total: list.length };
  };
  G.worldById = id => G.worlds.find(w => w.id === id);
  G.registerWorld = function(def){ G.worlds.push(def); G.worlds.sort((a,b)=>a.order-b.order); };

  /* ---------- screens ---------- */
  ['title','galaxy','world','mission','boss','codex','ending'].forEach(n => {
    G.screens[n] = document.getElementById('screen-' + n);
  });
  G.current = 'title';
  G.show = function(name){
    G.killLoops();
    Object.keys(G.screens).forEach(k => G.screens[k].classList.toggle('hidden', k !== name));
    if (window.GALAXY){
      if (name === 'galaxy') GALAXY.enter(); else GALAXY.leave();
    }
    G.current = name;
  };

  /* ---------- toast ---------- */
  G.toast = function(msg, kind){
    const root = document.getElementById('toast-root');
    const t = G.el('div', 'toast' + (kind ? ' ' + kind : ''), msg);
    root.appendChild(t);
    setTimeout(()=> t.classList.add('out'), 2200);
    setTimeout(()=> t.remove(), 2700);
  };

  /* ---------- dialog ---------- */
  G.dialog = function(opts){
    const root = document.getElementById('modal-root');
    const veil = G.el('div', 'modal-veil');
    const box = G.el('div', 'panel modal' + (opts.cls ? ' ' + opts.cls : ''));
    if (opts.title) box.appendChild(G.el('h3', '', opts.title));
    if (opts.html){
      const body = G.el('div', 'modal-body');
      if (typeof opts.html === 'string') body.innerHTML = opts.html; else body.appendChild(opts.html);
      box.appendChild(body);
    }
    const close = ()=>{ veil.remove(); opts.onClose && opts.onClose(); };
    if (opts.closable !== false){
      const x = G.el('button', 'm-x', '✕');
      x.onclick = ()=>{ AudioSys.play('click'); close(); };
      box.appendChild(x);
    }
    if (opts.buttons && opts.buttons.length){
      const bar = G.el('div', 'modal-btns');
      opts.buttons.forEach(b => bar.appendChild(G.btn(b.label, b.cls, ()=>{ if (b.close !== false) close(); b.fn && b.fn(); })));
      box.appendChild(bar);
    }
    veil.appendChild(box);
    veil.addEventListener('click', e => { if (e.target === veil && opts.closable !== false) close(); });
    root.appendChild(veil);
    return { close, box };
  };

  /* ---------- story dialogue (typewriter) ---------- */
  G.story = function(lines, onDone, host){
    const veil = G.el('div', 'story-veil');
    const box = G.el('div', 'story-box');
    const avatar = G.el('div', 'story-avatar', '🛸');
    const txt = G.el('div', 'story-text');
    const name = G.el('div', 'story-name', 'AXIOM-7 · 领航智核');
    const line = G.el('div', 'story-line');
    const next = G.el('div', 'story-next', '点击继续 ▸');
    txt.appendChild(name); txt.appendChild(line); txt.appendChild(next);
    box.appendChild(avatar); box.appendChild(txt);
    const skip = G.btn('跳过剧情 ≫', 'ghost small', null);
    skip.style.cssText = 'position:absolute;top:-46px;right:0';
    box.style.position = 'relative';
    box.appendChild(skip);
    veil.appendChild(box);
    (host || document.getElementById('app')).appendChild(veil);

    let idx = 0, charI = 0, typing = false, timer = null;
    function normalize(l){ return typeof l === 'string' ? { emoji:'🛸', who:'AXIOM-7 · 领航智核', text:l } : l; }
    function startLine(){
      const l = normalize(lines[idx]);
      avatar.textContent = l.emoji || '🛸';
      name.textContent = l.who || 'AXIOM-7 · 领航智核';
      const html = MathText.rich(l.text, 17);
      // typewriter over plain text: use char count fade-in via clip
      line.innerHTML = html;
      const full = line.textContent;
      line.innerHTML = '';
      typing = true; charI = 0;
      const spans = [];
      // type plain text but if math present, just reveal whole html quickly
      if (l.text.includes('$')){
        line.innerHTML = html; line.style.opacity = 0;
        setTimeout(()=>{ line.style.transition='opacity .4s'; line.style.opacity=1; }, 30);
        typing = false;
        return;
      }
      timer = setInterval(()=>{
        charI++;
        if (charI % 2 === 0) AudioSys.play('type');
        line.textContent = full.slice(0, charI);
        if (charI >= full.length){ clearInterval(timer); typing = false; }
      }, 26);
    }
    function advance(){
      AudioSys.play('click');
      if (typing){ clearInterval(timer); const l = normalize(lines[idx]); line.innerHTML = MathText.rich(l.text, 17); typing = false; return; }
      idx++;
      if (idx >= lines.length){ end(); return; }
      startLine();
    }
    function end(){ veil.remove(); onDone && onDone(); }
    box.addEventListener('click', e => { if (e.target !== skip) advance(); });
    skip.addEventListener('click', e => { e.stopPropagation(); end(); });
    startLine();
  };

  /* ---------- HUD builder ---------- */
  G.hud = function(container, opts){
    opts = opts || {};
    const hud = G.el('div', 'hud');
    if (opts.back){
      hud.appendChild(G.btn('‹ ' + (opts.backLabel || '返回'), 'ghost small', opts.back));
    }
    const title = G.el('div', 'hud-title', (opts.title || '') + (opts.sub ? '<small>' + opts.sub + '</small>' : ''));
    hud.appendChild(title);
    hud.appendChild(G.el('div', 'spacer'));
    const c = G.counts();
    const shardPill = G.el('div', 'hud-pill clickable', '<span class="ico">🔷</span> 残片 <b style="color:var(--gold)">' + c.got + '</b>/' + c.total);
    shardPill.onclick = ()=>{ AudioSys.play('click'); G.openCodex(); };
    shardPill.title = '打开公式图鉴';
    hud.appendChild(shardPill);
    const crysPill = G.el('div', 'hud-pill', '<span class="ico">💠</span> 星核 <b style="color:var(--cyan)">' + c.crystals + '</b>/8');
    hud.appendChild(crysPill);
    const snd = G.el('div', 'hud-pill clickable', AudioSys.muted ? '🔇' : '🔊');
    snd.onclick = ()=>{ const m = AudioSys.toggle(); snd.innerHTML = m ? '🔇' : '🔊'; };
    snd.title = '声音开关';
    hud.appendChild(snd);
    container.appendChild(hud);
    return hud;
  };

  /* ---------- shard rewards ---------- */
  G.grantShards = function(ids, then){
    const fresh = ids.filter(id => !G.state.shards[id]);
    fresh.forEach(id => G.state.shards[id] = true);
    G.save();
    if (!fresh.length){ then && then(); return; }
    AudioSys.play('shard');
    const veil = G.el('div', 'reward-veil');
    const box = G.el('div', 'reward-box');
    box.appendChild(G.el('div', 'reward-title', '✦ 获得公式残片 ✦'));
    const cards = G.el('div', 'reward-cards');
    fresh.slice(0, 6).forEach((id, i) => {
      const e = CODEX.byId(id); if (!e) return;
      const card = G.el('div', 'reward-shard');
      card.style.animationDelay = (i*0.12) + 's';
      card.innerHTML = '<div class="f-top"><span class="f-name" style="color:var(--gold)">🔷 ' + e.nameCN + '</span><span class="f-en">' + e.nameEN + '</span></div>' +
        '<div class="f-formula">' + MathText.span(e.formula, e.fsize || 18) + '</div>' +
        '<div class="f-int" style="margin-top:8px;font-size:12.5px;color:var(--dim)">' + MathText.rich(e.intuition, 13) + '</div>';
      cards.appendChild(card);
    });
    if (fresh.length > 6) cards.appendChild(G.el('div', 'reward-shard', '<div style="text-align:center;padding:30px 0;font-size:18px;color:var(--gold)">…还有 ' + (fresh.length-6) + ' 枚残片</div>'));
    box.appendChild(cards);
    box.appendChild(G.el('div', 'reward-hint', '提示：在「公式图鉴」中可随时进入残片的直觉实验室 · 点击任意处继续'));
    veil.appendChild(box);
    document.getElementById('modal-root').appendChild(veil);
    G.burst(innerWidth/2, innerHeight/2);
    veil.addEventListener('click', ()=>{ AudioSys.play('click'); veil.remove(); then && then(); });
  };

  /* ---------- world hub ---------- */
  G.openWorld = function(wid){
    const w = G.worldById(wid);
    if (!w) return;
    G.show('world');
    AudioSys.music(w.id);
    const scr = G.screens.world;
    scr.innerHTML = '';
    // background canvas: tinted starfield
    const bg = G.el('canvas', 'world-bg');
    scr.appendChild(bg);
    paintWorldBG(bg, w.colHex);
    G.hud(scr, { back: ()=>{ G.show('galaxy'); }, backLabel: '星图', title: w.nameCN, sub: w.nameEN });

    const wrap = G.el('div', 'world-wrap');
    const head = G.el('div', 'world-head');
    head.appendChild(G.el('div', 'w-emoji', w.emoji));
    const ht = G.el('div', '');
    ht.appendChild(G.el('h2', '', w.nameCN + ' <span class="en">' + w.nameEN + '</span>'));
    ht.appendChild(G.el('div', 'tagline', w.tagline));
    head.appendChild(ht);
    const replay = G.btn('▸ 重看剧情', 'ghost small', ()=> G.story(w.story));
    replay.style.marginLeft = 'auto';
    head.appendChild(replay);
    wrap.appendChild(head);

    const cols = G.el('div', 'world-cols');
    const list = G.el('div', 'mission-list');

    w.missions.forEach((m, i) => {
      const done = G.missionDone(wid, i);
      const card = G.el('div', 'mission-card' + (done ? ' done' : ''));
      card.style.animationDelay = (i*0.08) + 's';
      card.innerHTML = '<div class="m-ico">' + m.icon + '</div>' +
        '<div class="m-body"><div class="m-title">' + m.title + '</div><div class="m-desc">' + m.desc + '</div></div>' +
        '<div class="m-state">' + (done ? '<span class="tag on">✓ 已通关 · 可重玩</span>' : '<span class="tag">未完成</span>') + '</div>';
      card.onclick = ()=>{ AudioSys.play('click'); G.runMission(w, i); };
      list.appendChild(card);
    });

    // boss card
    const allDone = w.missions.every((m,i)=> G.missionDone(wid, i));
    const bdone = G.bossDone(wid);
    const bcard = G.el('div', 'mission-card boss-card' + (allDone ? '' : ' locked'));
    bcard.style.animationDelay = (w.missions.length*0.08) + 's';
    bcard.innerHTML = '<div class="m-ico">' + w.boss.emoji + '</div>' +
      '<div class="m-body"><div class="m-title" style="color:var(--red)">BOSS · ' + w.boss.name + '</div><div class="m-desc">' + (allDone ? '守卫者苏醒了。用公式击碎它的护甲！' : '完成本星域全部任务后解锁') + '</div></div>' +
      '<div class="m-state">' + (bdone ? '<span class="tag gold">💠 星核已夺回</span>' : (allDone ? '<span class="tag" style="color:var(--red);border-color:rgba(251,113,133,.5)">⚔ 挑战</span>' : '<span class="tag">🔒</span>')) + '</div>';
    if (allDone) bcard.onclick = ()=>{ AudioSys.play('click'); BOSS.start(w); };
    list.appendChild(bcard);
    cols.appendChild(list);

    // side: shards
    const side = G.el('div', 'world-side');
    const ws = G.worldShards(wid);
    const blk = G.el('div', 'panel side-block');
    blk.appendChild(G.el('h4', '', '本星域公式残片 · ' + ws.got + '/' + ws.total));
    const grid = G.el('div', 'shard-grid');
    ws.list.forEach(e => {
      const owned = G.hasShard(e.id);
      const chip = G.el('div', 'shard-chip' + (owned ? ' owned' : ''), (owned ? '🔷 ' : '◇ ') + e.nameCN);
      chip.title = owned ? '点击进入直觉实验室' : '完成任务或击败 BOSS 后获得';
      chip.onclick = ()=>{ AudioSys.play('click'); if (owned) LABS.open(e); else G.toast('尚未获得这枚残片', 'red'); };
      grid.appendChild(chip);
    });
    blk.appendChild(grid);
    side.appendChild(blk);

    const tip = G.el('div', 'panel side-block');
    tip.appendChild(G.el('h4', '', '领航员笔记'));
    tip.appendChild(G.el('div', '', '<div style="font-size:13px;color:var(--dim);line-height:1.8">' + MathText.rich(w.note || '', 13.5) + '</div>'));
    side.appendChild(tip);
    cols.appendChild(side);
    wrap.appendChild(cols);
    scr.appendChild(wrap);

    // first visit story
    if (!G.state.visited[wid]){
      G.state.visited[wid] = true; G.save();
      G.story(w.story);
    }
  };

  function paintWorldBG(canvas, hex){
    canvas.style.width = '100%'; canvas.style.height = '100%';
    requestAnimationFrame(()=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.fillStyle = '#05070f'; ctx.fillRect(0,0,W,H);
      const grad = ctx.createRadialGradient(W*.8, H*.15, 0, W*.8, H*.15, W*.7);
      grad.addColorStop(0, hex + '30'); grad.addColorStop(1, 'transparent');
      ctx.fillStyle = grad; ctx.fillRect(0,0,W,H);
      const g2 = ctx.createRadialGradient(W*.1, H*.9, 0, W*.1, H*.9, W*.5);
      g2.addColorStop(0, hex + '18'); g2.addColorStop(1, 'transparent');
      ctx.fillStyle = g2; ctx.fillRect(0,0,W,H);
      for (let i=0;i<160;i++){
        const x = Math.random()*W, y = Math.random()*H, r = Math.random()*1.4 + .2;
        ctx.globalAlpha = Math.random()*.7 + .15;
        ctx.fillStyle = Math.random() < .85 ? '#cdd9ff' : hex;
        ctx.beginPath(); ctx.arc(x,y,r,0,6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    });
  }
  G.paintWorldBG = paintWorldBG;

  /* ---------- mission runner ---------- */
  G.runMission = function(w, idx){
    const m = w.missions[idx];
    G.show('mission');
    AudioSys.music(w.id);
    const scr = G.screens.mission;
    scr.innerHTML = '';
    const stage = G.el('div', 'stage');
    const top = G.el('div', 'stage-top');
    top.appendChild(G.btn('‹ 撤离', 'ghost small', ()=>{ G.openWorld(w.id); }));
    top.appendChild(G.el('div', '', '<div class="st-title">' + m.icon + ' ' + m.title + '</div><div class="st-sub">' + w.nameCN + ' · ' + m.desc + '</div>'));
    stage.appendChild(top);
    const main = G.el('div', 'stage-main');
    stage.appendChild(main);
    scr.appendChild(stage);

    const api = {
      host: main,
      world: w,
      done(){
        const earned = CODEX.entries.filter(e => e.world === w.id && e.earn === idx).map(e => e.id);
        G.state.missions[w.id + '_' + idx] = true;
        G.state.xp += 40;
        G.save();
        AudioSys.play('win');
        G.bigBurst();
        const banner = G.el('div', 'result-banner gold', '任务完成<small>MISSION COMPLETE</small>');
        main.appendChild(banner);
        setTimeout(()=>{
          G.grantShards(earned, ()=>{
            G.openWorld(w.id);
            const allDone = w.missions.every((mm,ii)=> G.missionDone(w.id, ii));
            if (allDone && !G.bossDone(w.id)) G.toast('⚔ 星域守卫者已苏醒 — BOSS 战解锁！', 'red');
          });
        }, 1400);
      },
      exit(){ G.openWorld(w.id); }
    };

    if (m.brief && !G.state.missions[w.id + '_' + idx + '_briefed']){
      G.state.missions[w.id + '_' + idx + '_briefed'] = true; G.save();
      G.story(m.brief, ()=> m.run(main, api));
    } else {
      m.run(main, api);
    }
  };

  /* ---------- codex ---------- */
  G.openCodex = function(filterWorld){
    G.show('codex');
    AudioSys.music(G.currentMusicKeep || 'galaxy');
    const scr = G.screens.codex;
    scr.innerHTML = '';
    const bg = G.el('canvas', 'world-bg');
    scr.appendChild(bg);
    paintWorldBG(bg, '#7c8cff');
    G.hud(scr, { back: ()=> G.show('galaxy'), backLabel: '星图', title: '公式图鉴', sub: 'FORMULA CODEX' });
    const wrap = G.el('div', 'codex-wrap');
    const tabs = G.el('div', 'codex-tabs');
    const grid = G.el('div', 'codex-grid');
    let cur = filterWorld || 'all';
    function renderGrid(){
      grid.innerHTML = '';
      const list = CODEX.entries.filter(e => cur === 'all' || e.world === cur);
      list.forEach((e, i) => {
        const owned = G.hasShard(e.id);
        const w = G.worldById(e.world);
        const card = G.el('div', 'fcard' + (owned ? '' : ' lockedcard'));
        card.style.animationDelay = Math.min(i*0.03, .5) + 's';
        card.innerHTML = '<div class="f-top"><span class="f-name">' + (owned?'🔷 ':'◇ ') + e.nameCN + '</span><span class="f-en">' + e.nameEN + '</span></div>' +
          '<div class="f-formula">' + MathText.span(e.formula, e.fsize || 17) + '</div>' +
          (owned ? '<div class="f-int">' + MathText.rich(e.intuition, 13) + '</div>' : '') +
          '<div class="f-foot"><span class="tag" style="color:' + (w?w.colHex:'#999') + ';border-color:' + (w?w.colHex:'#999') + '55">' + (w?w.emoji + ' ' + w.nameCN : '') + '</span>' +
          (owned && e.lab ? '<button class="btn small primary">🔬 直觉实验室</button>' : (owned ? '' : '<span class="tag">未获得</span>')) + '</div>';
        if (owned && e.lab){
          card.querySelector('button').onclick = (ev)=>{ ev.stopPropagation(); AudioSys.play('click'); LABS.open(e); };
        }
        if (!owned) card.title = '完成「' + (w?w.nameCN:'') + '」的任务或 BOSS 战后解锁';
        grid.appendChild(card);
      });
    }
    function mkTab(id, label){
      const t = G.el('button', 'codex-tab' + (cur === id ? ' on' : ''), label);
      t.onclick = ()=>{ AudioSys.play('click'); cur = id; tabs.querySelectorAll('.codex-tab').forEach(x=>x.classList.remove('on')); t.classList.add('on'); renderGrid(); };
      return t;
    }
    tabs.appendChild(mkTab('all', '全部 ' + G.counts().got + '/' + G.counts().total));
    G.worlds.forEach(w => {
      const ws = G.worldShards(w.id);
      tabs.appendChild(mkTab(w.id, w.emoji + ' ' + w.nameCN + ' ' + ws.got + '/' + ws.total));
    });
    wrap.appendChild(tabs);
    wrap.appendChild(grid);
    scr.appendChild(wrap);
    renderGrid();
  };

  /* ---------- boss win ---------- */
  G.bossWin = function(w){
    G.state.bosses[w.id] = true;
    G.state.xp += 120;
    // grant remaining shards of this world
    const rest = CODEX.entries.filter(e => e.world === w.id && !G.hasShard(e.id)).map(e => e.id);
    G.save();
    AudioSys.play('win');
    G.bigBurst();
    G.grantShards(rest, ()=>{
      const c = G.counts();
      if (c.crystals >= 8){
        G.showEnding();
      } else {
        G.dialog({
          title: '💠 星核夺回！',
          html: '<div style="line-height:2;color:var(--dim)">「' + w.nameCN + '」的星核已点亮。<br>本星域全部 <b style="color:var(--gold)">' + G.worldShards(w.id).total + '</b> 枚公式残片均已收录图鉴。<br>已点亮星核：<b style="color:var(--cyan)">' + c.crystals + ' / 8</b></div>',
          buttons: [{ label: '返回星图', cls: 'primary', fn: ()=> G.show('galaxy') }]
        });
      }
    });
  };

  /* ---------- shared mission helpers ---------- */
  G.goalbar = function(host, label, textHTML){
    let gb = host.querySelector(':scope > .goalbar');
    if (!gb){ gb = G.el('div', 'goalbar'); host.appendChild(gb); }
    gb.innerHTML = '<div class="g-label">' + label + '</div><div class="g-text">' + textHTML + '</div>';
    return gb;
  };
  G.pips = function(host, n){
    const wrap = G.el('div', 'round-pips');
    const pips = [];
    for (let i=0;i<n;i++){ const p = G.el('div','pip'); pips.push(p); wrap.appendChild(p); }
    host.appendChild(wrap);
    return {
      set(i, st){ pips.forEach((p,k)=>{ p.classList.toggle('cur', k===i && st==='cur'); }); if (st==='ok') pips[i].classList.add('ok'); if (st==='bad') pips[i].classList.add('bad'); if (st==='cur') pips[i].classList.add('cur'); },
      mark(i, ok){ pips[i].classList.remove('cur'); pips[i].classList.add(ok?'ok':'bad'); }
    };
  };
  G.banner = function(host, kind, big, small){
    const b = G.el('div', 'result-banner ' + kind, big + (small?'<small>'+small+'</small>':''));
    host.appendChild(b);
    setTimeout(()=> b.remove(), 1500);
    if (kind === 'good') AudioSys.play('success'); else if (kind === 'bad') AudioSys.play('fail');
    return b;
  };
  G.slider = function(opts){
    // {label, min, max, step, value, unit, fmt, oninput} → {el, get, set, readout}
    const wrap = G.el('div', 'ctrl');
    const lab = G.el('label', '', '<span>' + opts.label + '</span><b></b>');
    const inp = document.createElement('input');
    inp.type = 'range'; inp.min = opts.min; inp.max = opts.max; inp.step = opts.step || 0.01; inp.value = opts.value;
    const b = lab.querySelector('b');
    const fmt = opts.fmt || (v => G.num(v, 2) + (opts.unit || ''));
    function upd(){ b.innerHTML = fmt(parseFloat(inp.value)); }
    inp.addEventListener('input', ()=>{ upd(); AudioSys.play('tick'); opts.oninput && opts.oninput(parseFloat(inp.value)); });
    upd();
    wrap.appendChild(lab); wrap.appendChild(inp);
    return { el: wrap, get: ()=> parseFloat(inp.value), set: v => { inp.value = v; upd(); }, input: inp };
  };
  G.numInput = function(label, placeholder){
    const wrap = G.el('div', 'ctrl');
    wrap.appendChild(G.el('label', '', '<span>' + label + '</span>'));
    const nf = G.el('div', 'numfield');
    const inp = document.createElement('input');
    inp.type = 'text'; inp.placeholder = placeholder || '?';
    inp.autocomplete = 'off'; inp.spellcheck = false;
    nf.appendChild(inp);
    wrap.appendChild(nf);
    return { el: wrap, input: inp, get(){ const v = parseFloat(inp.value); return isNaN(v) ? null : v; } };
  };

  window.G = G;
})();
