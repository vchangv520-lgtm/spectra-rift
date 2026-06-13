/* ============ 旋光之城 ARGAND — Complex Numbers ============ */
(function(){
  const TAU = Math.PI*2;
  const fmt = (v,d)=>G.num(v, d===undefined?2:d);

  function drawPlane(ctx, W, H, S){
    const cx = W/2, cy = H/2;
    ctx.strokeStyle = 'rgba(120,160,255,.12)';
    for (let i=-8;i<=8;i++){
      ctx.beginPath(); ctx.moveTo(cx+i*S, 0); ctx.lineTo(cx+i*S, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, cy+i*S); ctx.lineTo(W, cy+i*S); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(190,210,255,.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(0, cy); ctx.lineTo(W, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,209,102,.2)'; ctx.setLineDash([4,5]);
    ctx.beginPath(); ctx.arc(cx, cy, S, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(143,160,200,.8)'; ctx.font = '13px "STIX Two Math",serif';
    ctx.fillText('Re', W-30, cy-8); ctx.fillText('Im', cx+8, 18);
    return { cx, cy };
  }
  function arrowPx(ctx, x0, y0, x1, y1, color, w){
    const a = Math.atan2(y1-y0, x1-x0);
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w||2.6;
    ctx.shadowColor = color; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.moveTo(x0,y0); ctx.lineTo(x1,y1); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x1,y1);
    ctx.lineTo(x1-11*Math.cos(a-.42), y1-11*Math.sin(a-.42));
    ctx.lineTo(x1-11*Math.cos(a+.42), y1-11*Math.sin(a+.42));
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  const zstr = (x, y) => fmt(x) + (y>=0?' + ':' − ') + fmt(Math.abs(y)) + 'i';

  /* ---------- M0 极坐标领航 ---------- */
  function mission0(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    let round = 0, target = null, pr = 1.5, pth = 0.5, done = false;
    const NICE = [
      { r:2,   th: Math.PI/3 },  { r:2.83, th: 3*Math.PI/4 },
      { r:2.5, th:-Math.PI/4 },  { r:3,    th:-2*Math.PI/3 },
      { r:1.5, th: Math.PI/6 },  { r:2,    th: Math.PI/2 }
    ];
    function newRound(){
      target = G.pick(NICE);
      pr = 1; pth = 0;
      pips.set(round, 'cur');
      const tx = target.r*Math.cos(target.th), ty = target.r*Math.sin(target.th);
      G.goalbar(ui, '跃迁信标 '+(round+1)+'/4', '导航塔报告目标舱位于 <b style="color:var(--gold)">z = '+zstr(tx,ty)+'</b><br><span style="font-size:12.5px;color:var(--dim)">用极坐标引擎（r 与 θ）把信标对准它 — 这就是直角 → 极形式换算</span>');
      dock.innerHTML = '';
      dock.appendChild(G.slider({ label:'模 r', min:.5, max:4, step:.01, value:pr, oninput:v=>pr=v }).el);
      dock.appendChild(G.slider({ label:'辐角 θ (rad)', min:-3.14, max:3.14, step:.01, value:pth, oninput:v=>pth=v }).el);
      dock.appendChild(G.btn('🛰 跃迁', 'primary', ()=>{
        const px2 = pr*Math.cos(pth), py2 = pr*Math.sin(pth);
        if (Math.hypot(px2-tx, py2-ty) < 0.25){
          pips.mark(round, true); AudioSys.play('warp');
          G.banner(host, 'good', '对接成功', 'r = '+fmt(target.r)+'，θ = '+fmt(target.th)+' rad');
          round++;
          setTimeout(()=> round >= 4 ? (!done && (done=true, api.done())) : newRound(), 1300);
        } else {
          G.banner(host, 'bad', '偏离航道', '提示：r = √(x²+y²)，θ 看象限');
        }
      }));
    }
    G.loop((dt, t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const S = Math.min(W,H)/9;
      const { cx, cy } = drawPlane(ctx, W, H, S);
      if (!target) return;
      const tx = cx + target.r*Math.cos(target.th)*S, ty = cy - target.r*Math.sin(target.th)*S;
      // target blip
      ctx.save();
      ctx.strokeStyle = 'rgba(255,209,102,.8)'; ctx.lineWidth = 2;
      const pul = 10 + 5*Math.sin(t*4);
      ctx.beginPath(); ctx.arc(tx, ty, pul, 0, TAU); ctx.stroke();
      ctx.fillStyle = '#ffd166'; ctx.beginPath(); ctx.arc(tx, ty, 4, 0, TAU); ctx.fill();
      ctx.restore();
      // player beacon
      const bx = cx + pr*Math.cos(pth)*S, by = cy - pr*Math.sin(pth)*S;
      arrowPx(ctx, cx, cy, bx, by, '#5eead4');
      ctx.font = '20px sans-serif'; ctx.fillText('🛸', bx-10, by-12);
      // theta arc
      ctx.strokeStyle = 'rgba(94,234,212,.6)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 28, 0, -pth, pth > 0); ctx.stroke();
      ctx.fillStyle = '#dfe7ff'; ctx.font = '14.5px "STIX Two Math",serif';
      ctx.fillText('你的信标：'+fmt(pr)+' cis('+fmt(pth)+') = '+zstr(pr*Math.cos(pth), pr*Math.sin(pth)), 20, H-22);
    });
    newRound();
  }

  /* ---------- M1 乘法跃迁 ---------- */
  function mission1(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    let round = 0, done = false;
    let ship, target, cards, used, anim = null, trail = [];

    const CARD_POOL = [
      { r:2,   th: Math.PI/4,  lab:'2 cis(π/4)' },
      { r:0.5, th: Math.PI/2,  lab:'½ cis(π/2)' },
      { r:1,   th: Math.PI/2,  lab:'cis(π/2) = i' },
      { r:1.5, th:-Math.PI/3,  lab:'1.5 cis(−π/3)' },
      { r:1,   th: Math.PI,    lab:'cis(π) = −1' },
      { r:2,   th:-Math.PI/6,  lab:'2 cis(−π/6)' },
      { r:0.5, th:-Math.PI/4,  lab:'½ cis(−π/4)' },
      { r:1.5, th: 2*Math.PI/3,lab:'1.5 cis(2π/3)' }
    ];
    function newRound(){
      const pool = G.shuffle(CARD_POOL);
      const good = [pool[0], pool[1]];
      cards = G.shuffle(good.concat([pool[2], pool[3]]));
      ship = { r: 1, th: G.pick([0, Math.PI/6, -Math.PI/4]) };
      target = { r: ship.r*good[0].r*good[1].r, th: ship.th + good[0].th + good[1].th };
      used = 0; trail = []; anim = null;
      pips.set(round, 'cur');
      G.goalbar(ui, '跃迁谜题 '+(round+1)+'/4 · 还可跃迁 2 次', '选择 <b>2 张</b>乘法卡，把飞船送进金色目标环<br><span style="font-size:12.5px;color:var(--dim)">乘法 = 模相乘 × 辐角相加。先看目标的 r 和 θ，再倒推需要的卡</span>');
      renderCards();
    }
    function renderCards(){
      dock.innerHTML = '';
      cards.forEach(c => {
        const b = G.el('button', 'choice-card', '× ' + c.lab);
        b.style.fontSize = '15px';
        if (c.used) { b.style.opacity = .35; b.disabled = true; }
        b.onclick = ()=>{ if (anim || used >= 2 || c.used) return; AudioSys.play('warp'); jump(c); };
        dock.appendChild(b);
      });
      const reset = G.btn('↺ 重置本回合', 'ghost small', ()=>{ if (!anim) newRound(); });
      dock.appendChild(reset);
    }
    function jump(c){
      c.used = true; used++;
      const from = { r: ship.r, th: ship.th };
      const to = { r: ship.r*c.r, th: ship.th + c.th };
      anim = { from, to, t: 0 };
      ship = to;
    }
    function checkEnd(){
      const sx = ship.r*Math.cos(ship.th), sy = ship.r*Math.sin(ship.th);
      const tx = target.r*Math.cos(target.th), ty = target.r*Math.sin(target.th);
      if (Math.hypot(sx-tx, sy-ty) < 0.3){
        pips.mark(round, true);
        G.banner(host, 'good', '跃迁完成', '|z| 连乘，Arg 连加');
        AudioSys.play('win');
        round++;
        setTimeout(()=> round >= 4 ? (!done && (done=true, api.done())) : newRound(), 1400);
      } else {
        G.banner(host, 'bad', '迷失深空', '看看目标的模和辐角，重选卡片');
        setTimeout(()=>{ cards.forEach(c=>c.used=false); ship = null; newRound2(); }, 1300);
      }
    }
    function newRound2(){ // soft reset same round
      ship = { r: 1, th: 0 };
      const good = cards.slice(); // regenerate fully for fairness
      newRound();
    }
    G.loop((dt, t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const S = Math.min(W,H)/10.5;
      const { cx, cy } = drawPlane(ctx, W, H, S);
      if (!target) return;
      // target ring
      const tx = cx + target.r*Math.cos(target.th)*S, ty = cy - target.r*Math.sin(target.th)*S;
      ctx.save();
      ctx.strokeStyle = 'rgba(255,209,102,.9)'; ctx.lineWidth = 2.5;
      ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(tx, ty, 14 + 4*Math.sin(t*4), 0, TAU); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = 'rgba(255,209,102,.85)'; ctx.font = '12.5px sans-serif'; ctx.textAlign='center';
      ctx.fillText('目标 r='+fmt(target.r)+', θ='+fmt(target.th), tx, ty - 24);
      ctx.textAlign='left';
      // ship pos (animate)
      let sr = ship.r, sth = ship.th;
      if (anim){
        anim.t = Math.min(1, anim.t + dt*1.3);
        const e = 1 - Math.pow(1-anim.t, 3);
        sr = G.lerp(anim.from.r, anim.to.r, e);
        sth = G.lerp(anim.from.th, anim.to.th, e);
        trail.push({ x: sr*Math.cos(sth), y: sr*Math.sin(sth), life: 1 });
        if (anim.t >= 1){
          anim = null;
          renderCards();
          if (used >= 2) setTimeout(checkEnd, 350);
        }
      }
      trail.forEach(p => p.life -= dt*0.7);
      trail = trail.filter(p => p.life > 0);
      trail.forEach(p => {
        ctx.fillStyle = 'rgba(94,234,212,'+(p.life*.5)+')';
        ctx.beginPath(); ctx.arc(cx + p.x*S, cy - p.y*S, 3, 0, TAU); ctx.fill();
      });
      const bx = cx + sr*Math.cos(sth)*S, by = cy - sr*Math.sin(sth)*S;
      arrowPx(ctx, cx, cy, bx, by, 'rgba(94,234,212,.5)', 1.6);
      ctx.font = '24px sans-serif'; ctx.fillText('🚀', bx-12, by+8);
      ctx.fillStyle = '#dfe7ff'; ctx.font = '14.5px "STIX Two Math",serif';
      ctx.fillText('当前：r = '+fmt(sr)+'，θ = '+fmt(sth)+' rad', 20, H-22);
    });
    newRound();
  }

  /* ---------- M2 德摩弗冲锋 ---------- */
  function mission2(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    let round = 0, z = null, nStar = 3, target = null, n = 1, anim = -1, done = false;

    function newRound(){
      const r = G.pick([1.1, 1.15, 1.2, 0.85, 0.8]);
      const th = G.pick([Math.PI/5, Math.PI/4, Math.PI/3, -Math.PI/4, 2*Math.PI/5]);
      nStar = G.ri(3, 6);
      z = { r, th };
      target = { r: Math.pow(r, nStar), th: th*nStar };
      n = 1; anim = -1;
      pips.set(round, 'cur');
      G.goalbar(ui, '德摩弗冲锋 '+(round+1)+'/4', 'z = '+fmt(z.r)+' cis('+fmt(z.th)+')。选择幂次 n，使 <b style="color:var(--gold)">zⁿ</b> 命中目标环<br><span style="font-size:12.5px;color:var(--dim)">读数面板会告诉你 rⁿ 和 nθ — 对照目标推理出 n</span>');
      dock.innerHTML = '';
      const sl = G.slider({ label:'幂次 n', min:1, max:8, step:1, value:1, fmt:v=>v.toFixed(0), oninput:v=>{n=v; anim=-1;} });
      dock.appendChild(sl.el);
      dock.appendChild(G.btn('⚡ 冲锋', 'gold', ()=>{
        if (anim >= 0) return;
        anim = 0; AudioSys.play('laser');
      }));
    }
    G.loop((dt, t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const S = Math.min(W,H)/9.5;
      const { cx, cy } = drawPlane(ctx, W, H, S);
      if (!z) return;
      const tx = cx + target.r*Math.cos(target.th)*S, ty = cy - target.r*Math.sin(target.th)*S;
      ctx.save(); ctx.strokeStyle = 'rgba(255,209,102,.9)'; ctx.lineWidth = 2.5; ctx.shadowColor='#ffd166'; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(tx, ty, 15 + 4*Math.sin(t*4), 0, TAU); ctx.stroke(); ctx.restore();
      // base z
      const zx = cx + z.r*Math.cos(z.th)*S, zy = cy - z.r*Math.sin(z.th)*S;
      arrowPx(ctx, cx, cy, zx, zy, '#5eead4', 2.4);
      ctx.fillStyle = '#5eead4'; ctx.font = '14px "STIX Two Math",serif'; ctx.fillText('z', zx+8, zy-6);
      // animation chain
      if (anim >= 0){
        anim = Math.min(n, anim + dt*2.4);
        for (let k = 2; k <= Math.floor(anim)+ (anim>=n?0:1); k++){
          const kk = Math.min(k, n);
          const prog = G.clamp(anim - (kk-1), 0, 1);
          const r0 = Math.pow(z.r, kk-1), t0 = z.th*(kk-1);
          const r1 = Math.pow(z.r, kk), t1 = z.th*kk;
          const rr = G.lerp(r0, r1, prog), tt2 = G.lerp(t0, t1, prog);
          const px2 = cx + rr*Math.cos(tt2)*S, py2 = cy - rr*Math.sin(tt2)*S;
          ctx.fillStyle = 'rgba(167,139,250,.8)';
          ctx.beginPath(); ctx.arc(px2, py2, 4.5, 0, TAU); ctx.fill();
          if (kk === n && prog >= 1 && anim >= n){
            arrowPx(ctx, cx, cy, px2, py2, '#ffd166', 3);
          }
        }
        if (anim >= n && !G._dmChecked){
          G._dmChecked = true;
          setTimeout(()=>{
            G._dmChecked = false;
            const rx = Math.pow(z.r, n)*Math.cos(z.th*n), ry = Math.pow(z.r, n)*Math.sin(z.th*n);
            const gx = target.r*Math.cos(target.th), gy = target.r*Math.sin(target.th);
            if (Math.hypot(rx-gx, ry-gy) < 0.22){
              pips.mark(round, true);
              G.banner(host, 'good', '正中目标', 'zⁿ = rⁿ cis(nθ)，n = '+n);
              AudioSys.play('win');
              round++;
              setTimeout(()=> round >= 4 ? (!done && (done=true, api.done())) : newRound(), 1400);
            } else {
              G.banner(host, 'bad', '偏离目标', '目标 r = '+fmt(target.r)+' — 哪个 n 让 '+fmt(z.r)+'ⁿ 接近它？');
              anim = -1;
            }
          }, 400);
        }
      }
      // readout
      ctx.fillStyle = '#dfe7ff'; ctx.font = '14.5px "STIX Two Math",serif';
      ctx.fillText('预测：rⁿ = '+fmt(z.r)+'^'+n+' = '+fmt(Math.pow(z.r,n))+'，nθ = '+fmt(z.th*n)+' rad', 20, H-42);
      ctx.fillStyle = 'rgba(255,209,102,.9)';
      ctx.fillText('目标：r = '+fmt(target.r)+'，θ = '+fmt(target.th)+' rad', 20, H-20);
    });
    newRound();
  }

  G.registerWorld({
    id:'argand', order:2,
    nameCN:'旋光之城', nameEN:'ARGAND CITY', emoji:'🌀', colHex:'#a78bfa',
    tagline:'建在复平面上的霓虹都市。这里的市民只用「距离与方向」交谈，乘法是他们的交通工具。',
    note:'复数的两套地址：$x + iy$（加减方便）与 $r\\cis(\\theta)$（乘除方便）。乘法口诀只有六个字：<b>模相乘，角相加</b>。除法反之。$z^{n}$ 就是连乘 $n$ 次：$r^{n}\\cis(n\\theta)$ — 德摩弗定理。主辐角永远在 $(-\\pi, \\pi]$。',
    story:[
      '欢迎来到旋光之城 — 整座城市就是一张复平面 Argand Diagram。',
      '这里每个点都有两套地址：直角的 $x + iy$，和极坐标的 $r\\cis(\\theta)$。',
      '城里的飞船不用油门：乘以一个复数，就会「缩放 + 旋转」。乘以 $i$？原地左转 90°。',
      '德摩弗定理 $z^{n} = r^{n}\\cis(n\\theta)$ 是这里的超级引擎 — 一脚油门连跳 n 步螺旋。',
      '记住主辐角的地盘：$-\\pi < \\Arg(z) \\le \\pi$。越界的导航员会迷路。出发！'
    ],
    boss:{
      name:'镜像双子 · 康朱格', emoji:'🪞',
      taunts:['「你的辐角越界了，可怜虫。」','「模相乘，角相加 — 连这都背不住？」','「我是你的共轭，你的每个负角我都看得见。」'],
      intro:['镜中浮现两个一模一样的身影：「我们是共轭双子。打败我们，需要让旋转与缩放都分毫不差。」']
    },
    missions:[
      { title:'极坐标领航', icon:'🧭', desc:'把直角坐标换算成 r 与 θ，对准目标舱', run: mission0,
        brief:['导航塔只报直角坐标，但你的引擎吃极坐标。','换算心法：$r = \\sqrt{x^{2}+y^{2}}$；θ 先看象限再算 $\\tan$。','两根滑杆，对准金圈，跃迁！'] },
      { title:'乘法跃迁', icon:'🃏', desc:'组合两张乘法卡，旋转+缩放命中目标环', run: mission1,
        brief:['每张卡都是一次乘法：模相乘、辐角相加。','先读目标的 r 和 θ，倒推需要哪两张卡 — 顺序无所谓（乘法交换律）。','选错了会迷失深空，但 Mathnaut 不怕重来。'] },
      { title:'德摩弗冲锋', icon:'🌪', desc:'选准幂次 n，让 zⁿ 沿螺旋正中靶心', run: mission2,
        brief:['超级引擎充能完毕：$z^{n} = r^{n}\\cis(n\\theta)$。','|z| > 1 会向外螺旋，|z| < 1 向内收缩。','看目标的模，推算 n — 然后冲锋！'] }
    ]
  });
})();
