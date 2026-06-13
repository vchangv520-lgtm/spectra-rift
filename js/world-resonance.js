/* ============ 谐波圣殿 RESONANCE — Circular Functions ============ */
(function(){
  const fmt = (v,d)=>G.num(v, d===undefined?2:d);
  const TAU = Math.PI*2;

  function waveView(canvas, ybox){
    const { ctx, W, H } = G.fitCanvas(canvas);
    const x0=-6.6, x1=6.6;
    const px=x=>(x-x0)/(x1-x0)*W, py=y=>H/2 - y/ybox*(H*0.42);
    function axes(){
      ctx.strokeStyle='rgba(120,160,255,.1)';
      for(let x=-6;x<=6;x+=1.5708){ ctx.beginPath(); ctx.moveTo(px(x),0); ctx.lineTo(px(x),H); ctx.stroke(); }
      ctx.strokeStyle='rgba(190,210,255,.35)'; ctx.lineWidth=1.3;
      ctx.beginPath(); ctx.moveTo(0,py(0)); ctx.lineTo(W,py(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(0),0); ctx.lineTo(px(0),H); ctx.stroke();
    }
    function plot(f,col,w,dash){ ctx.save(); ctx.strokeStyle=col; ctx.lineWidth=w||2.4; if(dash)ctx.setLineDash(dash);
      ctx.beginPath(); let pen=false;
      for(let i=0;i<=400;i++){const x=x0+(x1-x0)*i/400,y=f(x); if(!isFinite(y)||Math.abs(y)>ybox*2.5){pen=false;continue;}
        const Y=py(y); pen?ctx.lineTo(px(x),Y):ctx.moveTo(px(x),Y); pen=true;}
      ctx.stroke(); ctx.restore(); }
    return { ctx, W, H, px, py, axes, plot };
  }

  /* ---------- M0 共振调谐：合并 LHS=RHS 波形 ---------- */
  function mission0(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // tune parameter so a "mystery wave" matches LHS identity
    const ROUNDS = [
      { lhs:x=>Math.sin(2*x), rhs:(x,k)=>k*Math.sin(x)*Math.cos(x), kAns:2, kmin:0.5,kmax:3.5, label:'sin(2x) = k·sin(x)cos(x)', find:'k', ybox:1.3 },
      { lhs:x=>Math.cos(2*x), rhs:(x,k)=>1-k*Math.sin(x)**2, kAns:2, kmin:0.5,kmax:3.5, label:'cos(2x) = 1 − k·sin²(x)', find:'k', ybox:1.3 },
      { lhs:x=>Math.sin(x)**2, rhs:(x,k)=>0.5*(1-Math.cos(k*x)), kAns:2, kmin:0.5,kmax:3.5, label:'sin²(x) = ½(1 − cos(kx))', find:'k', ybox:1.2 },
      { lhs:x=>Math.cos(x)**2, rhs:(x,k)=>0.5*(1+Math.cos(k*x)), kAns:2, kmin:0.5,kmax:3.5, label:'cos²(x) = ½(1 + cos(kx))', find:'k', ybox:1.2 },
      { lhs:x=>Math.sin(x+0.7), rhs:(x,k)=>Math.sin(x)*Math.cos(0.7)+Math.cos(x)*Math.sin(k), kAns:0.7, kmin:0,kmax:1.5, label:'sin(x+0.7) = sin x cos0.7 + cos x sin(k)', find:'k', ybox:1.3 }
    ];
    let round=0, k=1, done=false, harmonize=0;
    function newRound(){
      const R=ROUNDS[round]; k=R.kmin; harmonize=0;
      pips.set(round,'cur');
      G.goalbar(ui, '共振调谐 '+(round+1)+'/5', '调节参数让金色波（右式）与白色波（左式）<b style="color:var(--grn)">完全重合</b><br><span style="font-size:12.5px;color:var(--dim)">'+R.label+'</span>');
      dock.innerHTML='';
      dock.appendChild(G.slider({label:'参数 '+R.find, min:R.kmin, max:R.kmax, step:0.05, value:k, oninput:v=>k=v}).el);
      dock.appendChild(G.btn('🎵 锁定共振', 'gold', ()=>{
        if (Math.abs(k-R.kAns)<0.08){
          pips.mark(round,true); AudioSys.play('win'); harmonize=1;
          G.banner(host,'good','共振达成', R.find+' = '+fmt(R.kAns));
          round++; setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(),1500);
        } else G.banner(host,'bad','失谐', '两波未重合 — 继续调');
      }));
    }
    G.loop((dt,t)=>{
      const R=ROUNDS[round]; if(!R)return;
      const v=waveView(canvas, R.ybox);
      v.ctx.clearRect(0,0,v.W,v.H); v.axes();
      const match = ()=>{ let e=0; for(let i=0;i<=30;i++){const x=-5+10*i/30; e+=Math.abs(R.lhs(x)-R.rhs(x,k));} return e/31; };
      const err=match();
      // glow when close
      if(err<0.05){ v.ctx.save(); v.ctx.shadowColor='#4ade80'; v.ctx.shadowBlur=18;
        v.plot(R.lhs,'rgba(74,222,128,.5)',6); v.ctx.restore(); }
      v.plot(R.lhs,'rgba(240,244,255,.92)',3.2);
      v.plot(x=>R.rhs(x,k),'#ffd166',2.2,[7,5]);
      v.ctx.fillStyle = err<0.05?'#4ade80':'rgba(143,160,200,.85)'; v.ctx.font='13px sans-serif';
      v.ctx.fillText(err<0.05?'✓ 完美重合 — 这就是恒等式：每个 x 都相等':'失谐度 '+fmt(err)+'（白=左式，金=右式）', 16, v.H-16);
      v.ctx.fillStyle='rgba(143,160,200,.7)'; v.ctx.fillText('当前 '+R.find+' = '+fmt(k), 16, 26);
    });
    newRound();
  }

  /* ---------- M1 恒等回廊：选正确变形 ---------- */
  function mission1(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 6);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    const Q=[
      { q:'sin(x+y) 展开为：', opts:['sin x cos y + cos x sin y','sin x cos y − cos x sin y','cos x cos y + sin x sin y','sin x sin y + cos x cos y'], a:0, why:'函数名交错，符号与左边一致' },
      { q:'cos(x+y) 展开为：', opts:['cos x cos y − sin x sin y','cos x cos y + sin x sin y','sin x cos y + cos x sin y','cos x sin y − sin x cos y'], a:0, why:'同名相乘，但符号相反（cos 别扭鬼）' },
      { q:'cos(2x) 的三种形式，哪个不对？', opts:['2sin²x − 1','cos²x − sin²x','2cos²x − 1','1 − 2sin²x'], a:0, why:'正确是 1−2sin²x，注意正负' },
      { q:'1 + tan²x 等于：', opts:['sec²x','cosec²x','cot²x','tan²x − 1'], a:0, why:'圆环誓约 ÷ cos²x' },
      { q:'tan(x+y) 等于：', opts:['(tan x + tan y)/(1 − tan x tan y)','(tan x − tan y)/(1 + tan x tan y)','tan x + tan y','(tan x tan y)/(1 − tan x − tan y)'], a:0, why:'分子像 sin（同号），分母像 cos（反号）' },
      { q:'sin²(ax) 降幂为：', opts:['½(1 − cos 2ax)','½(1 + cos 2ax)','½(1 − cos ax)','1 − cos²(ax)'], a:0, why:'角翻倍变 2ax，sin² 取负号' }
    ];
    let round=0, done=false, locked=false;
    function newRound(){
      const cur=Q[round]; locked=false;
      pips.set(round,'cur');
      G.goalbar(ui, '恒等回廊 '+(round+1)+'/6', cur.q);
      dock.innerHTML='';
      const order=G.shuffle(cur.opts.map((o,i)=>({o,i})));
      order.forEach(it=>{
        const b=G.el('button','choice-card',it.o); b.style.fontSize='13.5px';
        b.onclick=()=>{
          if(locked)return; locked=true;
          const ok=it.i===cur.a;
          [...dock.children].forEach((c,j)=>{c.disabled=true; if(order[j].i===cur.a)c.classList.add('right');});
          if(!ok)b.classList.add('wrong');
          if(ok){AudioSys.play('success'); pips.mark(round,true); G.banner(host,'good','恒等成立',cur.why);
            round++; setTimeout(()=> round>=6 ? (!done&&(done=true,api.done())) : newRound(),1500);
          } else {AudioSys.play('fail'); G.banner(host,'bad','变形有误',cur.why); setTimeout(()=>{locked=false;newRound();},2400);}
        };
        dock.appendChild(b);
      });
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      // resonant standing waves in a temple corridor
      for(let row=0;row<5;row++){
        ctx.strokeStyle='rgba(167,139,250,'+(0.1+row*0.04)+')'; ctx.lineWidth=2;
        ctx.beginPath();
        for(let x=0;x<=W;x+=6){
          const y=H*0.5 + Math.sin(x*0.018 + t*1.5)*Math.sin(x*0.004)*(30+row*8) + (row-2)*22;
          x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);
        }
        ctx.stroke();
      }
      // pillars
      for(let i=0;i<=6;i++){ const x=W*i/6; ctx.fillStyle='rgba(120,160,255,.08)'; ctx.fillRect(x-6,0,12,H); }
      ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='14px sans-serif'; ctx.textAlign='center';
      ctx.fillText('sin: 同号交错 ｜ cos: 反号同名 ｜ 三圆环誓约同根同源', W/2, H-20);
      ctx.textAlign='left';
    });
    newRound();
  }

  /* ---------- M2 倍频锻造：double angle 求值 ---------- */
  function mission2(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    function gen(){
      // give sin or cos of x (acute), ask sin2x / cos2x
      const pythagPairs=[[3,4,5],[5,12,13],[8,15,17],[7,24,25]];
      const tri=G.pick(pythagPairs);
      const sinx=tri[0]/tri[2], cosx=tri[1]/tri[2];
      const which=G.pick(['sin2','cos2']);
      if(which==='sin2'){
        const ans=2*sinx*cosx;
        return { q:'锐角 x 满足 sin x = '+tri[0]+'/'+tri[2]+'，cos x = '+tri[1]+'/'+tri[2]+'。求 sin(2x)：', ans, hint:'sin2x = 2 sin x cos x' };
      } else {
        const ans=1-2*sinx*sinx;
        return { q:'锐角 x 满足 sin x = '+tri[0]+'/'+tri[2]+'。求 cos(2x)：', ans, hint:'cos2x = 1 − 2sin²x' };
      }
    }
    let round=0, cur=null, done=false, pulse=0;
    function newRound(){
      cur=gen();
      pips.set(round,'cur');
      G.goalbar(ui, '倍频锻造 '+(round+1)+'/5', cur.q+'<br><span style="font-size:12px;color:var(--dim)">'+cur.hint+'（小数，保留 3 位，可用分数心算）</span>');
      dock.innerHTML='';
      const inp=G.numInput('答案', '小数');
      dock.appendChild(inp.el);
      const fire=()=>{
        const v=inp.get();
        if(v===null){G.toast('请输入数字','red');return;}
        if(Math.abs(v-cur.ans)<0.02){
          pips.mark(round,true); AudioSys.play('win'); pulse=1;
          G.banner(host,'good','倍频成功','精确值 '+fmt(cur.ans,3));
          round++; setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(),1500);
        } else G.banner(host,'bad','频率偏移', cur.hint+' = '+fmt(cur.ans,3));
      };
      dock.appendChild(G.btn('⚒ 锻造', 'gold', fire));
      inp.input.addEventListener('keydown',e=>{if(e.key==='Enter')fire();});
      setTimeout(()=>inp.input.focus(),80);
    }
    G.loop((dt,t)=>{
      pulse=Math.max(0,pulse-dt);
      const v=waveView(canvas, 1.3);
      v.ctx.clearRect(0,0,v.W,v.H); v.axes();
      // base wave vs doubled-frequency wave
      v.plot(x=>Math.sin(x),'rgba(94,234,212,.5)',2,[5,4]);
      v.ctx.save(); if(pulse>0){v.ctx.shadowColor='#ffd166'; v.ctx.shadowBlur=18*pulse;}
      v.plot(x=>Math.sin(2*x),'#ffd166',2.8);
      v.ctx.restore();
      v.ctx.fillStyle='rgba(94,234,212,.7)'; v.ctx.font='13px sans-serif';
      v.ctx.fillText('原波 sin x', 16, 26);
      v.ctx.fillStyle='rgba(255,209,102,.9)';
      v.ctx.fillText('倍频波 sin 2x（频率翻倍）', 16, 44);
      v.ctx.fillStyle='rgba(143,160,200,.85)';
      v.ctx.fillText('倍角公式：从单角的 sin/cos 锻造出双角的值', 16, v.H-16);
    });
    newRound();
  }

  G.registerWorld({
    id:'resonance', order:8,
    nameCN:'谐波圣殿', nameEN:'RESONANCE', emoji:'🎵', colHex:'#fb7185',
    tagline:'回响不息的声波神殿。这里的真理不是方程而是恒等式——在每一个角度都成立的永恒共鸣。',
    note:'三圆环誓约同根：$\\cos^2+\\sin^2=1$，除以 $\\cos^2$ 得 $1+\\tan^2=\\sec^2$，除以 $\\sin^2$ 得 $\\cot^2+1=\\cosec^2$。和角公式：sin「同号交错」，cos「反号同名」，tan 分子像 sin、分母像 cos。倍角是和角取 $y=x$；降幂是倍角余弦的倒装，专为 $\\int\\sin^2,\\int\\cos^2$ 服务。',
    story:[
      '欢迎来到谐波圣殿 —— 整座神殿都在以三角函数共鸣。',
      '这里的真理不是方程（只在某些 x 成立），而是恒等式：在每一个角度都成立的永恒等式。',
      '一切始于圆环誓约 $\\cos^{2}+\\sin^{2}=1$ —— 它就是单位圆上的勾股定理。',
      '和角公式记忆口诀：sin「同号交错」，cos「反号同名」，tan 分子像 sin、分母像 cos。',
      '倍角是和角令 $y=x$ 的回声；降幂则是为积分 $\\sin^{2}, \\cos^{2}$ 量身打造的钥匙。让神殿共鸣吧！'
    ],
    boss:{
      name:'回响之灵 · 欧拉', emoji:'🔔',
      taunts:['「cos 的和角符号，又记成加号了。」','「tan 加法分母那个负号，丢了吧？」','「降幂时角度要翻倍，是 2ax 不是 ax。」'],
      intro:['钟声回荡，一团声波凝成人形：「我是所有恒等式的回响。与我共鸣无误者，得享星核。」']
    },
    missions:[
      { title:'共振调谐', icon:'🎚', desc:'调参数让右式波形与左式完全重合', run: mission0,
        brief:['白色波是恒等式左边，金色波是右边（带可调参数）。','恒等式意味着两条波在每个 x 都相等 —— 调到完全重合。','重合瞬间会发出绿色共鸣光。'] },
      { title:'恒等回廊', icon:'🏛', desc:'在和角/倍角/平方恒等式中选出正确变形', run: mission1,
        brief:['每道门是一个三角恒等式的候选变形。','sin 同号交错，cos 反号同名，tan 分子像 sin 分母像 cos。','三条圆环誓约同源 —— 记住一条推全家。'] },
      { title:'倍频锻造', icon:'⚒', desc:'用倍角公式从单角值锻造双角值', run: mission2,
        brief:['给你锐角的 sin/cos（来自勾股数三角形），求 sin2x 或 cos2x。','sin2x = 2 sin x cos x；cos2x 取 1−2sin²x 最省事。','可以心算分数，再填小数。'] }
    ]
  });
})();
