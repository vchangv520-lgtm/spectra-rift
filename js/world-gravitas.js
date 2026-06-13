/* ============ 引力试炼 GRAVITAS — Kinematics ============ */
(function(){
  const fmt = (v,d)=>G.num(v, d===undefined?2:d);
  const TAU = Math.PI*2;

  /* ---------- M0 着陆推进：v-t 图与位移 ---------- */
  function mission0(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 4);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // tune a (and u) so rocket travels exact target distance in fixed time
    const ROUNDS = [
      { u:0, T:4, tune:'a', target:24, label:'静止起步，4 秒后恰好移动指定位移' },
      { u:10, T:5, tune:'a', target:25, label:'初速 10，5 秒，刹车到指定位移' },
      { u:2, T:6, tune:'a', target:48, label:'初速 2，6 秒，加速到指定位移' },
      { u:0, T:5, tune:'a', target:31.25, label:'静止起步，5 秒，精确位移' }
    ];
    let round=0, a=0, done=false, launching=null;
    function sAt(R,aa,t){ return R.u*t + 0.5*aa*t*t; }
    function newRound(){
      const R=ROUNDS[round]; a=0; launching=null;
      pips.set(round,'cur');
      G.goalbar(ui, '推进校准 '+(round+1)+'/4', R.label+'：目标位移 = <b style="color:var(--gold)">'+R.target+'</b><br><span style="font-size:12px;color:var(--dim)">s = ut + ½at² ＝ v-t 图线下面积（矩形 + 三角形）</span>');
      dock.innerHTML='';
      dock.appendChild(G.slider({label:'加速度 a', min:-4, max:4, step:0.05, value:0, oninput:v=>{a=v; launching=null;}}).el);
      dock.appendChild(G.btn('🚀 点火发射', 'gold', ()=>{ if(launching)return; launching={t:0,R,a}; AudioSys.play('warp'); }));
    }
    G.loop((dt,t)=>{
      const R=ROUNDS[round];
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      // split: left v-t graph, right rocket track
      const gW=W*0.52;
      const vmax=Math.max(16, Math.abs(R.u)+Math.abs(a)*R.T+3);
      const gx0=40, gy0=H-50, gh=H-90, gw=gW-70;
      const px=tt=>gx0 + tt/R.T*gw, py=vv=>gy0 - (vv/vmax)*gh*0.5 - gh*0.06;
      // axes
      ctx.strokeStyle='rgba(190,210,255,.35)'; ctx.lineWidth=1.3;
      ctx.beginPath(); ctx.moveTo(gx0,20); ctx.lineTo(gx0,gy0); ctx.lineTo(gx0+gw,gy0); ctx.stroke();
      ctx.strokeStyle='rgba(190,210,255,.5)';
      ctx.beginPath(); ctx.moveTo(gx0,py(0)); ctx.lineTo(gx0+gw,py(0)); ctx.stroke();
      ctx.fillStyle='rgba(143,160,200,.8)'; ctx.font='12px sans-serif';
      ctx.fillText('v',gx0-22,28); ctx.fillText('t',gx0+gw+6,gy0+4);
      // area shading (rect + triangle)
      const curT = launching ? Math.min(R.T, launching.t) : R.T;
      ctx.fillStyle='rgba(96,165,250,.22)';
      ctx.beginPath(); ctx.moveTo(px(0),py(0));
      ctx.lineTo(px(0),py(R.u)); ctx.lineTo(px(curT),py(R.u)); ctx.lineTo(px(curT),py(0)); ctx.closePath(); ctx.fill();
      ctx.fillStyle='rgba(244,114,182,.22)';
      ctx.beginPath(); ctx.moveTo(px(0),py(R.u)); ctx.lineTo(px(curT),py(R.u)); ctx.lineTo(px(curT),py(R.u+a*curT)); ctx.closePath(); ctx.fill();
      // v-t line
      ctx.strokeStyle='#5eead4'; ctx.lineWidth=2.8;
      ctx.beginPath(); ctx.moveTo(px(0),py(R.u)); ctx.lineTo(px(R.T),py(R.u+a*R.T)); ctx.stroke();
      ctx.fillStyle='#fff'; ctx.beginPath(); ctx.arc(px(curT),py(R.u+a*curT),5,0,TAU); ctx.fill();
      ctx.fillStyle='rgba(96,165,250,.9)'; ctx.fillText('ut',px(curT*0.35),py(R.u*0.5));
      ctx.fillStyle='rgba(244,114,182,.9)'; ctx.fillText('½at²',px(curT*0.7),py(R.u+a*curT*0.4));
      // right: rocket track
      ctx.strokeStyle='rgba(255,255,255,.08)'; ctx.beginPath(); ctx.moveTo(gW,0); ctx.lineTo(gW,H); ctx.stroke();
      const trackX0=gW+40, trackX1=W-30;
      const sNow = sAt(R, a, curT);
      const sMax = Math.max(R.target*1.5, Math.abs(sAt(R,a,R.T)), 10);
      // target marker
      const tX = trackX0 + (R.target/sMax)*(trackX1-trackX0);
      ctx.strokeStyle='#ffd166'; ctx.lineWidth=2; ctx.setLineDash([5,4]);
      ctx.beginPath(); ctx.moveTo(tX, H*0.3); ctx.lineTo(tX, H*0.7); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle='#ffd166'; ctx.font='12px sans-serif'; ctx.fillText('🎯 '+R.target, tX-8, H*0.28);
      // rocket
      const rX = trackX0 + G.clamp(sNow/sMax,0,1.3)*(trackX1-trackX0);
      ctx.font='30px sans-serif'; ctx.fillText('🚀', rX-15, H*0.52);
      ctx.strokeStyle='rgba(255,255,255,.15)'; ctx.beginPath(); ctx.moveTo(trackX0,H*0.6); ctx.lineTo(trackX1,H*0.6); ctx.stroke();
      ctx.fillStyle='#dfe7ff'; ctx.font='13px "STIX Two Math",serif';
      ctx.fillText('s = ut + ½at² = '+fmt(R.u)+'·'+fmt(curT)+' + ½·'+fmt(a)+'·'+fmt(curT)+'² = '+fmt(sNow), trackX0, H*0.78);
      if (launching){
        launching.t += dt*1.2;
        if (launching.t >= R.T && !launching.judged){
          launching.judged=true;
          const sFin = sAt(R,a,R.T);
          const ok = Math.abs(sFin-R.target) < R.target*0.04 + 0.3;
          if(ok){ pips.mark(round,true); AudioSys.play('win'); G.banner(host,'good','精准着陆','位移 '+fmt(sFin));
            round++; setTimeout(()=> round>=4 ? (!done&&(done=true,api.done())) : newRound(), 1600);
          } else { AudioSys.play('fail'); G.banner(host,'bad',sFin>R.target?'冲过头了':'没到位','位移 '+fmt(sFin)+' / 目标 '+R.target); launching=null; }
        }
      }
    });
    newRound();
  }

  /* ---------- M1 SUVAT 仪表盘：选公式求解 ---------- */
  function mission1(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    // given 3 of suvat, find the missing one (numeric)
    function gen(){
      const u=G.ri(0,12), a=G.pick([-4,-2,2,3,4,5,9.8].map(x=>x)), t=G.ri(2,6);
      const v=u+a*t, s=u*t+0.5*a*t*t;
      const types=[
        { given:{u,a,t}, ask:'v', ans:v, hint:'v = u + at（缺 s）' },
        { given:{u,a,t}, ask:'s', ans:s, hint:'s = ut + ½at²（缺 v）' },
        { given:{u,v,t}, ask:'s', ans:s, hint:'s = ½(u+v)t（缺 a）' },
        { given:{u,a,s:Number(s.toFixed(2))}, ask:'v', ans:Math.sqrt(Math.max(0,u*u+2*a*s)), hint:'v² = u² + 2as（缺 t）' }
      ];
      return G.pick(types.filter(x=>isFinite(x.ans) && Math.abs(x.ans)<1e4));
    }
    let round=0, cur=null, done=false;
    const NAME={u:'初速 u',v:'末速 v',a:'加速度 a',t:'时间 t',s:'位移 s'};
    function newRound(){
      cur=gen();
      pips.set(round,'cur');
      const givenTxt = Object.keys(cur.given).map(k=>NAME[k]+' = '+cur.given[k]).join('， ');
      G.goalbar(ui, '仪表盘 '+(round+1)+'/5', '已知 '+givenTxt+'。求 <b style="color:var(--gold)">'+NAME[cur.ask]+'</b><br><span style="font-size:12px;color:var(--dim)">看「缺哪个量」选对应公式 · '+cur.hint+'</span>');
      dock.innerHTML='';
      const inp=G.numInput('你的答案 '+cur.ask+' =', '数值');
      dock.appendChild(inp.el);
      const fire=()=>{
        const val=inp.get();
        if(val===null){G.toast('请输入数字','red');return;}
        if (Math.abs(val-cur.ans) < Math.max(0.1, Math.abs(cur.ans)*0.02)){
          pips.mark(round,true); AudioSys.play('success');
          G.banner(host,'good','读数正确', cur.ask+' = '+fmt(cur.ans));
          round++; setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(), 1400);
        } else G.banner(host,'bad','读数偏差', cur.hint);
      };
      dock.appendChild(G.btn('✓ 提交', 'gold', fire));
      inp.input.addEventListener('keydown',e=>{if(e.key==='Enter')fire();});
      setTimeout(()=>inp.input.focus(),80);
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const cx=W/2, cy=H*0.46, R=Math.min(W,H)*0.26;
      // speedometer dial
      ctx.strokeStyle='rgba(120,160,255,.3)'; ctx.lineWidth=3;
      ctx.beginPath(); ctx.arc(cx,cy,R,Math.PI*0.8,Math.PI*2.2); ctx.stroke();
      for(let i=0;i<=10;i++){
        const a=Math.PI*0.8 + i/10*Math.PI*1.4;
        ctx.strokeStyle='rgba(190,210,255,.5)'; ctx.lineWidth=2;
        ctx.beginPath(); ctx.moveTo(cx+Math.cos(a)*(R-8),cy+Math.sin(a)*(R-8)); ctx.lineTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R); ctx.stroke();
      }
      // needle sweeps gently
      const na=Math.PI*0.8 + (0.5+0.4*Math.sin(t*1.5))*Math.PI*1.4;
      ctx.strokeStyle='#5eead4'; ctx.lineWidth=3; ctx.shadowColor='#5eead4'; ctx.shadowBlur=10;
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(cx+Math.cos(na)*(R-14),cy+Math.sin(na)*(R-14)); ctx.stroke(); ctx.shadowBlur=0;
      ctx.fillStyle='#5eead4'; ctx.beginPath(); ctx.arc(cx,cy,6,0,TAU); ctx.fill();
      ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='13px sans-serif'; ctx.textAlign='center';
      ctx.fillText('恒定加速度仪表 · 五条 SUVAT 公式各缺一个量', cx, H-20);
      if(cur){ ctx.fillStyle='#ffd166'; ctx.font='600 16px sans-serif';
        ctx.fillText('求解：'+NAME[cur.ask], cx, cy+R+34); }
      ctx.textAlign='left';
    });
    newRound();
  }

  /* ---------- M2 变加速：a = v dv/dx 选择 ---------- */
  function mission2(host, api){
    host.innerHTML = '';
    const canvas = G.el('canvas','stage-canvas'); host.appendChild(canvas);
    const ui = G.el('div','stage-ui'); host.appendChild(ui);
    const pips = G.pips(ui, 5);
    const dock = G.el('div','ctrl-dock'); ui.appendChild(dock);
    const Q = [
      { q:'加速度写成时间的函数 a(t)，求速度 v 应该：', opts:['∫ a dt','∫ a dx','v·da/dx','d²a/dt²'], a:0, why:'a = dv/dt → v = ∫a dt' },
      { q:'加速度写成位置的函数 a(x)，最方便用哪个形式？', opts:['a = v·dv/dx','a = dv/dt','a = d²x/dt²','a = dx/dt'], a:0, why:'a(x) 时用 v dv/dx = a，分离变量 ∫v dv = ∫a dx' },
      { q:'已知 v 是 x 的函数，想求加速度，用：', opts:['a = v·dv/dx','a = ∫v dx','a = dv/dt 直接','a = x·v'], a:0, why:'链式：dv/dt = (dv/dx)(dx/dt) = v·dv/dx' },
      { q:'a = d/dx(½v²) 这个形式特别适合：', opts:['直接对 x 积分求 v²','求时间 t','求平均速度','算冲量'], a:0, why:'∫a dx = ½v² 一步得到 v² 与位移的关系' },
      { q:'恒定加速度时，下列哪个不再需要微积分？', opts:['用 SUVAT 五式','必须积分','必须 v dv/dx','无法求解'], a:0, why:'a 恒定 → SUVAT 是积分的现成结果' }
    ];
    let round=0, done=false, locked=false;
    function newRound(){
      const cur=Q[round]; locked=false;
      pips.set(round,'cur');
      G.goalbar(ui, '变加速 '+(round+1)+'/5', cur.q);
      dock.innerHTML='';
      const order=G.shuffle(cur.opts.map((o,i)=>({o,i})));
      order.forEach(it=>{
        const b=G.el('button','choice-card',it.o); b.style.fontSize='14px';
        b.onclick=()=>{
          if(locked)return; locked=true;
          const ok=it.i===cur.a;
          [...dock.children].forEach((c,j)=>{c.disabled=true; if(order[j].i===cur.a)c.classList.add('right');});
          if(!ok)b.classList.add('wrong');
          if(ok){AudioSys.play('success'); pips.mark(round,true); G.banner(host,'good','正确选型',cur.why);
            round++; setTimeout(()=> round>=5 ? (!done&&(done=true,api.done())) : newRound(),1500);
          } else {AudioSys.play('fail'); G.banner(host,'bad','形式不当',cur.why); setTimeout(()=>{locked=false;newRound();},2400);}
        };
        dock.appendChild(b);
      });
    }
    G.loop((dt,t)=>{
      const { ctx, W, H } = G.fitCanvas(canvas);
      ctx.clearRect(0,0,W,H);
      const cx=W/2,cy=H/2-10;
      // 4 faces of acceleration orbiting
      const faces=['d²x/dt²','dv/dt','v·dv/dx','d(½v²)/dx'];
      faces.forEach((f,i)=>{
        const a=t*0.5 + i/4*TAU;
        const x=cx+Math.cos(a)*Math.min(W,H)*0.26, y=cy+Math.sin(a)*Math.min(W,H)*0.2;
        ctx.fillStyle='rgba(130,90,210,.18)'; ctx.strokeStyle='rgba(167,139,250,.6)'; ctx.lineWidth=1.6;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x-52,y-18,104,36,10) : ctx.rect(x-52,y-18,104,36); ctx.fill(); ctx.stroke();
        ctx.fillStyle='#dfe7ff'; ctx.font='15px "STIX Two Math",serif'; ctx.textAlign='center';
        ctx.fillText(f,x,y+5);
      });
      ctx.fillStyle='#ffd166'; ctx.font='700 22px sans-serif'; ctx.textAlign='center';
      ctx.fillText('a', cx, cy+8);
      ctx.fillStyle='rgba(143,160,200,.85)'; ctx.font='13px sans-serif';
      ctx.fillText('加速度的四副面孔 — 按「已知什么」选用', cx, H-20);
      ctx.textAlign='left';
    });
    newRound();
  }

  G.registerWorld({
    id:'gravitas', order:6,
    nameCN:'引力试炼', nameEN:'GRAVITAS', emoji:'🪐', colHex:'#818cf8',
    tagline:'重力诡谲的巨行星轨道。着陆、刹车、逃逸——每一次机动都是一道运动学方程。',
    note:'$v$-$t$ 图是运动学的「母图」：斜率 = 加速度，线下面积 = 位移。五条 SUVAT 公式各缺一个量，按缺谁选谁。加速度有四副面孔：已知 $a(t)$ 用 $dv/dt$；已知 $a(x)$ 用 $v\\,dv/dx$ 或 $\\frac{d}{dx}(\\frac{1}{2}v^{2})$ 一步积分。',
    story:[
      '引力试炼场到了 —— 这颗巨行星的轨道布满重力陷阱。',
      '核心工具只有一张图：v-t 图。它的斜率是加速度，它线下的面积是位移。',
      '恒定加速度时，五条 SUVAT 公式就是这张图的现成读数。按「缺哪个量」挑公式。',
      '当加速度随位置变化，召唤它的另一副面孔 $a = v\\frac{dv}{dx}$ —— 分离变量，积分求解。',
      '系好安全带，Mathnaut。这里，算错一个负号就会坠毁。'
    ],
    boss:{
      name:'潮汐巨灵 · 伽利略', emoji:'🌑',
      taunts:['「v-t 图的面积，你算漏了三角形。」','「刹车距离用 v²=u²+2as，不是猜的。」','「加速度变了，还在用 SUVAT？」'],
      intro:['巨大的暗影遮蔽星光：「自由落体、抛物轨道、刹车曲线 —— 我掌管一切运动。算赢我，才配登陆。」']
    },
    missions:[
      { title:'着陆推进', icon:'🚀', desc:'调加速度，让位移精确等于目标', run: mission0,
        brief:['左边 v-t 图，右边飞船轨道，目标位移用 🎯 标出。','位移 = 线下面积 = 矩形 ut + 三角形 ½at²。','调 a，点火，看飞船能否停在靶心。'] },
      { title:'SUVAT 仪表盘', icon:'🎛', desc:'已知三量，用对公式求第四量', run: mission1,
        brief:['仪表盘给你三个已知量，求第四个。','口诀：看「缺哪个量」→ 选不含它的那条公式。','缺 s 用 v=u+at；缺 v 用 s=ut+½at²；缺 t 用 v²=u²+2as；缺 a 用 s=½(u+v)t。'] },
      { title:'变加速选型', icon:'🌀', desc:'加速度不恒定时，选对积分形式', run: mission2,
        brief:['加速度有四副面孔，对应不同的「已知条件」。','a(t) → ∫a dt；a(x) → v dv/dx 或 d(½v²)/dx。','选错形式会让积分无从下手。'] }
    ]
  });
})();
