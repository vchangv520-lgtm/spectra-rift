/* ============ 微分急流 FLUXION RAPIDS — Calculus (derivatives & integrals) ============ */
(function(){
  const fmt = (v,d)=>G.num(v, d===undefined?2:d);
  const TAU = Math.PI*2;

  function plotView(canvas, box){
    const { ctx, W, H } = G.fitCanvas(canvas);
    const px = x => (x-box.x0)/(box.x1-box.x0)*W;
    const py = y => H - (y-box.y0)/(box.y1-box.y0)*H;
    function axes(){
      ctx.strokeStyle='rgba(120,160,255,.1)'; ctx.lineWidth=1;
      for (let x=Math.ceil(box.x0);x<=box.x1;x++){ ctx.beginPath(); ctx.moveTo(px(x),0); ctx.lineTo(px(x),H); ctx.stroke(); }
      for (let y=Math.ceil(box.y0);y<=box.y1;y++){ ctx.beginPath(); ctx.moveTo(0,py(y)); ctx.lineTo(W,py(y)); ctx.stroke(); }
      ctx.strokeStyle='rgba(190,210,255,.4)'; ctx.lineWidth=1.4;
      ctx.beginPath(); ctx.moveTo(0,py(0)); ctx.lineTo(W,py(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(0),0); ctx.lineTo(px(0),H); ctx.stroke();
    }
    function plot(f,col,w,dash){
      ctx.save(); ctx.strokeStyle=col; ctx.lineWidth=w||2.4; if(dash)ctx.setLineDash(dash);
      ctx.beginPath(); let pen=false;
      for (let i=0;i<=360;i++){ const x=box.x0+(box.x1-box.x0)*i/360, y=f(x);
        if(!isFinite(y)||Math.abs(y)>1e4){pen=false;continue;}
        const Y=py(y); if(Y<-300||Y>H+300){pen=false;continue;}
        pen?ctx.lineTo(px(x),Y):ctx.moveTo(px(x),Y); pen=true; }
      ctx.stroke(); ctx.restore();
    }
    return { ctx, W, H, px, py, axes, plot };
  }

  /* ---------- M0 流星配对：函数 ↔ 导数 ---------- */
  function mission0(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);

    // each round: a base function shown on left; pick its derivative among meteors
    const POOL = [
      { lab:'sin(x)',  f:x=>Math.sin(x),    d:x=>Math.cos(x),    dlab:'cos(x)' },
      { lab:'x²',      f:x=>x*x,            d:x=>2*x,            dlab:'2x' },
      { lab:'eˣ',      f:x=>Math.exp(x),    d:x=>Math.exp(x),    dlab:'eˣ' },
      { lab:'ln(x)',   f:x=>Math.log(x),    d:x=>1/x,            dlab:'1/x' },
      { lab:'cos(x)',  f:x=>Math.cos(x),    d:x=>-Math.sin(x),   dlab:'−sin(x)' },
      { lab:'tan(x)',  f:x=>Math.tan(x),    d:x=>1/Math.cos(x)**2, dlab:'sec²(x)' },
      { lab:'x³',      f:x=>x**3,           d:x=>3*x*x,          dlab:'3x²' },
      { lab:'−cos(x)', f:x=>-Math.cos(x),   d:x=>Math.sin(x),    dlab:'sin(x)' }
    ];
    let round = 0, cur = null, opts = [], done = false, meteors = [], correctMet = null;

    function newRound(){
      const pool = G.shuffle(POOL);
      cur = pool[0];
      const distract = pool.slice(1, 4);
      opts = G.shuffle([cur].concat(distract));
      meteors = opts.map((o, i)=>({ o, x: 0.18 + i*0.22, y: -0.15 - i*0.12, vy: 0.05, hit:null }));
      pips.set(round, 'cur');
      G.goalbar(ui, '流星配对 '+(round+1)+'/5', '左侧曲线是 <b style="color:var(--cyan)">f(x) = '+cur.lab+'</b>。击落它的<b style="color:var(--gold)">导数 f′(x)</b> 流星！');
      dock.innerHTML = '<div style="color:var(--dim);font-size:13px;padding:6px 12px">点击正确的流星 · 导数 = 切线斜率曲线</div>';
    }
    function pick(met){
      if (met.hit !== null) return;
      const ok = met.o === cur;
      met.hit = ok;
      if (ok){
        AudioSys.play('laser'); setTimeout(()=>AudioSys.play('boom'),120);
        pips.mark(round, true);
        G.banner(host, 'good', '命中导数', cur.lab+" ′ = "+cur.dlab);
        round++;
        setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(), 1300);
      } else {
        AudioSys.play('fail');
        G.banner(host, 'bad', '不是这颗', met.o.dlab+' 是 '+met.o.lab+' 的导数');
      }
    }
    let bound = false;
    G.loop((dt, t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      if (!cur) return;
      // left: f(x) with moving tangent
      const lw = W*0.42;
      const box = { x0:-3.2, x1:3.2, y0:-3, y1:3 };
      const lpx = x=>(x-box.x0)/(box.x1-box.x0)*lw, lpy = y=>H/2 - (y/(box.y1-box.y0))*H*0.42;
      ctx.save(); ctx.beginPath(); ctx.rect(0,0,lw,H); ctx.clip();
      ctx.strokeStyle='rgba(120,160,255,.1)';
      ctx.beginPath(); ctx.moveTo(0,lpy(0)); ctx.lineTo(lw,lpy(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(lpx(0),0); ctx.lineTo(lpx(0),H); ctx.stroke();
      ctx.strokeStyle='#5eead4'; ctx.lineWidth=2.6; ctx.beginPath();
      let pen=false;
      for (let i=0;i<=200;i++){ const x=box.x0+(box.x1-box.x0)*i/200, y=cur.f(x);
        if(!isFinite(y)||Math.abs(y)>8){pen=false;continue;} pen?ctx.lineTo(lpx(x),lpy(y)):ctx.moveTo(lpx(x),lpy(y)); pen=true; }
      ctx.stroke();
      const xc = -2.6 + ((t*0.5)%1)*5.2;
      const yc = cur.f(xc), sl = cur.d(xc);
      if (isFinite(yc) && Math.abs(yc)<8){
        ctx.strokeStyle='#f472b6'; ctx.lineWidth=2.2;
        const L=1; ctx.beginPath(); ctx.moveTo(lpx(xc-L),lpy(yc-sl*L)); ctx.lineTo(lpx(xc+L),lpy(yc+sl*L)); ctx.stroke();
        ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(lpx(xc),lpy(yc),5,0,TAU); ctx.fill();
      }
      ctx.restore();
      ctx.fillStyle='#5eead4'; ctx.font='600 18px "STIX Two Math",serif';
      ctx.fillText('f(x) = '+cur.lab, 18, 34);
      ctx.fillStyle='rgba(244,114,182,.85)'; ctx.font='13px sans-serif';
      ctx.fillText('粉色切线斜率扫过 → 它画出的就是 f′', 18, H-18);
      ctx.strokeStyle='rgba(255,255,255,.08)'; ctx.beginPath(); ctx.moveTo(lw,0); ctx.lineTo(lw,H); ctx.stroke();
      // right: meteors (each shows derivative graph thumbnail)
      meteors.forEach(m=>{
        if (m.hit) { m.fade = (m.fade||0)+dt*2; }
        m.y += m.vy*dt*0.4;
        if (m.y > 1.05) m.y = -0.15;
        const mx = lw + (W-lw)*m.x*0.88 + (W-lw)*0.08;
        const my = H*m.y*0.86 + H*0.08;
        const R = Math.min(W,H)*0.085;
        ctx.save();
        ctx.globalAlpha = m.hit===true ? Math.max(0,1-m.fade) : m.hit===false?0.3:1;
        // meteor body
        ctx.shadowColor = m.hit===true?'#ffd166':'#a78bfa'; ctx.shadowBlur=16;
        const g = ctx.createRadialGradient(mx-R*0.3,my-R*0.3,2,mx,my,R);
        g.addColorStop(0,'rgba(220,230,255,.95)'); g.addColorStop(1, m.hit===true?'rgba(255,209,102,.7)':'rgba(120,90,200,.65)');
        ctx.fillStyle=g; ctx.beginPath(); ctx.arc(mx,my,R,0,TAU); ctx.fill();
        // mini derivative graph
        ctx.shadowBlur=0; ctx.strokeStyle='rgba(10,15,30,.85)'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.rect(mx-R,my-R,2*R,2*R); ctx.clip();
        ctx.beginPath(); let p2=false;
        for (let i=0;i<=40;i++){ const x=-3+6*i/40, y=m.o.d(x);
          if(!isFinite(y)||Math.abs(y)>5){p2=false;continue;}
          const X=mx+(x/3)*R*0.8, Y=my-(y/5)*R*0.8; p2?ctx.lineTo(X,Y):ctx.moveTo(X,Y); p2=true; }
        ctx.stroke();
        ctx.restore();
        ctx.save(); ctx.globalAlpha = m.hit===true?Math.max(0,1-m.fade):1;
        ctx.fillStyle='#dfe7ff'; ctx.font='600 13px "STIX Two Math",serif'; ctx.textAlign='center';
        ctx.fillText(m.o.dlab, mx, my+R+16); ctx.textAlign='left'; ctx.restore();
        m._screen = { mx, my, R };
      });
      if (!bound){ bound = true;
        canvas.addEventListener('click', e=>{
          const r = canvas.getBoundingClientRect();
          const cx = (e.clientX-r.left)*(canvas.width/r.width)/(Math.min(2,devicePixelRatio||1));
          const cyy = (e.clientY-r.top)*(canvas.height/r.height)/(Math.min(2,devicePixelRatio||1));
          let best=null,bd=1e9;
          meteors.forEach(m=>{ if(!m._screen)return; const d=Math.hypot(cx-m._screen.mx, cyy-m._screen.my); if(d<m._screen.R+8 && d<bd){bd=d;best=m;} });
          if (best) pick(best);
        });
      }
    });
    newRound();
  }

  /* ---------- M1 切线骑士：a/参数匹配 ---------- */
  function mission1(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // tune parameter a so derivative passes through a target point (a·f-pattern)
    const ROUNDS = [
      { base:'sin', mk:a=>({f:x=>Math.sin(a*x), d:x=>a*Math.cos(a*x)}), targetX:0, label:'sin(ax)', dlab:'a·cos(ax)', amin:.5, amax:3 },
      { base:'exp', mk:a=>({f:x=>Math.exp(a*x)/3, d:x=>a*Math.exp(a*x)/3}), targetX:0, label:'⅓e^(ax)', dlab:'(a/3)e^(ax)', amin:.5, amax:3 },
      { base:'cos', mk:a=>({f:x=>Math.cos(a*x), d:x=>-a*Math.sin(a*x)}), targetX:1, label:'cos(ax)', dlab:'−a·sin(ax)', amin:.5, amax:3 },
      { base:'tan', mk:a=>({f:x=>Math.tan(a*x)*0.4, d:x=>a*0.4/Math.cos(a*x)**2}), targetX:0, label:'0.4tan(ax)', dlab:'0.4a·sec²(ax)', amin:.4, amax:2 },
      { base:'pow', mk:a=>({f:x=>a*x*x*0.3, d:x=>a*0.6*x}), targetX:1.5, label:'0.3a·x²', dlab:'0.6a·x', amin:.5, amax:3 }
    ];
    let round=0, cur=null, a=1, targetSlope=0, done=false;
    function newRound(){
      cur = ROUNDS[round];
      const ansA = G.rf(cur.amin+0.3, cur.amax-0.3);
      targetSlope = cur.mk(ansA).d(cur.targetX);
      a = cur.amin;
      pips.set(round, 'cur');
      G.goalbar(ui, '切线骑士 '+(round+1)+'/5', 'f(x) = <b style="color:var(--cyan)">'+cur.label+'</b>。调参数 a，使 x = '+cur.targetX+' 处切线斜率 = <b style="color:var(--gold)">'+fmt(targetSlope)+'</b><br><span style="font-size:12px;color:var(--dim)">f′ = '+cur.dlab+' — 心算 a，让斜率命中</span>');
      dock.innerHTML='';
      dock.appendChild(G.slider({label:'参数 a', min:cur.amin, max:cur.amax, step:.01, value:a, oninput:v=>a=v}).el);
      dock.appendChild(G.btn('🗡 挥剑', 'gold', ()=>{
        const sl = cur.mk(a).d(cur.targetX);
        if (Math.abs(sl-targetSlope) < 0.12){
          pips.mark(round, true); AudioSys.play('laser');
          G.banner(host, 'good', '斩中目标', '斜率 '+fmt(sl));
          round++;
          setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(), 1300);
        } else {
          G.banner(host, 'bad', sl>targetSlope?'斜率太陡':'斜率太缓', '当前 '+fmt(sl)+' / 目标 '+fmt(targetSlope));
        }
      }));
    }
    G.loop(()=>{
      const v = plotView(canvas, {x0:-3.2,x1:3.2,y0:-3,y1:3});
      v.ctx.clearRect(0,0,v.W,v.H); v.axes();
      if (!cur) return;
      const fn = cur.mk(a);
      v.plot(fn.f, '#5eead4', 2.6);
      // target slope line (ghost) at targetX
      const yT = fn.f(cur.targetX);
      // draw a guide line with target slope through the current point
      v.ctx.save(); v.ctx.strokeStyle='rgba(255,209,102,.45)'; v.ctx.lineWidth=2; v.ctx.setLineDash([6,5]);
      const L=1.4;
      v.ctx.beginPath(); v.ctx.moveTo(v.px(cur.targetX-L), v.py(yT-targetSlope*L)); v.ctx.lineTo(v.px(cur.targetX+L), v.py(yT+targetSlope*L)); v.ctx.stroke(); v.ctx.restore();
      // actual tangent
      const sl = fn.d(cur.targetX);
      v.ctx.save(); v.ctx.strokeStyle='#f472b6'; v.ctx.lineWidth=2.6; v.ctx.shadowColor='#f472b6'; v.ctx.shadowBlur=8;
      v.ctx.beginPath(); v.ctx.moveTo(v.px(cur.targetX-L), v.py(yT-sl*L)); v.ctx.lineTo(v.px(cur.targetX+L), v.py(yT+sl*L)); v.ctx.stroke(); v.ctx.restore();
      v.ctx.fillStyle='#fff'; v.ctx.beginPath(); v.ctx.arc(v.px(cur.targetX), v.py(yT), 6, 0, TAU); v.ctx.fill();
      v.ctx.font='22px sans-serif'; v.ctx.fillText('🛡️', v.px(cur.targetX)-12, v.py(yT)-12);
      v.ctx.fillStyle='rgba(255,209,102,.85)'; v.ctx.font='13px sans-serif';
      v.ctx.fillText('金虚线 = 目标斜率，粉实线 = 当前切线 — 让它们重合', 16, v.H-16);
    });
    newRound();
  }

  /* ---------- M2 急流冲浪：积分原函数选择 ---------- */
  function mission2(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 6);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // identify the integral / antiderivative
    const Q = [
      { q:'∫ cos(2x) dx', opts:['½sin(2x)+c','2sin(2x)+c','−½sin(2x)+c','sin(2x)+c'], a:0, hint:'积分 cos → sin，除以内层 a=2' },
      { q:'∫ 1/x dx', opts:['ln|x|+c','−1/x²+c','x⁻¹+c','½x²+c'], a:0, hint:'幂法则在 n=−1 的例外 → 对数' },
      { q:'∫ e^(3x) dx', opts:['⅓e^(3x)+c','3e^(3x)+c','e^(3x)+c','⅓e^(4x)+c'], a:0, hint:'e 积分除以内层 a=3' },
      { q:'∫ sec²(x) dx', opts:['tan(x)+c','sec(x)+c','−cot(x)+c','½sec²(x)+c'], a:0, hint:'sec² 是 tan 的导数，反过来' },
      { q:'∫ 1/√(9−x²) dx', opts:['sin⁻¹(x/3)+c','tan⁻¹(x/3)+c','⅓sin⁻¹(x)+c','ln|9−x²|+c'], a:0, hint:'√(a²−x²) 型 → arcsin，a=3' },
      { q:'∫ 1/(4+x²) dx', opts:['½tan⁻¹(x/2)+c','tan⁻¹(x/2)+c','sin⁻¹(x/2)+c','¼ln(4+x²)+c'], a:0, hint:'a²+x² 型 → arctan，∫a/(a²+x²)=arctan，这里要补 ½' }
    ];
    let round=0, done=false, surf={x:0.5, y:0}, locked=false;
    function newRound(){
      const cur = Q[round];
      locked = false;
      pips.set(round, 'cur');
      G.goalbar(ui, '急流分叉 '+(round+1)+'/6', '冲浪板逼近瀑布！选出 <b style="color:var(--gold)">'+cur.q+'</b> 的正确原函数');
      dock.innerHTML='';
      const order = G.shuffle(cur.opts.map((o,i)=>({o,i})));
      order.forEach((it,k)=>{
        const b = G.el('button','choice-card', it.o);
        b.onclick = ()=>{
          if (locked) return; locked = true;
          const ok = it.i === cur.a;
          [...dock.children].forEach((c,j)=>{ c.disabled=true; if(order[j].i===cur.a) c.classList.add('right'); });
          if (!ok) b.classList.add('wrong');
          if (ok){
            AudioSys.play('success'); pips.mark(round, true);
            G.banner(host, 'good', '冲浪成功', cur.hint);
            round++;
            setTimeout(()=> round>=6 ? (!done&&(done=true,api.done())) : newRound(), 1300);
          } else {
            AudioSys.play('fail');
            G.banner(host, 'bad', '落水！', cur.hint);
            setTimeout(()=>{ locked=false; newRound(); }, 2000);
          }
        };
        dock.appendChild(b);
      });
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      // flowing river
      for (let i=0;i<6;i++){
        ctx.strokeStyle='rgba(96,165,250,'+(0.1+i*0.03)+')'; ctx.lineWidth=2;
        ctx.beginPath();
        for (let x=0;x<=W;x+=8){
          const y = H*0.5 + Math.sin(x*0.02 + t*2 + i)*14 + i*8 - 24;
          x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
      // surfer
      const sx = W*0.5 + Math.sin(t*2)*10;
      const sy = H*0.5 + Math.sin(W*0.5*0.02 + t*2)*14 - 24;
      ctx.font='40px sans-serif'; ctx.textAlign='center';
      ctx.fillText('🏄', sx, sy);
      ctx.textAlign='left';
      ctx.fillStyle='rgba(143,160,200,.8)'; ctx.font='13px sans-serif';
      ctx.fillText('积分 = 求导的逆运算：选项哪个求导后等于被积函数？', 16, H-16);
    });
    newRound();
  }

  G.registerWorld({
    id:'flux', order:4,
    nameCN:'微分急流', nameEN:'FLUXION RAPIDS', emoji:'🌊', colHex:'#38bdf8',
    tagline:'湍急的星河瀑布。在这里，每条曲线都有影子——它的导数；每个流速都能逆推源头——它的积分。',
    note:'导数 = 切线斜率曲线；积分 = 它的逆运算（多一个 +c）。链式法则让内层斜率 a 跳出来：求导 ×a、积分 ÷a。识别积分模板：$\\sqrt{a^{2}-x^{2}}$ → arcsin；$a^{2}+x^{2}$ → arctan；一次式倒数 → ln。「co-」家族（cos/cot/cosec）求导带负号。',
    story:[
      '抓稳了！这里是微分急流 —— 整片星河都在流动，每滴水都遵守微积分。',
      '导数是曲线的「影子」：它记录每一点的切线斜率。波峰斜率为零，过零点最陡。',
      '积分是逆流而上：从流速反推水量，只是别忘了那个永远的 +c。',
      '链式法则是这里的潜流：内层的斜率 a 会被甩出来 —— 求导乘 a，积分除 a。',
      '看到 $\\sqrt{a^{2}-x^{2}}$ 想 arcsin，看到 $a^{2}+x^{2}$ 想 arctan。准备好了？跳进急流！'
    ],
    boss:{
      name:'湍流之龙 · 莱布尼兹', emoji:'🐉',
      taunts:['「积分忘了 +c？回去重修。」','「除以内层那个 a 了吗，孩子？」','「co- 家族的负号，你又丢了。」'],
      intro:['巨龙从瀑布跃出：「微分与积分都是我的鳞片。能逆我者，方得星核。」']
    },
    missions:[
      { title:'流星配对', icon:'☄️', desc:'看曲线，击落它的导数流星', run: mission0,
        brief:['左边是函数 f，它的切线斜率正被一条粉线扫描。','右边四颗流星各画着一条导数曲线 —— 击落属于 f 的那颗。','sin→cos→−sin→−cos 的循环要记牢。'] },
      { title:'切线骑士', icon:'🗡', desc:'调参数 a，让切线斜率命中目标', run: mission1,
        brief:['每条曲线带一个参数 a，它直接缩放导数。','金虚线是目标斜率，粉实线是你的切线 —— 调 a 让它们重合。','f′ 公式就写在目标栏里，可以心算。'] },
      { title:'急流冲浪', icon:'🏄', desc:'选出每个积分的正确原函数', run: mission2,
        brief:['冲浪板冲向瀑布分叉，每个口子是一个候选原函数。','心法：哪个选项求导后等于被积函数？','认模板：√(a²−x²)→arcsin，a²+x²→arctan，1/(ax+b)→ln。'] }
    ]
  });
})();
