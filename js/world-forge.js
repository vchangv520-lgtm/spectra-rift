/* ============ 形之熔炉 GEOTERRA — Mensuration ============ */
(function(){
  const TAU = Math.PI*2;
  const fmt = (v,d)=>G.num(v, d===undefined?2:d);

  /* ---------- M0 圣殿灌注：体积锻造 ---------- */
  function mission0(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    let round = 0, cur = null, slider = null, pouring = 0, done = false;

    const ROUNDS = [
      { type:'cylinder', fixed:{r:2},   vary:'h', range:[1,8],   label:'高 h' },
      { type:'cone',     fixed:{h:6},   vary:'r', range:[0.8,5], label:'半径 r' },
      { type:'sphere',   fixed:{},      vary:'r', range:[0.8,4], label:'半径 r' },
      { type:'pyramid',  fixed:{b:3},   vary:'h', range:[1,9],   label:'高 h' },
      { type:'cylinder', fixed:{h:5},   vary:'r', range:[0.8,4], label:'半径 r' }
    ];
    function volume(type, d){
      if (type==='cylinder') return Math.PI*d.r*d.r*d.h;
      if (type==='cone') return Math.PI*d.r*d.r*d.h/3;
      if (type==='sphere') return 4/3*Math.PI*d.r**3;
      return d.b*d.b*d.h/3;
    }
    function newRound(){
      const def = ROUNDS[round];
      const ans = G.rf(def.range[0]+ (def.range[1]-def.range[0])*0.25, def.range[1]*0.9);
      const dims = Object.assign({}, def.fixed); dims[def.vary] = ans;
      cur = { def, target: volume(def.type, dims), val: def.range[0] };
      pips.set(round, 'cur');
      const names = { cylinder:'圆柱熔炉', cone:'圆锥熔斗', sphere:'球形反应核', pyramid:'金字塔锻模' };
      const fixedTxt = Object.keys(def.fixed).map(k=>k+' = '+fmt(def.fixed[k],1)).join('，') || '（无固定尺寸）';
      G.goalbar(ui, '第 '+(round+1)+'/5 炉 · '+names[def.type], '已知 '+fixedTxt+'，调整 <b style="color:var(--cyan)">'+def.label+'</b> 使容积 = <b style="color:var(--gold)">'+fmt(cur.target,1)+'</b>');
      dock.innerHTML = '';
      slider = G.slider({ label: def.label, min: def.range[0], max: def.range[1], step:.01, value: cur.val, oninput:v=>cur.val=v });
      dock.appendChild(slider.el);
      const pour = G.btn('🔥 浇铸', 'gold', ()=>{
        const dims2 = Object.assign({}, def.fixed); dims2[def.vary] = cur.val;
        const V = volume(def.type, dims2);
        const ok = Math.abs(V - cur.target)/cur.target < 0.04;
        AudioSys.play('pour');
        pouring = 0.001;
        setTimeout(()=>{
          if (ok){
            pips.mark(round, true); G.banner(host, 'good', '完美浇铸', '误差 '+fmt(Math.abs(V-cur.target)/cur.target*100,1)+'%');
            round++;
            setTimeout(()=> round >= 5 ? finish() : newRound(), 1300);
          } else {
            const over = V > cur.target;
            G.banner(host, 'bad', over?'溢出了！':'没灌满！', '你的容积 '+fmt(V,1)+' / 目标 '+fmt(cur.target,1));
            AudioSys.play('fail');
          }
        }, 900);
      });
      dock.appendChild(pour);
    }
    function finish(){ if (!done){ done = true; api.done(); } }

    G.loop((dt)=>{
      if (pouring > 0) pouring = Math.min(1, pouring + dt*1.4);
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      if (!cur) return;
      const def = cur.def;
      const dims = Object.assign({}, def.fixed); dims[def.vary] = cur.val;
      const V = volume(def.type, dims);
      const cx = W/2, baseY = H*0.78, S = Math.min(W,H)/16;
      const r = (dims.r||dims.b||1)*S, h = (dims.h||2*(dims.r||1))*S;
      // glow floor
      const g = ctx.createRadialGradient(cx, baseY+10, 0, cx, baseY+10, 240);
      g.addColorStop(0,'rgba(251,146,60,.18)'); g.addColorStop(1,'transparent');
      ctx.fillStyle = g; ctx.fillRect(cx-260, baseY-40, 520, 110);
      ctx.save();
      ctx.strokeStyle = 'rgba(255,200,150,.85)'; ctx.lineWidth = 2.5;
      const liquid = 'rgba(251,146,60,';
      const lvl = pouring; // fill fraction of vessel height
      function ell(y, rr, fill){
        ctx.beginPath(); ctx.ellipse(cx, y, rr, rr*0.25, 0, 0, TAU);
        if (fill){ ctx.fillStyle = fill; ctx.fill(); } else ctx.stroke();
      }
      if (def.type === 'cylinder'){
        if (lvl>0){ ctx.fillStyle = liquid+'.5)'; ctx.fillRect(cx-r, baseY - h*lvl, 2*r, h*lvl); ell(baseY - h*lvl, r, liquid+'.8)'); }
        ctx.beginPath(); ctx.moveTo(cx-r, baseY); ctx.lineTo(cx-r, baseY-h); ctx.moveTo(cx+r, baseY); ctx.lineTo(cx+r, baseY-h); ctx.stroke();
        ell(baseY, r); ell(baseY-h, r);
      } else if (def.type === 'cone'){
        if (lvl>0){
          const rl = r*lvl;
          ctx.fillStyle = liquid+'.5)';
          ctx.beginPath(); ctx.moveTo(cx, baseY - 0); // apex down for pour feel? draw apex up, fill from base
          ctx.moveTo(cx - r, baseY); ctx.lineTo(cx - r*(1-lvl), baseY - h*lvl); ctx.lineTo(cx + r*(1-lvl), baseY - h*lvl); ctx.lineTo(cx + r, baseY); ctx.closePath(); ctx.fill();
          ell(baseY - h*lvl, r*(1-lvl), liquid+'.8)');
        }
        ctx.beginPath(); ctx.moveTo(cx-r, baseY); ctx.lineTo(cx, baseY-h); ctx.lineTo(cx+r, baseY); ctx.stroke();
        ell(baseY, r);
      } else if (def.type === 'sphere'){
        const R = r;
        ctx.beginPath(); ctx.arc(cx, baseY-R, R, 0, TAU); ctx.stroke();
        if (lvl>0){
          ctx.save();
          ctx.beginPath(); ctx.arc(cx, baseY-R, R-2, 0, TAU); ctx.clip();
          ctx.fillStyle = liquid+'.5)';
          ctx.fillRect(cx-R, baseY - 2*R*lvl, 2*R, 2*R*lvl);
          ctx.restore();
        }
      } else {
        const w = r*0.95;
        if (lvl>0){
          ctx.fillStyle = liquid+'.5)';
          ctx.beginPath(); ctx.moveTo(cx-w, baseY); ctx.lineTo(cx - w*(1-lvl), baseY - h*lvl); ctx.lineTo(cx + w*(1-lvl), baseY - h*lvl); ctx.lineTo(cx+w, baseY); ctx.closePath(); ctx.fill();
        }
        ctx.beginPath(); ctx.moveTo(cx-w, baseY); ctx.lineTo(cx, baseY-h); ctx.lineTo(cx+w, baseY); ctx.moveTo(cx-w, baseY); ctx.lineTo(cx+w, baseY); ctx.stroke();
      }
      ctx.restore();
      // volume gauge
      const gx = W - 90, gy = H*0.18, gh = H*0.5;
      ctx.fillStyle = 'rgba(255,255,255,.07)'; ctx.fillRect(gx, gy, 26, gh);
      const maxV = cur.target*1.8;
      ctx.fillStyle = Math.abs(V-cur.target)/cur.target < 0.04 ? 'rgba(74,222,128,.75)' : 'rgba(96,165,250,.7)';
      const vh = Math.min(1, V/maxV)*gh;
      ctx.fillRect(gx, gy+gh-vh, 26, vh);
      const ty = gy + gh - Math.min(1, cur.target/maxV)*gh;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(gx-10, ty); ctx.lineTo(gx+36, ty); ctx.stroke();
      ctx.fillStyle = '#ffd166'; ctx.font = '600 12px sans-serif'; ctx.textAlign = 'right';
      ctx.fillText('目标 '+fmt(cur.target,1), gx-14, ty+4);
      ctx.fillStyle = '#dfe7ff'; ctx.fillText('当前 '+fmt(V,1), gx-14, gy+gh+18);
      ctx.textAlign = 'left';
      // live formula
      ctx.font = '15px "STIX Two Math",serif'; ctx.fillStyle = 'rgba(223,231,255,.9)';
      let ftxt;
      if (def.type === 'cylinder') ftxt = 'V = πr²h = π('+fmt(dims.r,1)+')²('+fmt(dims.h,1)+') = '+fmt(V,1);
      else if (def.type === 'cone') ftxt = 'V = ⅓πr²h = ⅓π('+fmt(dims.r,1)+')²('+fmt(dims.h,1)+') = '+fmt(V,1);
      else if (def.type === 'sphere') ftxt = 'V = ⁴⁄₃πr³ = ⁴⁄₃π('+fmt(dims.r,1)+')³ = '+fmt(V,1);
      else ftxt = 'V = ⅓Ah = ⅓('+fmt(dims.b,1)+'²)('+fmt(dims.h,1)+') = '+fmt(V,1);
      ctx.fillText(ftxt, 24, H-26);
    });
    newRound();
  }

  /* ---------- M1 弦月切割 ---------- */
  function mission1(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    let round = 0, r = 3, target = 0, th = 1, done = false;

    function newRound(){
      r = G.pick([2, 2.5, 3, 3.5]);
      const ansTh = G.rf(0.9, 5.2);
      target = r*r/2*(ansTh - Math.sin(ansTh));
      th = 0.5;
      pips.set(round, 'cur');
      G.goalbar(ui, '第 '+(round+1)+'/4 刀 · 能量水晶切割', '半径 r = '+fmt(r,1)+'，旋转切割弦，使<b style="color:var(--gold)">弓形面积 = '+fmt(target,2)+'</b>');
      dock.innerHTML = '';
      dock.appendChild(G.slider({ label:'圆心角 θ (rad)', min:.15, max:6.0, step:.01, value:th, oninput:v=>th=v }).el);
      dock.appendChild(G.btn('⚡ 切割', 'gold', ()=>{
        const A = r*r/2*(th - Math.sin(th));
        if (Math.abs(A-target)/target < 0.045){
          pips.mark(round, true); AudioSys.play('laser');
          G.banner(host, 'good', '完美切割', '弓形面积 '+fmt(A,2));
          round++;
          setTimeout(()=> round >= 4 ? (!done && (done=true, api.done())) : newRound(), 1300);
        } else {
          G.banner(host, 'bad', Math.abs(A)>Math.abs(target)?'切多了！':'切少了！', '你的面积 '+fmt(A,2)+' / 目标 '+fmt(target,2));
        }
      }));
    }
    G.loop((dt, t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const cx = W/2, cy = H/2 - 10, S = Math.min(W,H)/9.5;
      const R = r*S;
      // crystal circle
      ctx.save();
      ctx.strokeStyle = 'rgba(94,234,212,.6)'; ctx.lineWidth = 2.4;
      ctx.shadowColor = '#5eead4'; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
      ctx.restore();
      const a0 = -th/2 - Math.PI/2 + Math.sin(t*0.4)*0.0; // rotate display slightly? keep static
      const a1 = th/2 - Math.PI/2;
      // sector
      ctx.fillStyle = 'rgba(94,234,212,.1)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath(); ctx.fill();
      // triangle
      ctx.fillStyle = 'rgba(244,114,182,.22)';
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx+R*Math.cos(a0), cy+R*Math.sin(a0));
      ctx.lineTo(cx+R*Math.cos(a1), cy+R*Math.sin(a1)); ctx.closePath(); ctx.fill();
      // segment
      ctx.fillStyle = 'rgba(255,209,102,.42)';
      ctx.beginPath(); ctx.moveTo(cx+R*Math.cos(a0), cy+R*Math.sin(a0));
      ctx.arc(cx, cy, R, a0, a1); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx+R*Math.cos(a0), cy+R*Math.sin(a0)); ctx.lineTo(cx+R*Math.cos(a1), cy+R*Math.sin(a1)); ctx.stroke();
      const A = r*r/2*(th - Math.sin(th));
      ctx.fillStyle = '#dfe7ff'; ctx.font = '15px "STIX Two Math",serif'; ctx.textAlign = 'center';
      ctx.fillText('弓形 = ½r²(θ − sin θ) = ½('+fmt(r,1)+')²('+fmt(th,2)+' − '+fmt(Math.sin(th),2)+') = '+fmt(A,2), cx, H-30);
      ctx.fillStyle = 'rgba(143,160,200,.9)'; ctx.font = '12.5px sans-serif';
      ctx.fillText('青色扇形 − 粉色三角形 = 金色弓形', cx, H-10);
      ctx.textAlign = 'left';
    });
    newRound();
  }

  /* ---------- M2 三角雷达 ---------- */
  function mission2(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    let round = 0, cur = null, done = false, flash = 0;

    function mkRounds(){
      return [
        (()=>{ const b=G.pick([4,6,8]), c=G.pick([3,5]), A=G.pick([30,90,150]);
          return { kind:'area', tri:{b,c,A}, q:'信标三角区：b = '+b+'，c = '+c+'，夹角 A = '+A+'°。输入面积锁定目标：',
            ans: 0.5*b*c*Math.sin(A*Math.PI/180), tol: 0.05, hint:'A = ½bc·sin(A)' }; })(),
        (()=>{ const a=G.pick([6,10]), A=30, B=G.pick([90,45,60]);
          const b = a*Math.sin(B*Math.PI/180)/Math.sin(A*Math.PI/180);
          return { kind:'sine', tri:{a,A,B}, q:'测得 a = '+a+'，A = 30°，B = '+B+'°。求边 b（保留 2 位小数）：',
            ans: b, tol: 0.05, hint:'b = a·sin(B)/sin(A)' }; })(),
        (()=>{ const a=G.pick([3,5]), b=G.pick([4,6]), C=G.pick([60,90,120]);
          const c = Math.sqrt(a*a+b*b-2*a*b*Math.cos(C*Math.PI/180));
          return { kind:'cos', tri:{a,b,C}, q:'两臂 a = '+a+'，b = '+b+'，夹角 C = '+C+'°。求第三边 c：',
            ans: c, tol: 0.05, hint:'c² = a² + b² − 2ab·cos(C)' }; })(),
        (()=>{ const b=G.pick([5,7]), c=G.pick([4,6]), A=G.pick([45,60,120]);
          return { kind:'area', tri:{b,c,A}, q:'第二信标区：b = '+b+'，c = '+c+'，A = '+A+'°。求面积：',
            ans: 0.5*b*c*Math.sin(A*Math.PI/180), tol: 0.05, hint:'A = ½bc·sin(A)' }; })(),
        (()=>{ const a=4, b=7, C=G.pick([60,120]);
          const c = Math.sqrt(a*a+b*b-2*a*b*Math.cos(C*Math.PI/180));
          return { kind:'cos', tri:{a,b,C}, q:'最后封锁：a = 4，b = 7，夹角 C = '+C+'°。求 c：',
            ans: c, tol: 0.05, hint:'c² = a² + b² − 2ab·cos(C)' }; })()
      ];
    }
    const ROUNDS = mkRounds();
    function newRound(){
      cur = ROUNDS[round];
      pips.set(round, 'cur');
      G.goalbar(ui, '雷达扫描 '+(round+1)+'/5 · '+(cur.kind==='area'?'面积锁定':cur.kind==='sine'?'正弦定理':'余弦定理'), cur.q + ' <span style="color:var(--dim);font-size:12px">(' + cur.hint + '，允许 ±'+(cur.tol*100)+'% 或 ±0.05)</span>');
      dock.innerHTML = '';
      const inp = G.numInput('你的答案', '数值');
      dock.appendChild(inp.el);
      const fire = ()=>{
        const v = inp.get();
        if (v === null){ G.toast('请输入数字','red'); return; }
        const ok = Math.abs(v - cur.ans) <= Math.max(0.05, cur.ans*cur.tol);
        if (ok){
          pips.mark(round, true); flash = 1; AudioSys.play('success');
          G.banner(host, 'good', '目标锁定', '精确值 ≈ '+fmt(cur.ans,2));
          round++;
          setTimeout(()=> round >= 5 ? (!done && (done=true, api.done())) : newRound(), 1300);
        } else {
          G.banner(host, 'bad', '信号偏移', '再算一次 — '+cur.hint);
        }
      };
      dock.appendChild(G.btn('📡 发射', 'gold', fire));
      inp.input.addEventListener('keydown', e=>{ if (e.key==='Enter') fire(); });
      setTimeout(()=> inp.input.focus(), 80);
    }
    G.loop((dt, t)=>{
      flash = Math.max(0, flash - dt*1.4);
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const cx = W/2, cy = H/2 - 8, R = Math.min(W,H)*0.34;
      // radar rings
      ctx.strokeStyle = 'rgba(74,222,128,.18)';
      for (let i=1;i<=4;i++){ ctx.beginPath(); ctx.arc(cx, cy, R*i/4, 0, TAU); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(cx-R, cy); ctx.lineTo(cx+R, cy); ctx.moveTo(cx, cy-R); ctx.lineTo(cx, cy+R); ctx.stroke();
      // sweep
      const sw = (t*1.1) % TAU;
      const grad = ctx.createConicGradient ? null : null;
      ctx.fillStyle = 'rgba(74,222,128,.12)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, sw, sw+0.6); ctx.closePath(); ctx.fill();
      // triangle (schematic from cur)
      if (cur){
        const tri = cur.tri;
        let P=[0,0], Q, Rp, S = R/10;
        if (cur.kind==='area'){ Q=[tri.b*S,0]; const a=tri.A*Math.PI/180; Rp=[tri.c*S*Math.cos(a), -tri.c*S*Math.sin(a)]; }
        else if (cur.kind==='sine'){ const A=tri.A*Math.PI/180,B=tri.B*Math.PI/180,C=Math.PI-A-B; const scale=tri.a*S/Math.sin(A);
          Q=[scale*Math.sin(C),0]; Rp=[scale*Math.sin(B)*Math.cos(A), -scale*Math.sin(B)*Math.sin(A)]; }
        else { Q=[tri.a*S,0]; const c2=tri.C*Math.PI/180; Rp=[tri.b*S*Math.cos(c2), -tri.b*S*Math.sin(c2)]; }
        const ox = cx - (Q[0]+Rp[0])/3, oy = cy + 40 - (Rp[1])/3;
        ctx.save();
        ctx.strokeStyle = flash > 0 ? 'rgba(255,209,102,'+(0.5+flash*0.5)+')' : 'rgba(94,234,212,.8)';
        ctx.lineWidth = 2.4; ctx.shadowColor = '#5eead4'; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(ox+Q[0], oy+Q[1]); ctx.lineTo(ox+Rp[0], oy+Rp[1]); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = 'rgba(94,234,212,.07)'; ctx.fill();
        ctx.restore();
        // blips
        [[ox,oy],[ox+Q[0],oy+Q[1]],[ox+Rp[0],oy+Rp[1]]].forEach(p=>{
          ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(p[0], p[1], 4, 0, TAU); ctx.fill();
        });
      }
    });
    newRound();
  }

  G.registerWorld({
    id:'forge', order:1,
    nameCN:'形之熔炉', nameEN:'GEOTERRA FORGE', emoji:'🌋', colHex:'#fb923c',
    tagline:'一颗由熔岩与几何构成的锻造星。这里的工匠用体积公式浇铸星舰部件，用三角定律校准雷达。',
    note: R(),
    story:[
      '滋——通讯接通。欢迎登陆形之熔炉，Mathnaut。我是你的领航智核 AXIOM-7。',
      '这颗星球的锻造文明崩溃了：公理之核碎裂后，熔炉忘记了「体积」，雷达忘记了「三角」。',
      '你需要亲手重启它们。记住口诀：柱体 = 底×高；尖顶体 = 再乘 $\\frac{1}{3}$；球 = $\\frac{4}{3}\\pi r^{3}$。',
      '弓形？扇形减三角形而已。雷达三角？正弦定理配「对边对角」，余弦定理配「两边夹角」。',
      '理论说完了 —— 现在，点火！'
    ],
    boss:{
      name:'熔岩巨像 · 墨提斯', emoji:'🗿',
      taunts:['「你的体积少了三分之一，就像圆锥嘲笑圆柱。」','「测不准我的边长，就测不准你的命运。」','「弧度！是弧度，不是角度！」'],
      intro:['巨像苏醒：「想要星核？先让我看看你浇铸公式的手艺。」','答对削减它的护甲，答错损失护盾。它的弱点：所有 Mensuration 公式。']
    },
    missions:[
      { title:'圣殿灌注', icon:'🫗', desc:'调整尺寸，精确浇铸 5 炉指定容积', run: mission0,
        brief:['熔炉控制台亮起：每一炉都标着目标容积。','拖动滑杆改变尺寸，注意看右侧体积计实时变化 —— 公式就在炉底。','误差 4% 以内即算完美浇铸。'] },
      { title:'弦月切割', icon:'🌙', desc:'用 θ 控制切割弦，切出指定弓形面积', run: mission1,
        brief:['能量水晶只能沿「弦」切割。','金色弓形 = 青色扇形 − 粉色三角形：$\\frac{r^{2}}{2}(\\theta - \\sin(\\theta))$。','调 θ，看三块区域此消彼长。'] },
      { title:'三角雷达', icon:'📡', desc:'用正弦/余弦定理与面积公式锁定信标', run: mission2,
        brief:['雷达只认数字：算出来，输进去，发射。','「对边对角」→ 正弦定理；「两边夹角」→ 余弦定理；面积 = $\\frac{1}{2}bc\\sin(A)$。','可以用草稿纸 — 真正的 Mathnaut 都用。'] }
    ]
  });
  function R(){
    return '柱体直接「底 × 高」，尖顶体（锥/金字塔）再乘 $\\frac{1}{3}$，球是 $\\frac{4}{3}\\pi r^{3}$。三角形面积 $\\frac{1}{2}bc\\sin(A)$ 的本质仍是底乘高除二。选定理口诀：知道「边和它的对角」→ 正弦定理；知道「两边夹角」或「三边」→ 余弦定理。';
  }
})();
