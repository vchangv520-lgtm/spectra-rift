/* ============ 概率赌城 STOCHASTICA — Probability & Statistics ============ */
(function(){
  const fmt = (v,d)=>G.num(v, d===undefined?2:d);
  const TAU = Math.PI*2;

  /* shared: histogram sim panel */
  function simPanel(canvas, getVal, theory){
    const st = { spins:0, sum:0, sum2:0, bins:{}, running:false, max:400 };
    st.start = ()=>{ st.spins=0; st.sum=0; st.sum2=0; st.bins={}; st.running = true; };
    st.frame = (ctx, W, H)=>{
      if (st.running){
        for (let i=0;i<10 && st.spins<st.max;i++){
          const v = getVal();
          st.spins++; st.sum += v; st.sum2 += v*v;
          const k = Math.round(v*2)/2;
          st.bins[k] = (st.bins[k]||0)+1;
        }
        if (st.spins >= st.max) st.running = false;
        if (st.spins % 40 < 10) AudioSys.play('tick');
      }
      const t = theory();
      const sd = Math.sqrt(Math.max(0.0001, t.V));
      const x0 = t.E - Math.max(5, 3.5*sd), x1 = t.E + Math.max(5, 3.5*sd);
      const px = x => (x - x0)/(x1 - x0)*W;
      const maxC = Math.max(1, ...Object.values(st.bins));
      Object.keys(st.bins).forEach(k=>{
        const val = parseFloat(k);
        const bw = Math.max(3, W/(x1-x0)*0.5 - 2);
        const hh = st.bins[k]/maxC*(H-110);
        ctx.fillStyle = 'rgba(96,165,250,.55)';
        ctx.fillRect(px(val)-bw/2, H-46-hh, bw, hh);
      });
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(px(t.E), 30); ctx.lineTo(px(t.E), H-40); ctx.stroke();
      ctx.fillStyle = 'rgba(255,209,102,.12)';
      ctx.fillRect(px(t.E-sd), 34, px(t.E+sd)-px(t.E-sd), H-78);
      ctx.fillStyle = '#ffd166'; ctx.font = '600 13px sans-serif'; ctx.textAlign='center';
      ctx.fillText('理论 E = '+fmt(t.E)+' · 理论 Var = '+fmt(t.V)+'（金带 = ±1 sd）', px(t.E), 22);
      ctx.textAlign='left';
      if (st.spins > 0){
        const m = st.sum/st.spins, vv = st.sum2/st.spins - m*m;
        ctx.fillStyle = '#8fa0c8'; ctx.font = '13px sans-serif';
        ctx.fillText('已转 '+st.spins+' 次 ｜ 实测均值 '+fmt(m)+' ｜ 实测方差 '+fmt(vv), 16, H-14);
      }
      return !st.running && st.spins >= st.max;
    };
    return st;
  }

  /* ---------- M0 变换老虎机 ---------- */
  function mission0(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    const ROUNDS = [ {a:2,b:3}, {a:-1,b:10}, {a:1,b:5}, {a:3,b:-2} ];
    const muX = 3.5, varX = 35/12;
    let round = 0, cur = null, sim = null, phase = 'predict', pred = null, done = false;

    function newRound(){
      cur = ROUNDS[round]; phase = 'predict'; sim = null;
      pips.set(round, 'cur');
      G.goalbar(ui, '老虎机 '+(round+1)+'/4', '机器 X：骰子 1–6（μ = 3.5，σ² ≈ 2.92）。赔率改装：<b style="color:var(--gold)">Y = '+cur.a+'X '+(cur.b>=0?'+ '+cur.b:'− '+(-cur.b))+'</b><br><span style="font-size:12.5px;color:var(--dim)">先预测 E(Y) 和 Var(Y)，再开闸验证 — 预测对了才算赢</span>');
      dock.innerHTML = '';
      const ie = G.numInput('预测 E(Y)'), iv = G.numInput('预测 Var(Y)');
      dock.appendChild(ie.el); dock.appendChild(iv.el);
      dock.appendChild(G.btn('🎰 锁定并开闸', 'gold', ()=>{
        const e = ie.get(), vv = iv.get();
        if (e === null || vv === null){ G.toast('两个预测都要填','red'); return; }
        const tE = cur.a*muX + cur.b, tV = cur.a*cur.a*varX;
        pred = { e, vv, okE: Math.abs(e-tE) < 0.15, okV: Math.abs(vv-tV)/tV < 0.12 };
        phase = 'sim';
        sim = simPanel(canvas, ()=> cur.a*G.ri(1,6)+cur.b, ()=>({ E: tE, V: tV }));
        sim.start();
        dock.innerHTML = '<div style="color:var(--dim);font-size:13px;padding:6px 10px">模拟中…看实测值逼近理论值</div>';
      }));
    }
    G.loop(()=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      if (phase === 'predict'){
        ctx.font = '70px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('🎰', W/2, H/2 - 30);
        ctx.fillStyle = '#8fa0c8'; ctx.font = '15px sans-serif';
        ctx.fillText('线索：E(aX+b) = a·E(X) + b ｜ Var(aX+b) = a²·Var(X)（b 平移不改变散布！）', W/2, H/2 + 30);
        ctx.textAlign = 'left';
        return;
      }
      if (sim && sim.frame(ctx, W, H)){
        sim = null;
        const tE = cur.a*muX + cur.b, tV = cur.a*cur.a*varX;
        if (pred.okE && pred.okV){
          pips.mark(round, true);
          G.banner(host, 'good', '庄家认输', 'E = '+fmt(tE)+'，Var = '+fmt(tV));
          round++;
          setTimeout(()=> round >= 4 ? (!done && (done=true, api.done())) : newRound(), 1500);
        } else {
          G.banner(host, 'bad', '预测失误', (pred.okE?'':'E 应为 a·μ+b = '+fmt(tE)+'；')+(pred.okV?'':'Var 应为 a²σ² = '+fmt(tV)+'（b 不参与！负号被平方）'));
          setTimeout(newRound, 2400);
        }
      }
    });
    newRound();
  }

  /* ---------- M1 风险合成 ---------- */
  function mission1(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // X1: die 1-6 (μ3.5, var 2.92); X2: uniform {2,4,6} (μ4, var 8/3)
    const m1 = 3.5, v1 = 35/12, m2 = 4, v2 = 8/3;
    const drawX2 = ()=> G.pick([2,4,6]);
    const ROUNDS = [ {a:2,b:1}, {a:1,b:-1}, {a:1,b:1}, {a:3,b:-2} ];
    let round = 0, cur = null, sim = null, phase='predict', pred=null, done = false;
    function newRound(){
      cur = ROUNDS[round]; phase='predict'; sim=null;
      pips.set(round, 'cur');
      const sign = cur.b>=0?' + '+cur.b:' − '+(-cur.b);
      G.goalbar(ui, '合成台 '+(round+1)+'/4', '独立机器 X₁（μ=3.5, σ²≈2.92）与 X₂（μ=4, σ²≈2.67）。合成：<b style="color:var(--gold)">Y = '+cur.a+'X₁'+sign+'X₂</b>'+(cur.b===-1?'<br><b style="color:var(--red)">注意：相减时方差仍然相加！</b>':''));
      dock.innerHTML = '';
      const ie = G.numInput('预测 E(Y)'), iv = G.numInput('预测 Var(Y)');
      dock.appendChild(ie.el); dock.appendChild(iv.el);
      dock.appendChild(G.btn('⚗️ 合成！', 'gold', ()=>{
        const e = ie.get(), vv = iv.get();
        if (e === null || vv === null){ G.toast('两个预测都要填','red'); return; }
        const tE = cur.a*m1 + cur.b*m2, tV = cur.a*cur.a*v1 + cur.b*cur.b*v2;
        pred = { okE: Math.abs(e-tE) < 0.2, okV: Math.abs(vv-tV)/tV < 0.12 };
        phase='sim';
        sim = simPanel(canvas, ()=> cur.a*G.ri(1,6) + cur.b*drawX2(), ()=>({E:tE, V:tV}));
        sim.start();
        dock.innerHTML = '<div style="color:var(--dim);font-size:13px;padding:6px 10px">两台机器同时运转、叠加产出…</div>';
      }));
    }
    G.loop(()=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      if (phase === 'predict'){
        ctx.font = '54px sans-serif'; ctx.textAlign='center';
        ctx.fillText('🎲 ⚗️ 🎯', W/2, H/2 - 30);
        ctx.fillStyle = '#8fa0c8'; ctx.font = '15px sans-serif';
        ctx.fillText('E 逐项拆：a₁μ₁ + a₂μ₂ ｜ Var 系数平方：a₁²σ₁² + a₂²σ₂²（独立时）', W/2, H/2 + 30);
        ctx.textAlign='left';
        return;
      }
      if (sim && sim.frame(ctx, W, H)){
        sim = null;
        const tE = cur.a*m1 + cur.b*m2, tV = cur.a*cur.a*v1 + cur.b*cur.b*v2;
        if (pred.okE && pred.okV){
          pips.mark(round, true);
          G.banner(host, 'good', '合成成功', 'E = '+fmt(tE)+'，Var = '+fmt(tV));
          round++;
          setTimeout(()=> round >= 4 ? (!done && (done=true, api.done())) : newRound(), 1500);
        } else {
          G.banner(host, 'bad', '合成失败', 'E = a₁μ₁+a₂μ₂ = '+fmt(tE)+' ｜ Var = a₁²σ₁²+a₂²σ₂² = '+fmt(tV));
          setTimeout(newRound, 2600);
        }
      }
    });
    newRound();
  }

  /* ---------- M2 均值狙击 ---------- */
  function mission2(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    const SIG = 10;
    const ROUNDS = [ {wmax:16}, {wmax:10}, {wmax:6}, {wmax:4.2} ];
    let round = 0, mu = 50, n = 25, z = 1.96, nets = [], tries = 0, reveal = false, done = false;
    const gauss = ()=>{ let s=0; for (let i=0;i<12;i++) s+=Math.random(); return mu + SIG*(s-6); };

    function newRound(){
      mu = G.rf(42, 58); nets = []; tries = 0; reveal = false;
      pips.set(round, 'cur');
      buildDock();
      G.goalbar(ui, '悬赏 '+(round+1)+'/4 · 真值 μ 被庄家藏起来了', '撒一张<b>宽度 ≤ '+ROUNDS[round].wmax+'</b> 的置信网罩住 μ（3 次机会）<br><span style="font-size:12.5px;color:var(--dim)">网宽 = 2·z·s/√n。n 大网窄但贵；z 大网宽但稳 — 权衡吧，狙击手</span>');
    }
    function buildDock(){
      dock.innerHTML = '';
      const nWrap = G.el('div','ctrl');
      nWrap.innerHTML = '<label><span>样本量 n（成本↑）</span></label>';
      const nRow = G.el('div',''); nRow.style.cssText='display:flex;gap:6px';
      [9, 25, 100].forEach(v=>{
        const b = G.el('button','choice-card', 'n='+v);
        b.style.cssText = 'min-width:64px;padding:8px 10px;font-size:14px'+(n===v?';border-color:var(--cyan);background:rgba(94,234,212,.15)':'');
        b.onclick = ()=>{ n=v; AudioSys.play('click'); buildDock(); };
        nRow.appendChild(b);
      });
      nWrap.appendChild(nRow); dock.appendChild(nWrap);
      const zWrap = G.el('div','ctrl');
      zWrap.innerHTML = '<label><span>z 值（置信度）</span></label>';
      const zRow = G.el('div',''); zRow.style.cssText='display:flex;gap:6px';
      [[1.0,'68%'],[1.96,'95%'],[2.58,'99%']].forEach(([v,lab])=>{
        const b = G.el('button','choice-card', 'z='+v+'<br><small style="font-size:10px">'+lab+'</small>');
        b.style.cssText = 'min-width:64px;padding:6px 10px;font-size:13px'+(z===v?';border-color:var(--cyan);background:rgba(94,234,212,.15)':'');
        b.onclick = ()=>{ z=v; AudioSys.play('click'); buildDock(); };
        zRow.appendChild(b);
      });
      zWrap.appendChild(zRow); dock.appendChild(zWrap);
      const w = 2*z*SIG/Math.sqrt(n);
      const info = G.el('div','ctrl');
      info.innerHTML = '<label><span>预计网宽</span><b style="color:'+(w<=ROUNDS[round].wmax?'#4ade80':'#fb7185')+'">'+fmt(w,1)+(w<=ROUNDS[round].wmax?' ✓':' 超标!')+'</b></label><label><span>已用次数</span><b>'+tries+'/3</b></label>';
      dock.appendChild(info);
      dock.appendChild(G.btn('🕸 撒网', 'gold', throwNet));
    }
    function throwNet(){
      const planned = 2*z*SIG/Math.sqrt(n);
      if (planned > ROUNDS[round].wmax){ G.toast('网太宽，违反悬赏合同 — 提高 n 或降低 z','red'); return; }
      tries++;
      let sum=0, sum2=0;
      for (let i=0;i<n;i++){ const x = gauss(); sum+=x; sum2+=x*x; }
      const xb = sum/n, s = Math.sqrt(Math.max(0,(sum2-n*xb*xb)/(n-1)));
      const half = z*s/Math.sqrt(n);
      const caught = Math.abs(xb-mu) <= half;
      nets.push({ xb, half, caught });
      AudioSys.play('pour');
      setTimeout(()=>{
        if (caught){
          reveal = true;
          pips.mark(round, true);
          G.banner(host, 'good', '抓住了 μ！', 'μ = '+fmt(mu,1)+' 落在 ('+fmt(xb-half,1)+', '+fmt(xb+half,1)+') 内');
          AudioSys.play('win');
          round++;
          setTimeout(()=> round >= 4 ? (!done && (done=true, api.done())) : newRound(), 1800);
        } else if (tries >= 3){
          reveal = true;
          G.banner(host, 'bad', '悬赏失败', 'μ = '+fmt(mu,1)+' 漏网了 — 想想 68% 的网为什么常空');
          setTimeout(newRound, 2200);
        } else {
          G.banner(host, 'bad', '漏网！', '还剩 '+(3-tries)+' 次机会');
          buildDock();
        }
      }, 700);
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const x0 = 20, x1 = 80;
      const px = x => (x-x0)/(x1-x0)*W;
      // population curve
      ctx.strokeStyle = 'rgba(96,165,250,.5)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i=0;i<=300;i++){
        const x = x0 + (x1-x0)*i/300;
        const y = H*0.36 - Math.exp(-((x-50)**2)/(2*SIG*SIG))*H*0.22; // centred at 50 as decoy display
        i?ctx.lineTo(px(x),y):ctx.moveTo(px(x),y);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(143,160,200,.8)'; ctx.font = '12.5px sans-serif';
      ctx.fillText('总体（σ = 10，中心未知）', px(62), H*0.2);
      // hidden mu
      if (reveal){
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5; ctx.setLineDash([6,4]);
        ctx.beginPath(); ctx.moveTo(px(mu), H*0.12); ctx.lineTo(px(mu), H*0.85); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = '#ffd166'; ctx.fillText('μ = '+fmt(mu,1), px(mu)+6, H*0.14);
      } else {
        ctx.fillStyle = 'rgba(255,209,102,.5)'; ctx.font = '15px sans-serif';
        ctx.fillText('μ = ❓', px(50)-16, H*0.14);
      }
      // nets
      nets.forEach((nt, i)=>{
        const y = H*0.5 + i*30;
        ctx.strokeStyle = nt.caught===true && reveal ? 'rgba(74,222,128,.9)' : reveal||i<nets.length ? (nt.caught?'rgba(74,222,128,.9)':'rgba(251,113,133,.9)') : 'rgba(255,255,255,.6)';
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(px(nt.xb-nt.half), y); ctx.lineTo(px(nt.xb+nt.half), y); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.fillRect(px(nt.xb)-1.5, y-5, 3, 10);
        ctx.fillStyle = '#8fa0c8'; ctx.font = '11.5px sans-serif';
        ctx.fillText('x̄ = '+fmt(nt.xb,1)+' ± '+fmt(nt.half,1), px(nt.xb+nt.half)+8, y+4);
      });
    });
    newRound();
  }

  G.registerWorld({
    id:'casino', order:3,
    nameCN:'概率赌城', nameEN:'CASINO STOCHASTICA', emoji:'🎲', colHex:'#f472b6',
    tagline:'霓虹赌城，庄家通晓期望与方差。想赢它？比它更懂随机。',
    note:'期望是「重心」：线性变换直接跟着走 $\\E(aX+b)=a\\E(X)+b$。方差是「散布的平方尺度」：$+b$ 无感、$a$ 要平方。独立变量相加时方差<b>永远相加</b>（哪怕是 $X-Y$）。样本均值的标准差按 $\\frac{\\sigma}{\\sqrt{n}}$ 缩小 — 置信网因此越抽越窄，但缩一半要付 4 倍样本。',
    story:[
      '叮 — 欢迎光临概率赌城。这里的庄家从不出千，它只是比所有人更懂随机。',
      '第一课：期望 E 是分布的重心。机器改装成 $aX+b$？重心跟着变 $a\\E(X)+b$。',
      '第二课：方差 Var 是「散布」。平移 $+b$ 它毫无感觉，缩放 $a$ 要付平方的代价 $a^{2}$。',
      '第三课：独立的随机源相加，方差只增不减 — 哪怕你做的是减法。庄家最爱赌客忘记这条。',
      '最后的狙击场：真值 $\\mu$ 藏在幕后，你的置信网宽是 $2z\\frac{s}{\\sqrt{n}}$。下注吧！'
    ],
    boss:{
      name:'庄家 · 拉普拉斯', emoji:'🎩',
      taunts:['「方差为负？我的赌场谢绝幻想家。」','「b 只是平移，它动不了我的方差。」','「想让网窄一半？拿 4 倍筹码来。」'],
      intro:['庄家缓缓抬头：「整座赌城我只输给数学。让我看看你是不是数学。」']
    },
    missions:[
      { title:'变换老虎机', icon:'🎰', desc:'预测 aX+b 的期望与方差，开闸验证', run: mission0,
        brief:['这台老虎机被改装过：产出 Y = aX + b。','开闸前必须申报你预测的 E 和 Var — 申报错了庄家通吃。','记住：b 平移重心却动不了方差；a 要平方。'] },
      { title:'风险合成', icon:'⚗️', desc:'合成两台独立机器，算清叠加后的 E 与 Var', run: mission1,
        brief:['两台独立机器的产出可以加权合成。','期望逐项拆开；方差要给每个系数<b>平方</b>再相加。','小心第 2 回合的减法陷阱。'] },
      { title:'均值狙击', icon:'🕸', desc:'设计置信网（选 n 与 z），抓住隐藏的真值 μ', run: mission2,
        brief:['真值 μ 被藏起来了，你只能抽样。','网宽 = 2z·s/√n：n 买精度，z 买保险。','合同限制网宽 — 用 √n 的力量完成狙击。'] }
    ]
  });
})();
