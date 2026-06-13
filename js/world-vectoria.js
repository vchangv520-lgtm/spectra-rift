/* ============ 矢量深空 VECTORIA — Vectors in 2D & 3D ============ */
(function(){
  const fmt = (v,d)=>G.num(v, d===undefined?2:d);
  const TAU = Math.PI*2;

  // rotating isometric projector
  function projector(yaw, pitch, scale, cx, cy){
    const cy_=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
    return (x,y,z)=>{
      const X = x*cy_ - y*sy;
      const Y = x*sy + y*cy_;
      const sx = X*scale + cx;
      const syv = (Y*sp - z*cp)*scale + cy;
      return { X:sx, Y:syv, depth: Y*cp + z*sp };
    };
  }
  function line3(ctx,p,a,b,col,w,dash){ const A=p(a[0],a[1],a[2]),B=p(b[0],b[1],b[2]);
    ctx.save(); ctx.strokeStyle=col; ctx.lineWidth=w||1.5; if(dash)ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(A.X,A.Y); ctx.lineTo(B.X,B.Y); ctx.stroke(); ctx.restore(); }
  function arr3(ctx,p,a,b,col,w,label){ const A=p(a[0],a[1],a[2]),B=p(b[0],b[1],b[2]);
    const ang=Math.atan2(B.Y-A.Y,B.X-A.X);
    ctx.save(); ctx.strokeStyle=col; ctx.fillStyle=col; ctx.lineWidth=w||2.6; ctx.shadowColor=col; ctx.shadowBlur=9;
    ctx.beginPath(); ctx.moveTo(A.X,A.Y); ctx.lineTo(B.X,B.Y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(B.X,B.Y);
    ctx.lineTo(B.X-12*Math.cos(ang-.4),B.Y-12*Math.sin(ang-.4));
    ctx.lineTo(B.X-12*Math.cos(ang+.4),B.Y-12*Math.sin(ang+.4));
    ctx.closePath(); ctx.fill(); ctx.shadowBlur=0;
    if(label){ctx.font='600 15px "STIX Two Math",serif'; ctx.fillText(label,B.X+7,B.Y-7);} ctx.restore(); }
  function grid3(ctx,p,n,col){ for(let i=-n;i<=n;i++){ line3(ctx,p,[i,-n,0],[i,n,0],col||'rgba(120,160,255,.09)'); line3(ctx,p,[-n,i,0],[n,i,0],col||'rgba(120,160,255,.09)'); } }
  function axes3(ctx,p,n){ arr3(ctx,p,[0,0,0],[n,0,0],'rgba(160,190,255,.5)',1.5,'x'); arr3(ctx,p,[0,0,0],[0,n,0],'rgba(160,190,255,.5)',1.5,'y'); arr3(ctx,p,[0,0,0],[0,0,n],'rgba(160,190,255,.5)',1.5,'z'); }

  /* ---------- M0 锚定光束：点积 = 0 对齐垂直 ---------- */
  function mission0(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // given vector a, rotate beam b (in plane) so dot = target (often 0 → perpendicular)
    const ROUNDS = [
      { a:[3,1,0], goal:'perp', desc:'锁定垂直：让能量光束 ⟂ 目标矢量（点积 = 0）' },
      { a:[2,2,0], goal:'perp', desc:'再次垂直对齐' },
      { a:[3,0,0], goal:'parallel', desc:'同向对齐：点积取最大（夹角 0°）' },
      { a:[1,3,0], goal:'perp', desc:'垂直锁定' },
      { a:[2,-2,0], goal:'anti', desc:'反向对齐：点积取最小（夹角 180°）' }
    ];
    let round=0, ang=0.6, done=false, yaw=0.5;
    function newRound(){
      const R=ROUNDS[round]; ang=Math.random()*TAU;
      pips.set(round,'cur');
      const tgt=R.goal==='perp'?'= 0':R.goal==='parallel'?'最大（正）':'最小（负）';
      G.goalbar(ui, '锚定光束 '+(round+1)+'/5', R.desc+' — 让 r₁·r₂ '+tgt+'<br><span style="font-size:12px;color:var(--dim)">点积 = x₁x₂+y₁y₂+z₁z₂ = |r₁||r₂|cos θ</span>');
      dock.innerHTML='';
      dock.appendChild(G.slider({label:'光束方向 (rad)', min:0, max:6.28, step:0.01, value:ang, oninput:v=>ang=v}).el);
      dock.appendChild(G.btn('🔒 锁定', 'primary', ()=>{
        const R2=ROUNDS[round]; const len=2.6;
        const b=[Math.cos(ang)*len, Math.sin(ang)*len, 0];
        const dot=R2.a[0]*b[0]+R2.a[1]*b[1];
        const ma=Math.hypot(R2.a[0],R2.a[1]), mb=len, cos=dot/(ma*mb);
        let ok;
        if(R2.goal==='perp') ok=Math.abs(dot)<0.18;
        else if(R2.goal==='parallel') ok=cos>0.985;
        else ok=cos<-0.985;
        if(ok){pips.mark(round,true); AudioSys.play('laser'); G.banner(host,'good','锁定成功','点积 = '+fmt(dot)+'，cos θ = '+fmt(cos));
          round++; setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(),1400);
        } else G.banner(host,'bad','未对齐','当前点积 '+fmt(dot)+'，cos θ = '+fmt(cos));
      }));
    }
    G.loop((dt,t)=>{
      yaw += dt*0.15;
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const p=projector(0.5, 0.95, Math.min(W,H)/9, W/2, H/2+30);
      grid3(ctx,p,3); axes3(ctx,p,3.4);
      const R=ROUNDS[round]; if(!R)return;
      arr3(ctx,p,[0,0,0],R.a,'#a78bfa',2.8,'r₁');
      const len=2.6, b=[Math.cos(ang)*len,Math.sin(ang)*len,0];
      const dot=R.a[0]*b[0]+R.a[1]*b[1];
      const ma=Math.hypot(R.a[0],R.a[1]);
      // beam color reflects dot
      const col = R.goal==='perp' ? (Math.abs(dot)<0.18?'#4ade80':'#5eead4') : (dot>0?'#5eead4':'#fb7185');
      arr3(ctx,p,[0,0,0],b,col,2.8,'r₂');
      // projection of b onto a
      const k=dot/(ma*ma);
      const proj=[R.a[0]*k,R.a[1]*k,0];
      line3(ctx,p,b,proj,'rgba(255,209,102,.6)',1.6,[4,4]);
      arr3(ctx,p,[0,0,0],proj,'rgba(255,209,102,.7)',2,'');
      ctx.fillStyle='#dfe7ff'; ctx.font='14.5px "STIX Two Math",serif';
      ctx.fillText('r₁·r₂ = '+fmt(R.a[0])+'·'+fmt(b[0])+' + '+fmt(R.a[1])+'·'+fmt(b[1])+' = '+fmt(dot), 18, H-22);
      ctx.fillStyle = Math.abs(dot)<0.18?'#4ade80':'rgba(143,160,200,.85)'; ctx.font='12.5px sans-serif';
      ctx.fillText('点积为 0 ⟺ 垂直 ｜ 正 = 锐角 ｜ 负 = 钝角', 18, H-6);
    });
    newRound();
  }

  /* ---------- M1 法向钻探：叉积找垂直矢量 ---------- */
  function mission1(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    function cross(a,b){return [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];}
    let round=0, done=false, locked=false, cur=null, reveal=false;
    function gen(){
      const a=[G.ri(0,3),G.ri(0,3),G.ri(0,2)], b=[G.ri(0,3),G.ri(0,3),G.ri(0,2)];
      const n=cross(a,b);
      if (n[0]===0&&n[1]===0&&n[2]===0) return gen();
      // build 4 options: correct + variants
      const wrong=[ [n[0],-n[1],n[2]], cross(b,a).map(x=>x), [a[0]+b[0],a[1]+b[1],a[2]+b[2]] ];
      const opts=[{v:n,correct:true}].concat(wrong.map(v=>({v,correct:false})));
      return {a,b,n,opts:G.shuffle(opts)};
    }
    function vstr(v){return '('+v.join(', ')+')';}
    function newRound(){
      cur=gen(); locked=false; reveal=false;
      pips.set(round,'cur');
      G.goalbar(ui, '法向钻探 '+(round+1)+'/5', 'r₁ = '+vstr(cur.a)+'，r₂ = '+vstr(cur.b)+'。选出 <b style="color:var(--gold)">r₁ × r₂</b>（同时垂直于两者的钻头）<br><span style="font-size:12px;color:var(--dim)">行列式展开：(y₁z₂−z₁y₂, z₁x₂−x₁z₂, x₁y₂−y₁x₂)</span>');
      dock.innerHTML='';
      cur.opts.forEach(o=>{
        const b=G.el('button','choice-card',vstr(o.v)); b.style.fontSize='15px';
        b.onclick=()=>{
          if(locked)return; locked=true; reveal=true;
          [...dock.children].forEach((c,j)=>{c.disabled=true; if(cur.opts[j].correct)c.classList.add('right');});
          if(!o.correct)b.classList.add('wrong');
          if(o.correct){AudioSys.play('laser'); setTimeout(()=>AudioSys.play('boom'),120); pips.mark(round,true);
            G.banner(host,'good','钻探成功','r₁×r₂ = '+vstr(cur.n));
            round++; setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(),1500);
          } else {AudioSys.play('fail'); G.banner(host,'bad','方向错误','正解高亮：'+vstr(cur.n)); setTimeout(()=>{locked=false; newRound();},2400);}
        };
        dock.appendChild(b);
      });
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const p=projector(0.4+Math.sin(t*0.2)*0.25, 0.9, Math.min(W,H)/11, W/2, H/2+40);
      grid3(ctx,p,3); axes3(ctx,p,3.4);
      if(!cur)return;
      // parallelogram
      const O=[0,0,0], A=cur.a, B=cur.b, AB=[A[0]+B[0],A[1]+B[1],A[2]+B[2]];
      const pO=p(0,0,0),pA=p(A[0],A[1],A[2]),pB=p(B[0],B[1],B[2]),pAB=p(AB[0],AB[1],AB[2]);
      ctx.fillStyle='rgba(94,234,212,.13)';
      ctx.beginPath(); ctx.moveTo(pO.X,pO.Y); ctx.lineTo(pA.X,pA.Y); ctx.lineTo(pAB.X,pAB.Y); ctx.lineTo(pB.X,pB.Y); ctx.closePath(); ctx.fill();
      arr3(ctx,p,O,A,'#5eead4',2.6,'r₁');
      arr3(ctx,p,O,B,'#a78bfa',2.6,'r₂');
      if(reveal){
        const n=cur.n, mn=Math.hypot(n[0],n[1],n[2]);
        const ns=n.map(x=>x/mn*2.6);
        arr3(ctx,p,O,ns,'#ffd166',3.2,'r₁×r₂');
      }
      ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='13px sans-serif';
      ctx.fillText('叉积 ⟂ 两矢量（右手定则定方向），长度 = 平行四边形面积', 16, H-16);
    });
    newRound();
  }

  /* ---------- M2 航道与帆面：直线/平面 ---------- */
  function mission2(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 6);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    const Q=[
      { q:'直线 r(t) = (1,2,3) + t(2,0,1)，t=2 时的点：', opts:['(5,2,5)','(3,2,4)','(5,4,5)','(2,4,6)'], a:0, why:'(1+4, 2+0, 3+2) = (5,2,5)' },
      { q:'平面 2x + 3y − z = 6 的法向量是：', opts:['(2,3,−1)','(2,3,1)','(6,0,0)','(−1,3,2)'], a:0, why:'直角式 ax+by+cz=d 的系数 (a,b,c) 就是法向量' },
      { q:'直线 r=r₁+t·r₂ 中，r₂ 代表：', opts:['方向矢量','锚点','法向量','长度'], a:0, why:'r₁ 是锚点，r₂ 给方向，t 是参数' },
      { q:'平面需要几个参数来生成？', opts:['两个 (s,t)','一个 (t)','三个','零个'], a:0, why:'平面 = 锚点 + s·r₁ + t·r₂，两个自由度' },
      { q:'求过两条已知方向的平面的法向量，用：', opts:['两方向的叉积','两方向的点积','两方向之和','其中一个方向'], a:0, why:'叉积同时垂直两方向 → 正是法向量' },
      { q:'参数式 x=1+2t, y=3−t, z=t 对应的方向矢量：', opts:['(2,−1,1)','(1,3,0)','(2,1,1)','(1,−1,1)'], a:0, why:'t 的系数 (2,−1,1) 就是方向' }
    ];
    let round=0, done=false, locked=false, mode='line';
    function newRound(){
      const cur=Q[round]; locked=false;
      mode = (round===1||round===3||round===4) ? 'plane' : 'line';
      pips.set(round,'cur');
      G.goalbar(ui, '航道规划 '+(round+1)+'/6', cur.q);
      dock.innerHTML='';
      const order=G.shuffle(cur.opts.map((o,i)=>({o,i})));
      order.forEach(it=>{
        const b=G.el('button','choice-card',it.o); b.style.fontSize='14px';
        b.onclick=()=>{
          if(locked)return; locked=true;
          const ok=it.i===cur.a;
          [...dock.children].forEach((c,j)=>{c.disabled=true; if(order[j].i===cur.a)c.classList.add('right');});
          if(!ok)b.classList.add('wrong');
          if(ok){AudioSys.play('success'); pips.mark(round,true); G.banner(host,'good','航道确认',cur.why);
            round++; setTimeout(()=> round>=6 ? (!done&&(done=true,api.done())) : newRound(),1500);
          } else {AudioSys.play('fail'); G.banner(host,'bad','偏航',cur.why); setTimeout(()=>{locked=false;newRound();},2400);}
        };
        dock.appendChild(b);
      });
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const p=projector(0.35+Math.sin(t*0.18)*0.3, 0.85, Math.min(W,H)/10, W/2, H/2+30);
      grid3(ctx,p,3); axes3(ctx,p,3.2);
      if(mode==='line'){
        const r1=[0.5,-0.5,1], r2=[0.9,0.7,0.4];
        line3(ctx,p,[r1[0]-2.5*r2[0],r1[1]-2.5*r2[1],r1[2]-2.5*r2[2]],[r1[0]+2.5*r2[0],r1[1]+2.5*r2[1],r1[2]+2.5*r2[2]],'rgba(255,209,102,.5)',2,[6,5]);
        arr3(ctx,p,[0,0,0],r1,'#5eead4',2.4,'r₁');
        const tt=Math.sin(t)*1.5;
        const P=[r1[0]+tt*r2[0],r1[1]+tt*r2[1],r1[2]+tt*r2[2]];
        const pp=p(P[0],P[1],P[2]);
        ctx.save(); ctx.fillStyle='#fff'; ctx.shadowColor='#ffd166'; ctx.shadowBlur=14;
        ctx.beginPath(); ctx.arc(pp.X,pp.Y,6,0,TAU); ctx.fill(); ctx.restore();
        ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='13px sans-serif';
        ctx.fillText('直线 = 锚点 r₁ + t·方向 r₂（t 像时间，正负皆可滑行）', 16, H-16);
      } else {
        const r0=[0.3,0.3,1], rA=[1,0.2,0.3], rB=[0.2,1,0.3];
        ctx.strokeStyle='rgba(167,139,250,.3)';
        for(let i=-1.5;i<=1.5;i+=0.5){
          line3(ctx,p,[r0[0]+i*rA[0]-1.5*rB[0],r0[1]+i*rA[1]-1.5*rB[1],r0[2]+i*rA[2]-1.5*rB[2]],[r0[0]+i*rA[0]+1.5*rB[0],r0[1]+i*rA[1]+1.5*rB[1],r0[2]+i*rA[2]+1.5*rB[2]],'rgba(167,139,250,.3)');
          line3(ctx,p,[r0[0]-1.5*rA[0]+i*rB[0],r0[1]-1.5*rA[1]+i*rB[1],r0[2]-1.5*rA[2]+i*rB[2]],[r0[0]+1.5*rA[0]+i*rB[0],r0[1]+1.5*rA[1]+i*rB[1],r0[2]+1.5*rA[2]+i*rB[2]],'rgba(167,139,250,.3)');
        }
        arr3(ctx,p,[0,0,0],r0,'#5eead4',2.2,'r₀');
        const n=[rA[1]*rB[2]-rA[2]*rB[1],rA[2]*rB[0]-rA[0]*rB[2],rA[0]*rB[1]-rA[1]*rB[0]];
        const mn=Math.hypot(n[0],n[1],n[2]);
        arr3(ctx,p,r0,[r0[0]+n[0]/mn*1.6,r0[1]+n[1]/mn*1.6,r0[2]+n[2]/mn*1.6],'#ffd166',3,'n');
        ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='13px sans-serif';
        ctx.fillText('平面 = 锚点 + 两方向张成；法向量 n = 两方向的叉积', 16, H-16);
      }
    });
    newRound();
  }

  G.registerWorld({
    id:'vectoria', order:7,
    nameCN:'矢量深空', nameEN:'VECTORIA', emoji:'🛰', colHex:'#34d399',
    tagline:'三维零重力深空。这里没有「上下」，只有方向与大小——矢量的故乡。',
    note:'点积 $\\ut{r}_1\\cdot\\ut{r}_2 = |\\ut{r}_1||\\ut{r}_2|\\cos\\theta$ 衡量「同向程度」：0 = 垂直。叉积给出同时垂直两者的新矢量，长度 = 平行四边形面积，是求平面法向量的利器。直线 = 锚点 + $t\\cdot$方向；平面 = 锚点 + 两方向张成；直角式 $ax+by+cz=d$ 里 $(a,b,c)$ 就是法向量。',
    story:[
      '进入矢量深空。这里彻底失重，没有上下左右 —— 只有方向与大小。',
      '点积是这里的「同向探测器」：两矢量越同向值越大，垂直时恰好归零。',
      '叉积更神奇：它生出一个同时垂直于两者的新矢量，长度等于平行四边形的面积。',
      '航行靠两种几何：直线是「锚点 + 方向 × t」，平面是「锚点 + 两方向张成」。',
      '记住法向量的秘密：直角式 $ax+by+cz=d$ 的系数 $(a,b,c)$，就是平面的朝向。出航！'
    ],
    boss:{
      name:'维度编织者 · 哈密顿', emoji:'🕸',
      taunts:['「点积算成了叉积？维度都搞错了。」','「叉积的方向，右手定则，孩子。」','「法向量就写在直角式里，你却视而不见。」'],
      intro:['深空中浮现一张几何之网：「我以矢量编织维度。解开我的结，星核归你。」']
    },
    missions:[
      { title:'锚定光束', icon:'🔦', desc:'旋转光束，用点积锁定垂直/平行', run: mission0,
        brief:['能量光束的「对齐度」由点积决定。','点积 = 0 ⟺ 垂直；最大 ⟺ 同向；最小（负）⟺ 反向。','金色虚线是投影 —— 点积 = 投影长 × |r₁|。'] },
      { title:'法向钻探', icon:'⛏', desc:'用叉积求出同时垂直两矢量的钻头方向', run: mission1,
        brief:['钻头必须同时垂直于两条矢量 —— 那正是叉积。','行列式展开：(y₁z₂−z₁y₂, z₁x₂−x₁z₂, x₁y₂−y₁x₂)。','注意 r₂×r₁ 与 r₁×r₂ 方向相反！'] },
      { title:'航道规划', icon:'🗺', desc:'解读直线与平面的矢量/参数/直角式', run: mission2,
        brief:['直线一个参数 t，平面两个参数 s,t —— 自由度即维度。','直角式 ax+by+cz=d 的系数 (a,b,c) 就是法向量。','求平面法向量？两个方向矢量叉积即可。'] }
    ]
  });
})();
