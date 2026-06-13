/* ============ 积分工坊 ATELIER MÉCANIQUE — Calculus techniques ============ */
(function(){
  const fmt = (v,d)=>G.num(v, d===undefined?2:d);
  const TAU = Math.PI*2;

  /* ---------- M0 法则装配台：拖规则零件 ---------- */
  function mission0(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 6);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // identify which rule applies + the derivative
    const Q = [
      { expr:'x · sin(x)', rule:'乘积法则', opts:['sin(x) + x·cos(x)','x·cos(x)','cos(x)','sin(x) − x·cos(x)'], a:0, why:'u·v 型 → u′v+uv′ = sin x + x cos x' },
      { expr:'x / eˣ', rule:'商法则', opts:['(1 − x)e⁻ˣ','(1 + x)e⁻ˣ','e⁻ˣ','x·e⁻ˣ'], a:0, why:'u/v 型 → (下导上−上导下)/下² = (1−x)e⁻ˣ' },
      { expr:'sin(x²)', rule:'链式法则', opts:['2x·cos(x²)','cos(x²)','2x·sin(x²)','cos(2x)'], a:0, why:'外层 sin→cos(x²)，乘内层导数 2x' },
      { expr:'(3x + 1)⁵', rule:'链式法则', opts:['15(3x+1)⁴','5(3x+1)⁴','3(3x+1)⁴','(3x+1)⁴'], a:0, why:'外层幂→5(…)⁴，乘内层导数 3 = 15(3x+1)⁴' },
      { expr:'x²·eˣ', rule:'乘积法则', opts:['(2x + x²)eˣ','2x·eˣ','x²·eˣ','(x² − 2x)eˣ'], a:0, why:'u′v+uv′ = 2x·eˣ + x²·eˣ' },
      { expr:'cos(x) / x', rule:'商法则', opts:['(−x·sin x − cos x)/x²','(x·sin x − cos x)/x²','−sin(x)/x²','(cos x − x sin x)/x²'], a:0, why:'(下导上−上导下)/下²，注意分子顺序' }
    ];
    let round=0, done=false, locked=false;
    function newRound(){
      const cur = Q[round]; locked=false;
      pips.set(round, 'cur');
      G.goalbar(ui, '装配台 '+(round+1)+'/6 · '+cur.rule, '求 d/dx [ <b style="color:var(--cyan)">'+cur.expr+'</b> ] — 装上正确的导数零件');
      dock.innerHTML='';
      const order = G.shuffle(cur.opts.map((o,i)=>({o,i})));
      order.forEach((it)=>{
        const b = G.el('button','choice-card', it.o);
        b.style.fontSize='14px';
        b.onclick = ()=>{
          if (locked) return; locked=true;
          const ok = it.i===cur.a;
          [...dock.children].forEach((c,j)=>{ c.disabled=true; if(order[j].i===cur.a)c.classList.add('right'); });
          if(!ok)b.classList.add('wrong');
          if (ok){ AudioSys.play('success'); pips.mark(round,true); G.banner(host,'good','装配完成', cur.why);
            round++; setTimeout(()=> round>=6 ? (!done&&(done=true,api.done())) : newRound(), 1400);
          } else { AudioSys.play('fail'); G.banner(host,'bad','零件不匹配', cur.why); setTimeout(()=>{locked=false; newRound();}, 2200); }
        };
        dock.appendChild(b);
      });
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      // gears
      const cx=W/2, cy=H/2-10;
      [[cx-80,cy,42,1],[cx+12,cy-30,30,-1.4],[cx+70,cy+34,36,1.1]].forEach((g,i)=>{
        ctx.save(); ctx.translate(g[0],g[1]); ctx.rotate(t*g[3]*0.5);
        ctx.strokeStyle=['rgba(94,234,212,.7)','rgba(167,139,250,.7)','rgba(255,209,102,.7)'][i]; ctx.lineWidth=3;
        const teeth=10, R=g[2];
        ctx.beginPath();
        for (let k=0;k<teeth;k++){ const a=k/teeth*TAU; const r1=R, r2=R+8;
          ctx.lineTo(Math.cos(a)*r1,Math.sin(a)*r1); ctx.lineTo(Math.cos(a+0.15)*r2,Math.sin(a+0.15)*r2); ctx.lineTo(Math.cos(a+0.3)*r1,Math.sin(a+0.3)*r1); }
        ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.arc(0,0,R*0.4,0,TAU); ctx.stroke();
        ctx.restore();
      });
      ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='14px sans-serif'; ctx.textAlign='center';
      ctx.fillText('乘积：长不动宽在变 + 宽不动长在变 ｜ 链式：剥洋葱，外层 ×内层导数', cx, H-22);
      ctx.textAlign='left';
    });
    newRound();
  }

  /* ---------- M1 欧拉盲降：着陆器沿斜率场 ---------- */
  function mission1(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // pick step size h so Euler endpoint lands within pad of true solution
    const ROUNDS = [
      { f:(x,y)=>x+y, x0:0, y0:1, xe:2, exact:x=>2*Math.exp(x)-x-1, padW:1.2 },
      { f:(x,y)=>x-y, x0:0, y0:2, xe:3, exact:x=>3*Math.exp(-x)+x-1, padW:0.9 },
      { f:(x,y)=>0.5*y, x0:0, y0:1, xe:3, exact:x=>Math.exp(0.5*x), padW:0.8 },
      { f:(x,y)=>x*0.5-0.3*y, x0:0, y0:3, xe:4, exact:x=>{ // solve linear: y'=0.5x-0.3y → y= (0.5/0.3)x -0.5/0.09 + Ce^{-0.3x}
            const a=0.3,b=0.5; const yp=x=>(b/a)*x - b/(a*a); const C=3-yp(0); return yp(x)+C*Math.exp(-a*x); }, padW:0.7 }
    ];
    let round=0, h=0.5, done=false, anim=null;
    function eulerPts(R, hh){
      let x=R.x0, y=R.y0; const pts=[[x,y]]; let guard=0;
      while (x < R.xe-1e-9 && guard++<10000){ y = y + hh*R.f(x,y); x = Math.min(R.xe, x+hh); pts.push([x,y]); }
      return pts;
    }
    function newRound(){
      const R = ROUNDS[round]; h=0.5; anim=null;
      pips.set(round, 'cur');
      G.goalbar(ui, '盲降 '+(round+1)+'/4', 'dy/dx = 斜率场（雾中不可见真解）。选步长 h，让欧拉折线终点落在 <b style="color:var(--grn)">着陆台</b><br><span style="font-size:12px;color:var(--dim)">h 越小越精确但步数越多 — 切线漂移会让大步偏离</span>');
      dock.innerHTML='';
      dock.appendChild(G.slider({label:'步长 h', min:0.05, max:0.5, step:0.05, value:h, fmt:v=>v.toFixed(2), oninput:v=>{h=v; anim=null;}}).el);
      dock.appendChild(G.btn('🚀 投放着陆器', 'gold', ()=>{ if(anim)return; anim={t:0, pts:eulerPts(R,h), R}; AudioSys.play('warp'); }));
    }
    G.loop((dt,t)=>{
      const R = ROUNDS[round];
      const ys=[]; for(let x=R.x0;x<=R.xe;x+=0.1) ys.push(R.exact(x));
      const ymin=Math.min(...ys, R.y0)-0.5, ymax=Math.max(...ys, R.y0)+0.5;
      const box={x0:R.x0-0.15, x1:R.xe+0.3, y0:ymin, y1:ymax};
      const { ctx, W, H } = G.fitCanvas(canvas);
      const px=x=>(x-box.x0)/(box.x1-box.x0)*W, py=y=>H-(y-box.y0)/(box.y1-box.y0)*H;
      ctx.clearRect(0,0,W,H);
      // fog
      ctx.fillStyle='rgba(120,140,190,.04)'; ctx.fillRect(0,0,W,H);
      // slope field
      ctx.strokeStyle='rgba(140,170,255,.3)'; ctx.lineWidth=1.3;
      for (let x=R.x0;x<=R.xe;x+=(R.xe-R.x0)/11){
        for (let y=ymin;y<=ymax;y+=(ymax-ymin)/9){
          const sl=R.f(x,y); const ang=Math.atan2(-sl*(py(0)-py(1)),(px(1)-px(0)));
          ctx.beginPath(); ctx.moveTo(px(x)-7*Math.cos(ang),py(y)-7*Math.sin(ang)); ctx.lineTo(px(x)+7*Math.cos(ang),py(y)+7*Math.sin(ang)); ctx.stroke();
        }
      }
      // landing pad
      const yT=R.exact(R.xe);
      ctx.fillStyle='rgba(74,222,128,.25)'; ctx.fillRect(px(R.xe)-26, py(yT+R.padW/2), 52, py(yT-R.padW/2)-py(yT+R.padW/2));
      ctx.strokeStyle='#4ade80'; ctx.lineWidth=2; ctx.strokeRect(px(R.xe)-26, py(yT+R.padW/2), 52, py(yT-R.padW/2)-py(yT+R.padW/2));
      ctx.fillStyle='#4ade80'; ctx.font='11px sans-serif'; ctx.fillText('着陆台', px(R.xe)-22, py(yT+R.padW/2)+14);
      // euler preview / animation
      const pts = anim ? anim.pts : eulerPts(R, h);
      ctx.strokeStyle = anim?'#5eead4':'rgba(94,234,212,.5)'; ctx.lineWidth=2.6;
      if(anim){ ctx.shadowColor='#5eead4'; ctx.shadowBlur=8; }
      ctx.beginPath();
      let shown = anim ? Math.min(pts.length, Math.floor(anim.t)+1) : pts.length;
      for (let i=0;i<shown;i++){ const p=pts[i]; i?ctx.lineTo(px(p[0]),py(p[1])):ctx.moveTo(px(p[0]),py(p[1])); }
      ctx.stroke(); ctx.shadowBlur=0;
      for (let i=0;i<shown;i++){ ctx.fillStyle='#5eead4'; ctx.beginPath(); ctx.arc(px(pts[i][0]),py(pts[i][1]),3,0,TAU); ctx.fill(); }
      // lander icon at current
      const li = pts[Math.min(shown-1, pts.length-1)];
      ctx.font='22px sans-serif'; ctx.fillText('🛸', px(li[0])-11, py(li[1])-6);
      if (anim){
        anim.t += dt*6;
        if (anim.t >= pts.length+2 && !anim.judged){
          anim.judged = true;
          const end = pts[pts.length-1][1];
          const ok = Math.abs(end - yT) <= R.padW/2;
          if (ok){ pips.mark(round,true); AudioSys.play('win'); G.banner(host,'good','精准着陆','误差 '+fmt(Math.abs(end-yT))+'，步数 '+(pts.length-1));
            round++; setTimeout(()=> round>=4 ? (!done&&(done=true,api.done())) : newRound(), 1600);
          } else { AudioSys.play('fail'); G.banner(host,'bad','坠毁！','切线漂移让你偏了 '+fmt(Math.abs(end-yT))+' — 调小 h 再试'); anim=null; }
        }
      }
      ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='13px sans-serif';
      ctx.fillText('yₙ₊₁ = yₙ + h·f(xₙ,yₙ) ｜ 当前 h = '+fmt(h,2)+'，需 '+(Math.ceil((R.xe-R.x0)/h))+' 步', 16, H-16);
    });
    newRound();
  }

  /* ---------- M2 丈量长卷：弧长 & 旋转面 ---------- */
  function mission2(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // identify correct integrand (arc length / surface area)
    const Q = [
      { title:'参数曲线弧长', img:'arc',
        q:'参数曲线的弧长 L = ∫ ( ? ) dt，根号内是：',
        opts:['(dx/dt)² + (dy/dt)²','1 + (dy/dx)²','dx/dt + dy/dt','(dy/dt)² − (dx/dt)²'], a:0,
        why:'速率 = √(ẋ²+ẏ²)，弧长 = ∫速率 dt' },
      { title:'Cartesian 弧长', img:'arc',
        q:'y = f(x) 的弧长，被积函数是：',
        opts:['√(1 + (dy/dx)²)','√((dy/dx)² − 1)','1 + (dy/dx)²','2π y√(1+(y′)²)'], a:0,
        why:'ds = √(1+(y′)²)dx，最后一个是表面积不是弧长' },
      { title:'绕 x 轴旋转面', img:'surfx',
        q:'y=f(x) 绕 x 轴旋转，表面积 S = ∫ ( ? ) dx：',
        opts:['2π y√(1+(y′)²)','2π x√(1+(y′)²)','π y²','2π y·y′'], a:0,
        why:'2π×半径×ds，绕 x 轴半径 = y' },
      { title:'绕 y 轴旋转面', img:'surfy',
        q:'绕 y 轴旋转，表面积的半径应该是：',
        opts:['x','y','x²','y²'], a:0,
        why:'绕哪条轴，半径就是到那条轴的距离 → 绕 y 轴用 x' },
      { title:'参数旋转面', img:'surfx',
        q:'参数曲线绕 x 轴旋转，S = ∫ 2π y · ( ? ) dt：',
        opts:['√((dx/dt)²+(dy/dt)²)','√(1+(dy/dx)²)','dy/dt','(dx/dt)²+(dy/dt)²'], a:0,
        why:'弧微元换成参数速度 √(ẋ²+ẏ²)dt，万能式 ∫2π(半径)ds' }
    ];
    let round=0, done=false, locked=false;
    function newRound(){
      const cur = Q[round]; locked=false;
      pips.set(round,'cur');
      G.goalbar(ui, '丈量长卷 '+(round+1)+'/5 · '+cur.title, cur.q);
      dock.innerHTML='';
      const order = G.shuffle(cur.opts.map((o,i)=>({o,i})));
      order.forEach(it=>{
        const b=G.el('button','choice-card', it.o); b.style.fontSize='13.5px';
        b.onclick=()=>{
          if(locked)return; locked=true;
          const ok=it.i===cur.a;
          [...dock.children].forEach((c,j)=>{c.disabled=true; if(order[j].i===cur.a)c.classList.add('right');});
          if(!ok)b.classList.add('wrong');
          if(ok){AudioSys.play('success'); pips.mark(round,true); G.banner(host,'good','丈量精准',cur.why);
            round++; setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(), 1500);
          } else {AudioSys.play('fail'); G.banner(host,'bad','尺寸不符',cur.why); setTimeout(()=>{locked=false; newRound();},2300);}
        };
        dock.appendChild(b);
      });
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const cur = Q[round]; if(!cur)return;
      const cx=W/2, cy=H/2-10;
      const f=x=>0.6+0.34*Math.sin(x*1.8);
      const box={x0:-0.5,x1:4.5}, S=W/6;
      const px=x=>W*0.15 + x*S, base=cy;
      if (cur.img==='arc'){
        // wavy curve with a moving tape measure
        ctx.strokeStyle='rgba(160,190,255,.4)'; ctx.lineWidth=2;
        ctx.beginPath();
        for(let x=0;x<=4;x+=0.02){ const X=px(x), Y=base - f(x)*S*1.1; x===0?ctx.moveTo(X,Y):ctx.lineTo(X,Y); }
        ctx.stroke();
        const tp=(t*0.6)%4;
        ctx.strokeStyle='#ffd166'; ctx.lineWidth=3; ctx.shadowColor='#ffd166'; ctx.shadowBlur=8;
        ctx.beginPath();
        for(let x=0;x<=tp;x+=0.02){ const X=px(x), Y=base - f(x)*S*1.1; x===0?ctx.moveTo(X,Y):ctx.lineTo(X,Y); }
        ctx.stroke(); ctx.shadowBlur=0;
        ctx.font='18px sans-serif'; ctx.fillText('📏', px(tp)-9, base - f(tp)*S*1.1 - 14);
      } else {
        // revolution surface bands around horizontal axis
        ctx.strokeStyle='rgba(190,210,255,.5)';
        ctx.beginPath(); ctx.moveTo(px(0),base); ctx.lineTo(px(4),base); ctx.stroke();
        for(let x=0.2;x<3.9;x+=0.12){
          const r=f(x)*S*0.9; const X=px(x);
          ctx.strokeStyle='rgba(94,234,212,'+(0.2+0.12*Math.sin(x*3+t*2))+')'; ctx.lineWidth=1.4;
          ctx.beginPath(); ctx.ellipse(X, base, S*0.06, r, 0, 0, TAU); ctx.stroke();
        }
        ctx.strokeStyle='#f0f4ff'; ctx.lineWidth=2.4;
        ctx.beginPath(); for(let x=0.2;x<3.9;x+=0.02){const X=px(x),Y=base-f(x)*S*0.9; x<=0.2?ctx.moveTo(X,Y):ctx.lineTo(X,Y);} ctx.stroke();
        const lab = cur.img==='surfx'?'绕 x 轴 → 半径 = y':'绕 y 轴 → 半径 = x';
        ctx.fillStyle='rgba(255,209,102,.9)'; ctx.font='14px sans-serif'; ctx.fillText(lab, px(0), base+f(0)*S*0.9+40);
      }
      ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='13px sans-serif';
      ctx.fillText('万能式：弧长 = ∫√(切片²)；旋转面 = ∫ 2π·(半径)·ds', 16, H-16);
    });
    newRound();
  }

  G.registerWorld({
    id:'atelier', order:5,
    nameCN:'积分工坊', nameEN:'ATELIER MÉCANIQUE', emoji:'⚙️', colHex:'#fbbf24',
    tagline:'蒸汽朋克的微积分工坊。齿轮咬合处是求导法则，传送带尽头是积分技艺。',
    note:'求导法则是组装：乘积 $u′v+uv′$、商 $(u′v-uv′)/v²$、链式「外层×内层导数」。积分技艺：分部 $\\int u\\,dv = uv - \\int v\\,du$（选 $u$ 用 LATE）；欧拉法用切线一小步一小步逼近；弧长 $\\int\\sqrt{切片²}$；旋转面 $\\int 2\\pi(半径)ds$ —— 四条旋转面公式其实是同一条。',
    story:[
      '咔哒、咔哒 —— 欢迎来到积分工坊，蒸汽与微积分驱动的造物所。',
      '这里的齿轮就是求导法则：乘积法则、商法则、链式法则，彼此咬合。',
      '传送带的另一端是积分技艺。分部积分是这里的镇店之宝：把难积的换成好积的。',
      '没有解析解时，欧拉法就是工坊的「盲降仪」：沿斜率场一小步一小步摸黑前进。',
      '最深处藏着丈量长卷 —— 弧长与旋转面，都是「把微小切片累加成整体」。开工！'
    ],
    boss:{
      name:'齿轮宗师 · 牛顿', emoji:'🔧',
      taunts:['「商法则的分子顺序，你又记反了。」','「分部积分选错 u，越积越复杂。」','「旋转面的半径是到轴的距离 — 别再用错轴。」'],
      intro:['工坊深处，一具黄铜机械体启动：「我用法则锻造万物。展示你的技艺，否则星核免谈。」']
    },
    missions:[
      { title:'法则装配台', icon:'🔩', desc:'判断该用哪条求导法则，装上正确导数', run: mission0,
        brief:['每个表达式都需要一条求导法则来拆解。','乘积 u·v、商 u/v、复合 f(g(x)) —— 先认形，再求导。','商法则分子顺序：下导上 减 上导下。'] },
      { title:'欧拉盲降', icon:'🛸', desc:'选步长 h，让欧拉折线降落在着陆台', run: mission1,
        brief:['真解藏在雾里，你只有斜率场和一台着陆器。','yₙ₊₁ = yₙ + h·f(xₙ,yₙ)：沿当前斜率直走一步 h。','大步快但会「切线漂移」坠毁，小步稳但费力 — 找平衡。'] },
      { title:'丈量长卷', icon:'📜', desc:'选出弧长与旋转面的正确被积函数', run: mission2,
        brief:['弧长 = ∫√(切片²)：把速率/斜率累成里程。','旋转面 = ∫ 2π·(半径)·ds：绕哪条轴，半径就是到那轴的距离。','参数版只是把 ds 换成 √(ẋ²+ẏ²)dt。'] }
    ]
  });
})();
