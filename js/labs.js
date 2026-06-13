/* ============ LABS — 公式直觉实验室（19 种交互可视化） ============ */
(function(){
  const TYPES = {};
  const TAU = Math.PI * 2;

  /* ---------- helpers ---------- */
  function view2d(canvas, box){
    const { ctx, W, H } = G.fitCanvas(canvas);
    const px = x => (x - box.x0) / (box.x1 - box.x0) * W;
    const py = y => H - (y - box.y0) / (box.y1 - box.y0) * H;
    const sx = d => d / (box.x1 - box.x0) * W;
    const inv = (mx, my) => ({ x: box.x0 + mx / W * (box.x1 - box.x0), y: box.y0 + (H - my) / H * (box.y1 - box.y0) });
    function axes(opts){
      opts = opts || {};
      ctx.save();
      ctx.strokeStyle = 'rgba(120,160,255,.12)'; ctx.lineWidth = 1;
      const stepX = opts.step || 1, stepY = opts.stepY || opts.step || 1;
      for (let x = Math.ceil(box.x0/stepX)*stepX; x <= box.x1; x += stepX){ ctx.beginPath(); ctx.moveTo(px(x), 0); ctx.lineTo(px(x), H); ctx.stroke(); }
      for (let y = Math.ceil(box.y0/stepY)*stepY; y <= box.y1; y += stepY){ ctx.beginPath(); ctx.moveTo(0, py(y)); ctx.lineTo(W, py(y)); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(190,210,255,.45)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(0, py(0)); ctx.lineTo(W, py(0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(0), 0); ctx.lineTo(px(0), H); ctx.stroke();
      ctx.restore();
    }
    function plot(f, x0, x1, color, width, dash){
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = width || 2.2;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath();
      let pen = false;
      const N = 400;
      for (let i = 0; i <= N; i++){
        const x = x0 + (x1 - x0) * i / N;
        const y = f(x);
        if (!isFinite(y) || Math.abs(y) > 1e4){ pen = false; continue; }
        const Y = py(y);
        if (Y < -200 || Y > H + 200){ pen = false; continue; }
        if (!pen){ ctx.moveTo(px(x), Y); pen = true; } else ctx.lineTo(px(x), Y);
      }
      ctx.stroke(); ctx.restore();
    }
    function dot(x, y, r, color, glow){
      ctx.save();
      if (glow){ ctx.shadowColor = color; ctx.shadowBlur = 12; }
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px(x), py(y), r || 5, 0, TAU); ctx.fill();
      ctx.restore();
    }
    function arrow(x0, y0, x1, y1, color, width, label){
      const X0 = px(x0), Y0 = py(y0), X1 = px(x1), Y1 = py(y1);
      const a = Math.atan2(Y1 - Y0, X1 - X0);
      ctx.save();
      ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = width || 2.6;
      ctx.shadowColor = color; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1, Y1); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(X1, Y1);
      ctx.lineTo(X1 - 11*Math.cos(a - .42), Y1 - 11*Math.sin(a - .42));
      ctx.lineTo(X1 - 11*Math.cos(a + .42), Y1 - 11*Math.sin(a + .42));
      ctx.closePath(); ctx.fill();
      if (label){ ctx.shadowBlur = 0; ctx.font = '600 14px var(--mathfont), serif'; ctx.fillText(label, X1 + 8, Y1 - 8); }
      ctx.restore();
    }
    function txt(s, x, y, color, size, align){
      ctx.save(); ctx.fillStyle = color || '#dfe7ff'; ctx.font = (size || 13) + 'px "STIX Two Math", serif';
      ctx.textAlign = align || 'left'; ctx.fillText(s, px(x), py(y)); ctx.restore();
    }
    return { ctx, W, H, px, py, sx, inv, axes, plot, dot, arrow, txt, clear(){ ctx.clearRect(0,0,W,H); } };
  }

  function iso(scale, cx, cy){
    return (x, y, z) => ({ X: cx + (x - y) * 0.866 * scale, Y: cy + (x + y) * 0.5 * scale - z * scale });
  }
  function isoLine(ctx, p, a, b, color, w, dash){
    const A = p(a[0],a[1],a[2]), B = p(b[0],b[1],b[2]);
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = w || 1.5;
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(A.X, A.Y); ctx.lineTo(B.X, B.Y); ctx.stroke(); ctx.restore();
  }
  function isoArrow(ctx, p, a, b, color, w, label){
    const A = p(a[0],a[1],a[2]), B = p(b[0],b[1],b[2]);
    const ang = Math.atan2(B.Y - A.Y, B.X - A.X);
    ctx.save(); ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = w || 2.6;
    ctx.shadowColor = color; ctx.shadowBlur = 9;
    ctx.beginPath(); ctx.moveTo(A.X, A.Y); ctx.lineTo(B.X, B.Y); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(B.X, B.Y);
    ctx.lineTo(B.X - 11*Math.cos(ang-.42), B.Y - 11*Math.sin(ang-.42));
    ctx.lineTo(B.X - 11*Math.cos(ang+.42), B.Y - 11*Math.sin(ang+.42));
    ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    if (label){ ctx.font = '600 15px "STIX Two Math", serif'; ctx.fillText(label, B.X + 7, B.Y - 7); }
    ctx.restore();
  }
  function isoGrid(ctx, p, n, color){
    for (let i = -n; i <= n; i++){
      isoLine(ctx, p, [i,-n,0], [i,n,0], color || 'rgba(120,160,255,.1)');
      isoLine(ctx, p, [-n,i,0], [n,i,0], color || 'rgba(120,160,255,.1)');
    }
  }
  const fmt = (v, d) => G.num(v, d === undefined ? 2 : d);

  /* ================= segment：弓形 = 扇形 − 三角形 ================= */
  TYPES.segment = function(api){
    let th = 1.6, r = 2;
    api.addSlider({ label:'圆心角 θ (rad)', min:.15, max:6.1, step:.01, value:th, oninput:v=>th=v });
    api.addSlider({ label:'半径 r', min:1, max:3, step:.05, value:r, oninput:v=>r=v });
    api.draw = () => {
      const v = view2d(api.canvas, {x0:-3.4, x1:3.4, y0:-2.55, y1:2.55});
      v.clear();
      const { ctx } = v;
      const a0 = -th/2, a1 = th/2; // symmetric about +x axis
      const cx = v.px(0), cy = v.py(0), R = v.sx(r);
      // circle
      ctx.strokeStyle = 'rgba(120,160,255,.35)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
      // sector fill
      ctx.fillStyle = 'rgba(94,234,212,.16)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a0, a1); ctx.closePath(); ctx.fill();
      // triangle fill
      ctx.fillStyle = 'rgba(244,114,182,.3)';
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + R*Math.cos(a0), cy + R*Math.sin(a0));
      ctx.lineTo(cx + R*Math.cos(a1), cy + R*Math.sin(a1));
      ctx.closePath(); ctx.fill();
      // segment fill (gold) — between chord and arc
      ctx.fillStyle = 'rgba(255,209,102,.4)';
      ctx.beginPath();
      ctx.moveTo(cx + R*Math.cos(a0), cy + R*Math.sin(a0));
      ctx.arc(cx, cy, R, a0, a1);
      ctx.closePath(); ctx.fill();
      // chord + radii
      ctx.strokeStyle = '#f0f4ff'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + R*Math.cos(a0), cy + R*Math.sin(a0)); ctx.lineTo(cx + R*Math.cos(a1), cy + R*Math.sin(a1)); ctx.stroke();
      ctx.strokeStyle = 'rgba(244,114,182,.8)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R*Math.cos(a0), cy + R*Math.sin(a0)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + R*Math.cos(a1), cy + R*Math.sin(a1)); ctx.stroke();
      // theta arc
      ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, 26, a0, a1); ctx.stroke();
      ctx.fillStyle = '#5eead4'; ctx.font = '15px "STIX Two Math",serif'; ctx.fillText('θ', cx + 32, cy + 5);
      const sec = r*r*th/2, tri = r*r*Math.sin(th)/2, seg = sec - tri;
      api.readout(
        '<span style="color:#5eead4">扇形 = ½r²θ = ' + fmt(sec) + '</span><br>' +
        '<span style="color:#f472b6">三角形 = ½r²sin(θ) = ' + fmt(tri) + '</span><br>' +
        '<span style="color:#ffd166"><b>弓形 = 扇形 − 三角形 = ' + fmt(seg) + '</b></span>'
      );
    };
  };

  /* ================= solid：体积实验室 ================= */
  TYPES.solid = function(api, opt){
    const preset = opt.preset;
    let r = 1.4, h = 2.2, fill = 0, ghost = preset === 'cone';
    api.addSlider({ label: preset === 'pyramid' ? '底边长 b' : '半径 r', min:.6, max:2, step:.05, value:r, oninput:v=>r=v });
    if (preset !== 'sphere') api.addSlider({ label:'高 h', min:.8, max:3, step:.05, value:h, oninput:v=>h=v });
    api.loopDraw = (dt) => {
      fill = (fill + dt*0.3) % 1.25;
      const f = Math.min(1, fill);
      const v = view2d(api.canvas, {x0:-3.2, x1:3.2, y0:-.6, y1:4.2});
      v.clear();
      const { ctx } = v;
      const S = v.sx(1);
      const cx = v.px(0), base = v.py(0);
      const H3 = preset === 'sphere' ? 2*r : h;
      function ellipse(y, rad, stroke, fillCol){
        ctx.save();
        ctx.beginPath(); ctx.ellipse(cx, v.py(y), rad*S, rad*S*0.28, 0, 0, TAU);
        if (fillCol){ ctx.fillStyle = fillCol; ctx.fill(); }
        if (stroke){ ctx.strokeStyle = stroke; ctx.lineWidth = 1.4; ctx.stroke(); }
        ctx.restore();
      }
      const radAt = y => {
        if (preset === 'cylinder') return r;
        if (preset === 'cone') return r * (y / h);              // apex at bottom? draw apex up: r*(1−y/h)
        if (preset === 'sphere'){ const c = r; const d = y - c; return Math.sqrt(Math.max(0, r*r - d*d)); }
        if (preset === 'pyramid') return r * (1 - y / h) * 0.5 + r*0.0; // half-width
        return r;
      };
      // outline
      ctx.strokeStyle = 'rgba(160,190,255,.7)'; ctx.lineWidth = 2;
      if (preset === 'cylinder'){
        ctx.beginPath(); ctx.moveTo(cx - r*S, base); ctx.lineTo(cx - r*S, v.py(h)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + r*S, base); ctx.lineTo(cx + r*S, v.py(h)); ctx.stroke();
        ellipse(0, r, 'rgba(160,190,255,.7)'); ellipse(h, r, 'rgba(160,190,255,.9)');
      } else if (preset === 'cone'){
        ctx.beginPath(); ctx.moveTo(cx - r*S, base); ctx.lineTo(cx, v.py(h)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + r*S, base); ctx.lineTo(cx, v.py(h)); ctx.stroke();
        ellipse(0, r, 'rgba(160,190,255,.7)');
        if (ghost){ // ghost cylinder ×3 annotation
          ctx.save(); ctx.setLineDash([5,5]); ctx.strokeStyle = 'rgba(255,209,102,.4)';
          ctx.beginPath(); ctx.moveTo(cx - r*S, base); ctx.lineTo(cx - r*S, v.py(h)); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(cx + r*S, base); ctx.lineTo(cx + r*S, v.py(h)); ctx.stroke();
          ctx.beginPath(); ctx.ellipse(cx, v.py(h), r*S, r*S*0.28, 0, 0, TAU); ctx.stroke();
          ctx.fillStyle = 'rgba(255,209,102,.8)'; ctx.font = '13px sans-serif';
          ctx.fillText('同底等高圆柱 = 3 杯圆锥', cx + r*S + 12, v.py(h*0.8));
          ctx.restore();
        }
      } else if (preset === 'sphere'){
        ctx.beginPath(); ctx.arc(cx, v.py(r), r*S, 0, TAU); ctx.stroke();
        ellipse(r, r, 'rgba(160,190,255,.3)');
      } else { // pyramid
        const w = r*S*0.9;
        ctx.beginPath(); ctx.moveTo(cx - w, base); ctx.lineTo(cx, v.py(h)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + w, base); ctx.lineTo(cx, v.py(h)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx - w, base); ctx.lineTo(cx + w, base); ctx.stroke();
        ctx.save(); ctx.setLineDash([4,4]); ctx.strokeStyle = 'rgba(160,190,255,.4)';
        ctx.beginPath(); ctx.moveTo(cx - w, base); ctx.lineTo(cx - w*0.5, base - w*0.3); ctx.lineTo(cx + w*0.66, base - w*0.3); ctx.lineTo(cx, v.py(h)); ctx.stroke();
        ctx.lineTo(cx + w*0.66, base - w*0.3); ctx.lineTo(cx + w, base); ctx.stroke(); ctx.restore();
      }
      // stacked-disk filling animation
      const layers = 26;
      for (let i = 0; i < layers * f; i++){
        const y = (preset === 'sphere' ? 2*r : H3) * (i + .5) / layers;
        let rad = radAt(preset === 'cone' ? H3 - y : y);
        if (preset === 'cone') rad = r * (1 - y/h);
        if (rad <= 0.01) continue;
        if (preset === 'pyramid'){
          const w2 = r * (1 - y/h) * 0.9 * S;
          ctx.fillStyle = 'rgba(94,234,212,.13)';
          ctx.fillRect(cx - w2, v.py(y) - 2.5, w2*2, 5);
          ctx.strokeStyle = 'rgba(94,234,212,.35)'; ctx.strokeRect(cx - w2, v.py(y) - 2.5, w2*2, 5);
        } else {
          ellipse(y, rad, 'rgba(94,234,212,.4)', 'rgba(94,234,212,.1)');
        }
      }
      let V, formula;
      if (preset === 'sphere'){ V = 4/3*Math.PI*r**3; formula = 'V = ⁴⁄₃πr³ = ⁴⁄₃π(' + fmt(r,1) + ')³ = <b>' + fmt(V) + '</b>'; }
      else if (preset === 'cylinder'){ V = Math.PI*r*r*h; formula = 'V = πr²h = π(' + fmt(r,1) + ')²(' + fmt(h,1) + ') = <b>' + fmt(V) + '</b>'; }
      else if (preset === 'cone'){ V = Math.PI*r*r*h/3; formula = 'V = ⅓πr²h = <b>' + fmt(V) + '</b> ｜ 同尺寸圆柱 = ' + fmt(3*V); }
      else { const A = (1.8*r)*(1.8*r); V = A*h/3; formula = '底面积 A = ' + fmt(A) + ' ｜ V = ⅓Ah = <b>' + fmt(V) + '</b>'; }
      api.readout('体积像圆盘一层层堆叠而成：<br>' + formula);
    };
  };

  /* ================= triangle：三角法则 ================= */
  TYPES.triangle = function(api, opt){
    const mode = opt.mode;
    let A = 50, b = 3, c = 2.4;       // area mode: angle A between b,c
    let angA = 55, angB = 65;          // sine mode
    let sa = 2.6, sb = 2.0, angC = 70; // cosine mode
    if (mode === 'area'){
      api.addSlider({ label:'夹角 A (°)', min:10, max:170, step:1, value:A, oninput:v=>A=v });
      api.addSlider({ label:'边 b', min:1.5, max:4, step:.05, value:b, oninput:v=>b=v });
      api.addSlider({ label:'边 c', min:1.5, max:3.2, step:.05, value:c, oninput:v=>c=v });
    } else if (mode === 'sine'){
      api.addSlider({ label:'角 A (°)', min:20, max:110, step:1, value:angA, oninput:v=>angA=v });
      api.addSlider({ label:'角 B (°)', min:20, max:110, step:1, value:angB, oninput:v=>angB=v });
    } else {
      api.addSlider({ label:'边 a', min:1.2, max:3.4, step:.05, value:sa, oninput:v=>sa=v });
      api.addSlider({ label:'边 b', min:1.2, max:3.4, step:.05, value:sb, oninput:v=>sb=v });
      api.addSlider({ label:'夹角 C (°)', min:15, max:165, step:1, value:angC, oninput:v=>angC=v });
    }
    api.draw = () => {
      const v = view2d(api.canvas, {x0:-1.2, x1:5.4, y0:-1.1, y1:3.85});
      v.clear();
      const { ctx } = v;
      function tri(P, Q, Rp, fill){
        ctx.fillStyle = fill || 'rgba(94,234,212,.12)';
        ctx.strokeStyle = 'rgba(170,200,255,.85)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.moveTo(v.px(P[0]), v.py(P[1])); ctx.lineTo(v.px(Q[0]), v.py(Q[1])); ctx.lineTo(v.px(Rp[0]), v.py(Rp[1])); ctx.closePath();
        ctx.fill(); ctx.stroke();
      }
      if (mode === 'area'){
        const rad = A*Math.PI/180;
        const P = [0,0], Q = [b,0], Rp = [c*Math.cos(rad), c*Math.sin(rad)];
        tri(P, Q, Rp);
        // height dashed
        ctx.save(); ctx.setLineDash([5,5]); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(v.px(Rp[0]), v.py(Rp[1])); ctx.lineTo(v.px(Rp[0]), v.py(0)); ctx.stroke(); ctx.restore();
        v.txt('A', -0.25, -0.1, '#5eead4', 15); v.txt('b', b/2, -0.42, '#dfe7ff', 15); v.txt('c', Rp[0]/2 - 0.32, Rp[1]/2 + 0.08, '#dfe7ff', 15);
        v.txt('h = c·sin(A)', Rp[0] + 0.15, Rp[1]/2, '#ffd166', 14);
        ctx.strokeStyle = '#5eead4';
        ctx.beginPath(); ctx.arc(v.px(0), v.py(0), 24, -rad, 0); ctx.stroke();
        const area = 0.5*b*c*Math.sin(rad);
        api.readout('高 h = c·sin(A) = ' + fmt(c*Math.sin(rad)) + '<br>面积 = ½ × 底 × 高 = ½bc·sin(A) = <b style="color:#ffd166">' + fmt(area) + '</b><br>A → 90° 时面积最大（h 最长）');
      } else if (mode === 'sine'){
        const Ar = angA*Math.PI/180, Br = angB*Math.PI/180, Cr = Math.PI - Ar - Br;
        if (Cr < 0.12){ api.readout('角 A + 角 B 太大，三角形不存在！'); return; }
        const Rcirc = 1.55;
        // vertices on circumcircle
        const cx0 = 2.1, cy0 = 1.45;
        // inscribed: place via central angles (2A opposite a...)
        const tA = Math.PI/2 + 0, tB = tA + 2*Cr, tC = tB + 2*Ar;
        const P = [cx0 + Rcirc*Math.cos(tA), cy0 + Rcirc*Math.sin(tA)];
        const Q = [cx0 + Rcirc*Math.cos(tB), cy0 + Rcirc*Math.sin(tB)];
        const Rp = [cx0 + Rcirc*Math.cos(tC), cy0 + Rcirc*Math.sin(tC)];
        ctx.strokeStyle = 'rgba(255,209,102,.35)'; ctx.lineWidth = 1.5;
        ctx.setLineDash([5,5]); ctx.beginPath(); ctx.arc(v.px(cx0), v.py(cy0), v.sx(Rcirc), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        tri(P, Q, Rp);
        const a = 2*Rcirc*Math.sin(Ar), bb = 2*Rcirc*Math.sin(Br), cc = 2*Rcirc*Math.sin(Cr);
        api.readout(
          'a/sin(A) = ' + fmt(a) + '/' + fmt(Math.sin(Ar)) + ' = <b>' + fmt(a/Math.sin(Ar)) + '</b><br>' +
          'b/sin(B) = <b>' + fmt(bb/Math.sin(Br)) + '</b> ｜ c/sin(C) = <b>' + fmt(cc/Math.sin(Cr)) + '</b><br>' +
          '<span style="color:#ffd166">三个比值恒等于外接圆直径 2R = ' + fmt(2*Rcirc) + '</span>（虚线圆）'
        );
        v.txt('A', P[0]-0.1, P[1]+0.15, '#5eead4', 15); v.txt('B', Q[0]-0.28, Q[1]-0.1, '#5eead4', 15); v.txt('C', Rp[0]+0.12, Rp[1]-0.08, '#5eead4', 15);
      } else {
        const Cr = angC*Math.PI/180;
        const P = [0,0], Q = [sa,0], Rp = [sb*Math.cos(Cr), sb*Math.sin(Cr)];
        tri(P, Q, Rp);
        const cc = Math.sqrt(sa*sa + sb*sb - 2*sa*sb*Math.cos(Cr));
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(v.px(Q[0]), v.py(Q[1])); ctx.lineTo(v.px(Rp[0]), v.py(Rp[1])); ctx.stroke();
        ctx.strokeStyle = '#5eead4';
        ctx.beginPath(); ctx.arc(v.px(0), v.py(0), 24, -Cr, 0); ctx.stroke();
        v.txt('C', -0.3, 0.12, '#5eead4', 15); v.txt('a', sa/2, -0.42, '#dfe7ff', 15); v.txt('b', Rp[0]/2-0.35, Rp[1]/2+0.1, '#dfe7ff', 15);
        v.txt('c', (Q[0]+Rp[0])/2 + 0.18, (Q[1]+Rp[1])/2, '#ffd166', 16);
        const pyth = Math.sqrt(sa*sa + sb*sb);
        api.readout(
          'c² = a² + b² − 2ab·cos(C) = ' + fmt(sa*sa+sb*sb) + ' − ' + fmt(2*sa*sb*Math.cos(Cr)) + '<br>' +
          'c = <b style="color:#ffd166">' + fmt(cc) + '</b> ｜ 若 C=90°: 勾股给出 ' + fmt(pyth) + '<br>' +
          (Math.abs(angC-90)<2 ? '<b style="color:#4ade80">现在 C≈90°，修正项≈0，退化为勾股定理！</b>' : 'C ' + (angC>90?'> 90°：cos(C)<0，对边被推长':'< 90°：cos(C)>0，对边比勾股短'))
        );
      }
    };
  };

  /* ================= argand：复数平面 ================= */
  TYPES.argand = function(api, opt){
    const mode = opt.mode;
    let z = { x: 1.3, y: 0.9 };
    let r2 = 1.3, th2 = Math.PI/4, n = 4, anim = 0;
    if (mode === 'mul' || mode === 'div'){
      api.addSlider({ label:'|z₂| = r₂', min:.4, max:2, step:.05, value:r2, oninput:v=>{r2=v; anim=0;} });
      api.addSlider({ label:'θ₂ (rad)', min:-3.14, max:3.14, step:.01, value:th2, oninput:v=>{th2=v; anim=0;} });
    }
    if (mode === 'pow') api.addSlider({ label:'幂次 n', min:1, max:8, step:1, value:n, fmt:v=>v.toFixed(0), oninput:v=>{n=v; anim=0;} });
    api.dragPoint = (mx, my, v) => { const p = v.inv(mx, my); z.x = G.clamp(p.x, -4, 4); z.y = G.clamp(p.y, -3, 3); anim = 0; };
    api.loopDraw = (dt) => {
      anim = Math.min(1, anim + dt*0.8);
      const v = view2d(api.canvas, {x0:-4.4, x1:4.4, y0:-3.3, y1:3.3});
      v.clear(); v.axes({step:1});
      const { ctx } = v;
      // unit circle
      ctx.strokeStyle = 'rgba(255,209,102,.25)'; ctx.setLineDash([4,4]);
      ctx.beginPath(); ctx.arc(v.px(0), v.py(0), v.sx(1), 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      const r1 = Math.hypot(z.x, z.y), t1 = Math.atan2(z.y, z.x);
      v.arrow(0, 0, z.x, z.y, '#5eead4', 2.6, 'z' + (mode==='mul'||mode==='div'?'₁':''));
      // arg arc
      ctx.strokeStyle = 'rgba(94,234,212,.6)';
      ctx.beginPath(); ctx.arc(v.px(0), v.py(0), 30, -t1 < 0 ? -t1 : 0, -t1 < 0 ? 0 : -t1, t1 > 0); ctx.stroke();
      if (mode === 'point'){
        ctx.save(); ctx.setLineDash([4,4]); ctx.strokeStyle = 'rgba(160,190,255,.5)';
        ctx.beginPath(); ctx.moveTo(v.px(z.x), v.py(0)); ctx.lineTo(v.px(z.x), v.py(z.y)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(v.px(0), v.py(z.y)); ctx.lineTo(v.px(z.x), v.py(z.y)); ctx.stroke(); ctx.restore();
        v.txt('x = ' + fmt(z.x), z.x/2 - .3, -.35, '#8fa0c8', 13);
        v.txt('iy', z.x + .15, z.y/2, '#8fa0c8', 13);
        api.readout(
          '直角形式：z = ' + fmt(z.x) + (z.y>=0?' + ':' − ') + fmt(Math.abs(z.y)) + 'i<br>' +
          '极形式：z = ' + fmt(r1) + ' cis(' + fmt(t1) + ')<br>' +
          '|z| = √(x²+y²) = <b>' + fmt(r1) + '</b> ｜ Arg(z) = <b>' + fmt(t1) + ' rad</b> ∈ (−π, π]<br>' +
          '<span style="color:#8fa0c8">拖动箭头端点移动 z</span>'
        );
      } else if (mode === 'mul' || mode === 'div'){
        const sgn = mode === 'mul' ? 1 : -1;
        const rr = mode === 'mul' ? r1*r2 : r1/r2;
        const tt = t1 + sgn*th2;
        // z2 arrow
        v.arrow(0, 0, r2*Math.cos(th2), r2*Math.sin(th2), '#a78bfa', 2, 'z₂');
        // animated result: interpolate angle & modulus
        const ra = G.lerp(r1, rr, anim), ta = G.lerp(t1, tt, anim);
        v.arrow(0, 0, ra*Math.cos(ta), ra*Math.sin(ta), '#ffd166', 3, mode==='mul'?'z₁z₂':'z₁/z₂');
        // trail
        ctx.strokeStyle = 'rgba(255,209,102,.3)'; ctx.setLineDash([3,5]);
        ctx.beginPath();
        for (let i = 0; i <= 30; i++){
          const tt2 = G.lerp(t1, ta, i/30), rr2 = G.lerp(r1, ra, i/30);
          const X = v.px(rr2*Math.cos(tt2)), Y = v.py(rr2*Math.sin(tt2));
          i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y);
        }
        ctx.stroke(); ctx.setLineDash([]);
        api.readout(
          '模：' + fmt(r1) + (mode==='mul'?' × ':' ÷ ') + fmt(r2) + ' = <b>' + fmt(rr) + '</b>（' + (mode==='mul'?'相乘':'相除') + '）<br>' +
          '辐角：' + fmt(t1) + (sgn>0?' + ':' − ') + fmt(th2) + ' = <b>' + fmt(tt) + '</b>（' + (mode==='mul'?'相加':'相减') + '）<br>' +
          '<span style="color:#ffd166">乘除 = 旋转 + 缩放</span> · 拖动 z₁，调节滑杆看金色箭头如何旋转缩放'
        );
      } else { // pow
        const steps = Math.round(n);
        let px0 = z.x, py0 = z.y;
        for (let k = 2; k <= steps; k++){
          const rk = Math.pow(r1, k), tk = t1*k;
          const xx = rk*Math.cos(tk), yy = rk*Math.sin(tk);
          const prog = G.clamp(anim*steps - (k-1), 0, 1);
          if (prog > 0){
            const xi = G.lerp(px0, xx, prog), yi = G.lerp(py0, yy, prog);
            v.arrow(0, 0, xi, yi, k === steps ? '#ffd166' : 'rgba(167,139,250,' + (0.25 + 0.5*k/steps) + ')', k === steps ? 3 : 1.6, k === steps ? 'zⁿ' : '');
            v.dot(xi, yi, 4, '#f0abfc');
          }
          px0 = xx; py0 = yy;
        }
        const rn = Math.pow(r1, steps), tn = t1*steps;
        api.readout(
          '|z| = ' + fmt(r1) + ' → |zⁿ| = ' + fmt(r1) + '^' + steps + ' = <b>' + fmt(rn) + '</b><br>' +
          'Arg(z) = ' + fmt(t1) + ' → n·θ = <b>' + fmt(tn) + ' rad</b><br>' +
          '<span style="color:#ffd166">点沿螺旋跳跃：|z|>1 向外旋出，|z|<1 向内旋入</span> · 拖动 z 试试'
        );
      }
    };
  };

  /* ================= stats：期望与方差模拟器 ================= */
  TYPES.stats = function(api, opt){
    const mode = opt.mode;
    let a = 2, b = 3, a2 = 1, nSum = 5;
    const muX = 3.5, varX = 35/12;
    let bins = {}, count = 0;
    const resetSim = ()=>{ bins = {}; count = 0; };
    if (mode === 'linear'){
      api.addSlider({ label:'a（缩放）', min:-3, max:3, step:.5, value:a, oninput:v=>{a=v; resetSim();} });
      api.addSlider({ label:'b（平移）', min:-5, max:8, step:1, value:b, oninput:v=>{b=v; resetSim();} });
    } else if (mode === 'combo'){
      api.addSlider({ label:'a₁', min:-2, max:3, step:.5, value:a, oninput:v=>{a=v; resetSim();} });
      api.addSlider({ label:'a₂', min:-2, max:3, step:.5, value:a2, oninput:v=>{a2=v; resetSim();} });
    } else {
      api.addSlider({ label:'机器台数 n', min:1, max:20, step:1, value:nSum, fmt:v=>v.toFixed(0), oninput:v=>{nSum=v; resetSim();} });
    }
    const die = ()=> G.ri(1,6);
    api.loopDraw = () => {
      for (let k = 0; k < 60; k++){
        let val;
        if (mode === 'linear') val = a*die() + b;
        else if (mode === 'combo') val = a*die() + a2*die();
        else { val = 0; for (let i = 0; i < nSum; i++) val += die(); }
        const key = Math.round(val*2)/2;
        bins[key] = (bins[key]||0) + 1; count++;
      }
      let EY, VY, label;
      if (mode === 'linear'){ EY = a*muX + b; VY = a*a*varX; label = 'Y = aX + b'; }
      else if (mode === 'combo'){ EY = a*muX + a2*muX; VY = a*a*varX + a2*a2*varX; label = 'Y = a₁X₁ + a₂X₂'; }
      else { EY = nSum*muX; VY = nSum*varX; label = 'Y = X₁ + … + Xₙ'; }
      const sd = Math.sqrt(VY);
      const x0 = EY - Math.max(4, 4*sd), x1 = EY + Math.max(4, 4*sd);
      const v = view2d(api.canvas, {x0, x1, y0: 0, y1: 1});
      v.clear();
      const { ctx, W, H } = v;
      const maxC = Math.max(1, ...Object.values(bins));
      Object.keys(bins).forEach(k => {
        const val = parseFloat(k), c = bins[k];
        const bw = Math.max(3, v.sx(0.5) - 2);
        const hh = c/maxC * (H - 80);
        ctx.fillStyle = 'rgba(96,165,250,.55)';
        ctx.fillRect(v.px(val) - bw/2, H - 30 - hh, bw, hh);
      });
      // mean line + sd band
      ctx.fillStyle = 'rgba(255,209,102,.12)';
      ctx.fillRect(v.px(EY - sd), 20, v.px(EY + sd) - v.px(EY - sd), H - 50);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(v.px(EY), 14); ctx.lineTo(v.px(EY), H - 28); ctx.stroke();
      ctx.fillStyle = '#ffd166'; ctx.font = '600 13px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('E(Y) = ' + fmt(EY), v.px(EY), 12);
      ctx.fillStyle = 'rgba(255,209,102,.7)';
      ctx.fillText('± sd = ' + fmt(sd), v.px(EY), H - 8);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8fa0c8'; ctx.fillText('已模拟 ' + count + ' 次 · ' + label + ' · X = 骰子(1–6), μ=3.5, σ²≈2.92', 12, H - 8);
      let det;
      if (mode === 'linear') det = 'E = a·μ + b = ' + fmt(a) + '×3.5 + ' + fmt(b) + ' = <b>' + fmt(EY) + '</b><br>Var = a²·σ² = ' + fmt(a*a) + '×2.92 = <b>' + fmt(VY) + '</b>（b 不影响 Var！）';
      else if (mode === 'combo') det = 'E = a₁μ + a₂μ = <b>' + fmt(EY) + '</b><br>Var = a₁²σ² + a₂²σ² = ' + fmt(a*a) + '×2.92 + ' + fmt(a2*a2) + '×2.92 = <b>' + fmt(VY) + '</b><br><span style="color:#fb7185">负系数平方后仍为正 — 风险只增不减</span>';
      else det = 'E = nμ = ' + nSum + '×3.5 = <b>' + fmt(EY) + '</b> ｜ Var = nσ² = <b>' + fmt(VY) + '</b><br>均值按 n 长大，但宽度只按 √n = ' + fmt(Math.sqrt(nSum)) + ' 长大 → 相对越来越集中';
      api.readout(det);
    };
  };

  /* ================= ci：置信区间 / 样本均值 ================= */
  TYPES.ci = function(api, opt){
    const mode = opt.mode;
    const MU = 50, SIG = 10;
    let n = 25, z = 1.96, intervals = [], xbars = [];
    const gauss = ()=>{ let s = 0; for (let i=0;i<12;i++) s += Math.random(); return MU + SIG*(s-6); };
    api.addSlider({ label:'样本量 n', min:4, max:100, step:1, value:n, fmt:v=>v.toFixed(0), oninput:v=>{n=v; if(mode==='xbar') xbars=[];} });
    if (mode === 'ci'){
      api.addSlider({ label:'z 值', min:1, max:2.58, step:.01, value:z, oninput:v=>z=v });
      api.addButton('🎯 抽样 100 组', ()=>{
        for (let k=0;k<100;k++){
          let sum=0, sum2=0;
          for (let i=0;i<n;i++){ const x = gauss(); sum+=x; sum2+=x*x; }
          const xb = sum/n, s = Math.sqrt(Math.max(0,(sum2 - n*xb*xb)/(n-1)));
          intervals.push({ xb, half: z*s/Math.sqrt(n) });
        }
        if (intervals.length > 24) intervals = intervals.slice(-24);
        AudioSys.play('success');
      });
    }
    api.loopDraw = () => {
      if (mode === 'xbar'){
        let sum=0; for (let i=0;i<n;i++) sum += gauss();
        xbars.push(sum/n); if (xbars.length > 3000) xbars.shift();
      }
      const v = view2d(api.canvas, {x0: MU-4*SIG, x1: MU+4*SIG, y0:0, y1:1});
      v.clear();
      const { ctx, W, H } = v;
      // population curve
      v.plot(x => 0.25*Math.exp(-((x-MU)**2)/(2*SIG*SIG)) + 0.001, MU-4*SIG, MU+4*SIG, 'rgba(96,165,250,.5)', 2);
      ctx.fillStyle = 'rgba(96,165,250,.7)'; ctx.font = '12px sans-serif';
      ctx.fillText('总体分布 X（σ = 10）', v.px(MU+1.2*SIG), v.py(0.21));
      // true mean
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.setLineDash([6,4]);
      ctx.beginPath(); ctx.moveTo(v.px(MU), 6); ctx.lineTo(v.px(MU), H-6); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#ffd166'; ctx.fillText('真值 μ = 50（平时不可见！）', v.px(MU)+6, 18);
      if (mode === 'ci'){
        let hit = 0;
        intervals.forEach((iv, i) => {
          const y = 40 + i*((H-70)/24);
          const ok = Math.abs(iv.xb - MU) <= iv.half;
          if (ok) hit++;
          ctx.strokeStyle = ok ? 'rgba(74,222,128,.85)' : 'rgba(251,113,133,.95)';
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(v.px(iv.xb-iv.half), y); ctx.lineTo(v.px(iv.xb+iv.half), y); ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.fillRect(v.px(iv.xb)-1.5, y-3, 3, 6);
        });
        const conf = (1 - 2*(1 - normCdf(z)))*100;
        api.readout(
          '半宽 = z·s/√n ≈ ' + fmt(z*SIG/Math.sqrt(n),1) + '（n 越大网越窄）<br>' +
          'z = ' + fmt(z) + ' ↔ 理论置信度 ≈ <b>' + fmt(conf,1) + '%</b><br>' +
          (intervals.length ? '最近 ' + intervals.length + ' 张网中 <b style="color:#4ade80">' + intervals.filter(iv=>Math.abs(iv.xb-MU)<=iv.half).length + '</b> 张罩住了 μ' : '点按钮抽样，看绿网罩住 μ 的比例 ≈ 置信度')
        );
      } else {
        // histogram of xbars
        const bw = SIG/Math.sqrt(n)/3;
        const hb = {};
        xbars.forEach(x => { const k = Math.round(x/bw)*bw; hb[k] = (hb[k]||0)+1; });
        const maxC = Math.max(1, ...Object.values(hb));
        Object.keys(hb).forEach(k => {
          const x = parseFloat(k);
          const hh = hb[k]/maxC*(H-110);
          ctx.fillStyle = 'rgba(94,234,212,.55)';
          ctx.fillRect(v.px(x)-Math.max(2,v.sx(bw)/2), H-34-hh, Math.max(4,v.sx(bw)), hh);
        });
        ctx.fillStyle = '#5eead4';
        ctx.fillText('样本均值 X̄ 的分布（n = ' + n + '）', v.px(MU+0.5*SIG), H-44);
        api.readout(
          'E(X̄) = μ = 50（围着真值，无偏）<br>' +
          'sd(X̄) = σ/√n = 10/√' + n + ' = <b>' + fmt(SIG/Math.sqrt(n)) + '</b><br>' +
          '<span style="color:#5eead4">拉大 n，看绿色山峰瞬间收窄 — 平均消灭噪声</span>'
        );
      }
    };
    function normCdf(x){ const t = 1/(1+0.2316419*Math.abs(x)); const d = 0.3989423*Math.exp(-x*x/2);
      let p = d*t*(0.3193815+t*(-0.3565638+t*(1.781478+t*(-1.821256+t*1.330274)))); return x>0?1-p:p; }
  };

  /* ================= deriv：导数追踪器 ================= */
  const DPRESETS = {
    power:   { mk:()=>({ f:x=>x*x*x, df:x=>3*x*x, lab:'f(x) = x³', dlab:"f'(x) = 3x²", box:[-2,2,-6,6] }) },
    exp:     { a:true, mk:a=>({ f:x=>Math.exp(a*x), df:x=>a*Math.exp(a*x), lab:'f(x) = e^'+fmt(a,1)+'ˣ', dlab:"f' = "+fmt(a,1)+'e^'+fmt(a,1)+'ˣ', box:[-2,2,-1,7] }) },
    log:     { mk:()=>({ f:x=>Math.log(x), df:x=>1/x, lab:'f(x) = ln x', dlab:"f'(x) = 1/x", box:[0.05,6,-3,4] }) },
    sin:     { a:true, mk:a=>({ f:x=>Math.sin(a*x), df:x=>a*Math.cos(a*x), lab:'f = sin('+fmt(a,1)+'x)', dlab:"f' = "+fmt(a,1)+'cos('+fmt(a,1)+'x)', box:[-6.3,6.3,-3,3] }) },
    cos:     { a:true, mk:a=>({ f:x=>Math.cos(a*x), df:x=>-a*Math.sin(a*x), lab:'f = cos('+fmt(a,1)+'x)', dlab:"f' = −"+fmt(a,1)+'sin('+fmt(a,1)+'x)', box:[-6.3,6.3,-3,3] }) },
    tan:     { mk:()=>({ f:x=>Math.tan(x), df:x=>1/Math.cos(x)**2, lab:'f(x) = tan x', dlab:"f'(x) = sec²x ≥ 1", box:[-1.45,1.45,-6,9] }) },
    cot:     { mk:()=>({ f:x=>1/Math.tan(x), df:x=>-1/Math.sin(x)**2, lab:'f(x) = cot x', dlab:"f'(x) = −cosec²x", box:[0.12,3.02,-9,9] }) },
    sec:     { mk:()=>({ f:x=>1/Math.cos(x), df:x=>Math.tan(x)/Math.cos(x), lab:'f(x) = sec x', dlab:"f' = sec x · tan x", box:[-1.35,1.35,-4,8] }) },
    cosec:   { mk:()=>({ f:x=>1/Math.sin(x), df:x=>-Math.cos(x)/Math.sin(x)**2, lab:'f(x) = cosec x', dlab:"f' = −cosec x · cot x", box:[0.18,2.96,-4,9] }) },
    asin:    { mk:()=>({ f:x=>Math.asin(x), df:x=>1/Math.sqrt(1-x*x), lab:'f(x) = sin⁻¹x', dlab:"f' = 1/√(1−x²)", box:[-0.995,0.995,-2.2,4.5] }) },
    acos:    { mk:()=>({ f:x=>Math.acos(x), df:x=>-1/Math.sqrt(1-x*x), lab:'f(x) = cos⁻¹x', dlab:"f' = −1/√(1−x²)", box:[-0.995,0.995,-4.5,3.6] }) },
    atan:    { mk:()=>({ f:x=>Math.atan(x), df:x=>1/(1+x*x), lab:'f(x) = tan⁻¹x', dlab:"f' = 1/(1+x²)", box:[-4,4,-2.2,2.2] }) },
    linpow:  { mk:()=>({ f:x=>Math.pow(2*x+1,3)/6, df:x=>Math.pow(2*x+1,2), lab:'F(x) = (2x+1)³/(2·3)', dlab:"F' = (2x+1)²  ← 验证线性幂晶", box:[-1.6,0.9,-3,5] }) },
    linrecip:{ mk:()=>({ f:x=>Math.log(Math.abs(2*x+1))/2, df:x=>1/(2*x+1), lab:'F(x) = ½ln|2x+1|', dlab:"F' = 1/(2x+1)", box:[-2.4,1.6,-4,4] }) },
    product: { mk:()=>({ f:x=>x*Math.sin(x), df:x=>Math.sin(x)+x*Math.cos(x), lab:'f = x·sin x', dlab:"f' = sin x + x·cos x", box:[-6.3,6.3,-6,6] }) },
    quotient:{ mk:()=>({ f:x=>x/Math.exp(x), df:x=>(1-x)*Math.exp(-x), lab:'f = x/eˣ', dlab:"f' = (1−x)e⁻ˣ", box:[-1.2,4.5,-2,2] }) },
    chain:   { mk:()=>({ f:x=>Math.sin(x*x), df:x=>2*x*Math.cos(x*x), lab:'f = sin(x²)', dlab:"f' = 2x·cos(x²)", box:[-3,3,-3,3] }) }
  };
  TYPES.deriv = function(api, opt){
    const P = DPRESETS[opt.preset] || DPRESETS.power;
    let a = 1, auto = true, xc = 0, t = 0;
    if (P.a) api.addSlider({ label:'参数 a', min:.5, max:2.5, step:.1, value:a, oninput:v=>a=v });
    api.addButton('⏯ 暂停/播放', ()=> auto = !auto);
    api.loopDraw = (dt) => {
      const cfg = P.mk(a);
      const [x0, x1, y0, y1] = cfg.box;
      if (auto){ t += dt*0.22; xc = x0 + ( (t % 1) ) * (x1 - x0); }
      const v = view2d(api.canvas, {x0, x1, y0, y1});
      v.clear(); v.axes({step: Math.max(1, Math.round((x1-x0)/8)), stepY: Math.max(1, Math.round((y1-y0)/8))});
      const { ctx } = v;
      // derivative trace up to xc
      v.plot(cfg.df, x0, x1, 'rgba(255,209,102,.18)', 2);
      v.plot(cfg.df, x0, xc, '#ffd166', 2.4);
      // function
      v.plot(cfg.f, x0, x1, '#5eead4', 2.6);
      const fx = cfg.f(xc), dfx = cfg.df(xc);
      if (isFinite(fx) && isFinite(dfx)){
        // tangent line
        const L = (x1-x0)/7;
        ctx.save(); ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2.4; ctx.shadowColor = '#f472b6'; ctx.shadowBlur = 7;
        ctx.beginPath(); ctx.moveTo(v.px(xc-L), v.py(fx - dfx*L)); ctx.lineTo(v.px(xc+L), v.py(fx + dfx*L)); ctx.stroke(); ctx.restore();
        v.dot(xc, fx, 6, '#f0f4ff', true);
        v.dot(xc, dfx, 5, '#ffd166', true);
        ctx.save(); ctx.setLineDash([3,4]); ctx.strokeStyle = 'rgba(255,209,102,.4)';
        ctx.beginPath(); ctx.moveTo(v.px(xc), v.py(fx)); ctx.lineTo(v.px(xc), v.py(dfx)); ctx.stroke(); ctx.restore();
      }
      api.readout(
        '<span style="color:#5eead4">' + cfg.lab + '</span> ｜ <span style="color:#ffd166">' + cfg.dlab + '</span><br>' +
        'x = ' + fmt(xc) + ' 处：切线斜率 = <b style="color:#f472b6">' + (isFinite(dfx)?fmt(dfx):'∞') + '</b><br>' +
        '<span style="color:#8fa0c8">粉色切线的斜率，正是金色曲线的高度 — 这就是导数</span>'
      );
    };
  };

  /* ================= parts：分部积分矩形图 ================= */
  TYPES.parts = function(api){
    let t = 0.6;
    api.addSlider({ label:'参数 t（沿曲线移动）', min:.05, max:1, step:.01, value:t, oninput:v=>t=v });
    const u = s => 0.3 + 1.7*s, vv = s => 0.25 + 1.55*s*s;
    api.draw = () => {
      const v = view2d(api.canvas, {x0:-0.35, x1:2.5, y0:-0.3, y1:2.2});
      v.clear(); v.axes({step:.5});
      const { ctx } = v;
      const u1 = u(t), v1 = vv(t), u0 = u(0.05), v0 = vv(0.05);
      // region under curve toward u-axis: ∫ v du (gold)
      ctx.fillStyle = 'rgba(255,209,102,.3)';
      ctx.beginPath(); ctx.moveTo(v.px(u0), v.py(0));
      for (let i = 0; i <= 40; i++){ const s = 0.05 + (t-0.05)*i/40; ctx.lineTo(v.px(u(s)), v.py(vv(s))); }
      ctx.lineTo(v.px(u1), v.py(0)); ctx.closePath(); ctx.fill();
      // region toward v-axis: ∫ u dv (cyan)
      ctx.fillStyle = 'rgba(94,234,212,.28)';
      ctx.beginPath(); ctx.moveTo(v.px(0), v.py(v0));
      for (let i = 0; i <= 40; i++){ const s = 0.05 + (t-0.05)*i/40; ctx.lineTo(v.px(u(s)), v.py(vv(s))); }
      ctx.lineTo(v.px(0), v.py(v1)); ctx.closePath(); ctx.fill();
      // small rect uv0 corner
      ctx.fillStyle = 'rgba(167,139,250,.25)';
      ctx.fillRect(v.px(0), v.py(v0), v.px(u0)-v.px(0), v.py(0)-v.py(v0));
      // curve
      ctx.strokeStyle = '#f0f4ff'; ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 60; i++){ const s = 0.05 + 0.95*i/60; const X = v.px(u(s)), Y = v.py(vv(s)); i?ctx.lineTo(X,Y):ctx.moveTo(X,Y); }
      ctx.stroke();
      // big rectangle outline
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.setLineDash([6,4]); ctx.lineWidth = 1.6;
      ctx.strokeRect(v.px(0), v.py(v1), v.px(u1)-v.px(0), v.py(0)-v.py(v1));
      ctx.setLineDash([]);
      v.dot(u1, v1, 6, '#ffd166', true);
      v.txt('u', 2.32, 0.08, '#8fa0c8', 15); v.txt('v', 0.06, 2.05, '#8fa0c8', 15);
      v.txt('∫u dv', u1*0.32, v1*0.75, '#5eead4', 16);
      v.txt('∫v du', u1*0.62, v1*0.28, '#ffd166', 16);
      api.readout(
        '虚线大矩形面积 = u·v = ' + fmt(u1*v1) + '<br>' +
        '<span style="color:#5eead4">青色 ∫u dv</span> + <span style="color:#ffd166">金色 ∫v du</span> +（角落小块）= 大矩形<br>' +
        '移项即得 <b>∫u dv = uv − ∫v du</b> — 两块面积互补，难积的换成好积的'
      );
    };
  };

  /* ================= euler：欧拉法盲径 ================= */
  TYPES.euler = function(api){
    let h = 0.25;
    api.addSlider({ label:'步长 h', min:.05, max:.5, step:.05, value:h, oninput:v=>h=v });
    const f = (x,y) => x + y;                       // dy/dx
    const exact = x => 2*Math.exp(x) - x - 1;        // y(0)=1
    api.draw = () => {
      const v = view2d(api.canvas, {x0:-0.15, x1:2.1, y0:-0.4, y1:13});
      v.clear(); v.axes({step:.5, stepY:2});
      const { ctx } = v;
      // slope field
      ctx.strokeStyle = 'rgba(140,170,255,.28)'; ctx.lineWidth = 1.2;
      for (let x = 0; x <= 2.01; x += 0.2){
        for (let y = 0; y <= 13; y += 1.1){
          const sl = f(x,y), ang = Math.atan(sl * (v.py(0)-v.py(1)) / (v.px(1)-v.px(0)));
          const X = v.px(x), Y = v.py(y), L = 7;
          ctx.beginPath(); ctx.moveTo(X - L*Math.cos(ang), Y - L*Math.sin(ang)); ctx.lineTo(X + L*Math.cos(ang), Y + L*Math.sin(ang)); ctx.stroke();
        }
      }
      v.plot(exact, 0, 2, '#ffd166', 2.6);
      // Euler polyline
      let x = 0, y = 1;
      ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 2.4; ctx.shadowColor = '#5eead4'; ctx.shadowBlur = 6;
      ctx.beginPath(); ctx.moveTo(v.px(x), v.py(y));
      const pts = [[x,y]];
      while (x < 2 - 1e-9){
        y = y + h * f(x, y); x = Math.min(2, x + h);
        ctx.lineTo(v.px(x), v.py(y)); pts.push([x,y]);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
      pts.forEach(p => v.dot(p[0], p[1], 3.5, '#5eead4'));
      const err = Math.abs(exact(2) - y);
      v.txt('精确解', 1.55, exact(1.62), '#ffd166', 14);
      v.txt('欧拉折线', 1.2, 3.6, '#5eead4', 14);
      api.readout(
        'dy/dx = x + y，从 (0, 1) 出发走到 x = 2<br>' +
        '步数 = ' + Math.ceil(2/h) + ' ｜ 欧拉终值 y ≈ <b>' + fmt(y) + '</b> ｜ 精确值 = ' + fmt(exact(2)) + '<br>' +
        '误差 = <b style="color:' + (err < 0.8 ? '#4ade80' : '#fb7185') + '">' + fmt(err) + '</b> — 调小 h，看折线贴上金色真解'
      );
    };
  };

  /* ================= arc：弧长 = 里程表 ================= */
  TYPES.arc = function(api){
    let T = 0, auto = true;
    api.addButton('⏯ 暂停/播放', ()=> auto = !auto);
    const X = t => t + 0.6*Math.sin(t*1.4), Y = t => 1.1*Math.sin(t) + 0.3*Math.sin(2.3*t);
    const dX = t => 1 + 0.84*Math.cos(t*1.4), dY = t => 1.1*Math.cos(t) + 0.69*Math.cos(2.3*t);
    const TMAX = 5.5;
    api.loopDraw = (dt) => {
      if (auto) T = (T + dt*0.55) % TMAX;
      const v = view2d(api.canvas, {x0:-0.8, x1:7.4, y0:-2.6, y1:2.6});
      v.clear(); v.axes({step:1});
      const { ctx } = v;
      // path
      ctx.strokeStyle = 'rgba(160,190,255,.35)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 200; i++){ const t = TMAX*i/200; const px = v.px(X(t)), py = v.py(Y(t)); i?ctx.lineTo(px,py):ctx.moveTo(px,py); }
      ctx.stroke();
      // traveled part + odometer
      let L = 0;
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.moveTo(v.px(X(0)), v.py(Y(0)));
      const N = 300;
      for (let i = 1; i <= N; i++){
        const t = T*i/N, tp = T*(i-1)/N;
        L += Math.hypot(X(t)-X(tp), Y(t)-Y(tp));
        ctx.lineTo(v.px(X(t)), v.py(Y(t)));
      }
      ctx.stroke(); ctx.shadowBlur = 0;
      const sp = Math.hypot(dX(T), dY(T));
      // velocity components
      v.arrow(X(T), Y(T), X(T)+dX(T)*.5, Y(T), 'rgba(96,165,250,.9)', 2, 'dx/dt');
      v.arrow(X(T), Y(T), X(T), Y(T)+dY(T)*.5, 'rgba(244,114,182,.9)', 2, 'dy/dt');
      v.arrow(X(T), Y(T), X(T)+dX(T)*.5, Y(T)+dY(T)*.5, '#5eead4', 2.8, '速度');
      v.dot(X(T), Y(T), 6, '#fff', true);
      api.readout(
        '速率 = √(ẋ² + ẏ²) = √(' + fmt(dX(T)) + '² + ' + fmt(dY(T)) + '²) = <b style="color:#5eead4">' + fmt(sp) + '</b><br>' +
        '里程表（金色弧长）L = ∫速率 dt = <b style="color:#ffd166">' + fmt(L) + '</b><br>' +
        '<span style="color:#8fa0c8">弧长公式 = 「把速率累积成里程」— 勾股 + 积分而已</span>'
      );
    };
  };

  /* ================= surface：旋转曲面 ================= */
  TYPES.surface = function(api, opt){
    let xc = 1.2, spin = 0;
    api.addSlider({ label: '高亮位置', min:.2, max:2.8, step:.02, value:xc, oninput:v=>xc=v });
    const f = x => 0.55 + 0.32*Math.sin(x*1.9);
    const df = x => 0.608*Math.cos(x*1.9);
    api.loopDraw = (dt) => {
      spin += dt;
      const v = view2d(api.canvas, {x0:-0.6, x1:3.6, y0:-1.45, y1:1.45});
      v.clear();
      const { ctx } = v;
      const alongX = opt.axis === 'x';
      // axis line
      ctx.strokeStyle = 'rgba(190,210,255,.5)'; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(v.px(-0.5), v.py(0)); ctx.lineTo(v.px(3.5), v.py(0)); ctx.stroke();
      v.txt(alongX ? 'x 轴（旋转轴）' : 'y 轴（旋转轴，横放显示）', 2.45, -1.3, '#8fa0c8', 12.5);
      // bands
      for (let x = 0.2; x < 2.9; x += 0.1){
        const r = f(x);
        const hl = Math.abs(x - xc) < 0.05;
        ctx.save();
        ctx.strokeStyle = hl ? '#ffd166' : 'rgba(94,234,212,' + (0.18 + 0.12*Math.sin(x*3 + spin)) + ')';
        ctx.lineWidth = hl ? 3 : 1.3;
        if (hl){ ctx.shadowColor = '#ffd166'; ctx.shadowBlur = 10; }
        ctx.beginPath(); ctx.ellipse(v.px(x), v.py(0), v.sx(0.16)*0.55, v.sx(r), 0, 0, TAU); ctx.stroke();
        ctx.restore();
      }
      // profile curve
      v.plot(f, 0.2, 2.85, '#f0f4ff', 2.4);
      v.plot(x => -f(x), 0.2, 2.85, 'rgba(240,244,255,.35)', 1.6);
      const r = f(xc), ds = Math.sqrt(1 + df(xc)**2);
      // numeric total area
      let S = 0; for (let i=0;i<300;i++){ const x = 0.2 + 2.65*i/300; S += 2*Math.PI*f(x)*Math.sqrt(1+df(x)**2)*(2.65/300); }
      api.readout(
        (opt.param ? '参数版：ds = √(ẋ²+ẏ²)dt，思想完全相同<br>' : '') +
        '金色腰带：半径 ' + (alongX?'y':'x') + ' = ' + fmt(r) + ' → 周长 2π×' + fmt(r) + ' = ' + fmt(TAU*r) + '<br>' +
        '腰带宽 = 弧微元 ds = √(1+斜率²) dx = ' + fmt(ds) + ' dx<br>' +
        '总面积 S = ∫ 周长 × ds ≈ <b style="color:#ffd166">' + fmt(S) + '</b>'
      );
    };
  };

  /* ================= kin：运动学 v-t 实验室 ================= */
  TYPES.kin = function(api, opt){
    const mode = opt.mode;
    let u = 4, a = 2, T = 4, tc = 0, auto = true;
    api.addSlider({ label:'初速 u', min:-5, max:10, step:.5, value:u, oninput:v=>u=v });
    api.addSlider({ label:'加速度 a', min:-5, max:5, step:.25, value:a, oninput:v=>a=v });
    api.addButton('⏯ 暂停/播放', ()=> auto = !auto);
    api.loopDraw = (dt) => {
      if (auto) tc = (tc + dt*0.8) % T;
      const vAt = t => u + a*t, sAt = t => u*t + 0.5*a*t*t;
      const vmax = Math.max(12, Math.abs(u) + Math.abs(a)*T + 2);
      const v = view2d(api.canvas, {x0:-0.5, x1:T+0.6, y0:-vmax*0.55, y1:vmax});
      v.clear(); v.axes({step:1, stepY:4});
      const { ctx, H, W } = v;
      // area under v-t up to tc
      ctx.fillStyle = 'rgba(94,234,212,.18)';
      ctx.beginPath(); ctx.moveTo(v.px(0), v.py(0));
      for (let i=0;i<=60;i++){ const t = tc*i/60; ctx.lineTo(v.px(t), v.py(vAt(t))); }
      ctx.lineTo(v.px(tc), v.py(0)); ctx.closePath(); ctx.fill();
      if (mode === 'sut'){
        // rectangle ut + triangle
        ctx.fillStyle = 'rgba(96,165,250,.25)';
        ctx.fillRect(v.px(0), v.py(Math.min(0,u)), v.px(tc)-v.px(0), Math.abs(v.py(0)-v.py(u)));
        ctx.fillStyle = 'rgba(244,114,182,.25)';
        ctx.beginPath(); ctx.moveTo(v.px(0), v.py(u)); ctx.lineTo(v.px(tc), v.py(u)); ctx.lineTo(v.px(tc), v.py(vAt(tc))); ctx.closePath(); ctx.fill();
        v.txt('ut', tc/2, u/2, '#60a5fa', 15);
        v.txt('½at²', tc*0.78, u + a*tc*0.45, '#f472b6', 15);
      }
      if (mode === 'avg'){
        const mid = (u + vAt(tc))/2;
        ctx.save(); ctx.setLineDash([6,4]); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(v.px(0), v.py(mid)); ctx.lineTo(v.px(tc), v.py(mid)); ctx.stroke(); ctx.restore();
        v.txt('平均速度 ½(u+v)', tc*0.3, mid + 0.8, '#ffd166', 13.5);
      }
      // v-t line
      v.plot(vAt, 0, T, '#5eead4', 2.8);
      v.dot(tc, vAt(tc), 6, '#fff', true);
      v.txt('v', -0.38, vmax*0.9, '#8fa0c8', 15); v.txt('t', T+0.3, -1.5, '#8fa0c8', 15);
      // moving rocket strip at top
      const sNow = sAt(tc), sMax = Math.max(Math.abs(sAt(T)), 10);
      const rx = 30 + (W-70) * G.clamp(sNow/sMax, -1, 1) * 0.5 + (W-70)*0.25;
      ctx.font = '22px sans-serif'; ctx.fillText('🚀', rx, 30);
      ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(20, 36); ctx.lineTo(W-20, 36); ctx.stroke();
      const msgs = {
        accel: 'v-t 图斜率 = a = ' + fmt(a) + ' ｜ 曲线下面积 = 位移 s = ' + fmt(sAt(tc)) + '<br>a 同时也是 dv/dt、v·dv/dx、d(½v²)/dx — 四副面孔',
        vuat:  'v = u + at = ' + fmt(u) + ' + ' + fmt(a) + '×' + fmt(tc) + ' = <b>' + fmt(vAt(tc)) + '</b><br>直线：截距 u，斜率 a — 公式即图像',
        sut:   's = ut + ½at² = <span style="color:#60a5fa">' + fmt(u*tc) + '</span> + <span style="color:#f472b6">' + fmt(0.5*a*tc*tc) + '</span> = <b>' + fmt(sAt(tc)) + '</b><br>蓝色矩形 + 粉色三角形 = 总面积 = 位移',
        v2:    'v² − u² = ' + fmt(vAt(tc)**2 - u*u) + ' ｜ 2as = ' + fmt(2*a*sAt(tc)) + ' — 恒相等！<br>消去了 t：只关心「经过多远」时用它',
        avg:   's = ½(u+v)t = ½(' + fmt(u) + '+' + fmt(vAt(tc)) + ')×' + fmt(tc) + ' = <b>' + fmt(sAt(tc)) + '</b><br>梯形面积 = 平均速度 × 时间'
      };
      api.readout(msgs[mode] || msgs.accel);
    };
  };

  /* ================= vecpath：矢量轨迹 ================= */
  TYPES.vecpath = function(api, opt){
    let T = 0, auto = true;
    api.addButton('⏯ 暂停/播放', ()=> auto = !auto);
    const X = t => 2.3*Math.cos(t), Y = t => 1.4*Math.sin(t);
    const dX = t => -2.3*Math.sin(t), dY = t => 1.4*Math.cos(t);
    api.loopDraw = (dt) => {
      if (auto) T += dt*0.6;
      const v = view2d(api.canvas, {x0:-3.6, x1:3.6, y0:-2.7, y1:2.7});
      v.clear(); v.axes({step:1});
      const { ctx } = v;
      ctx.strokeStyle = 'rgba(160,190,255,.3)'; ctx.lineWidth = 1.6; ctx.setLineDash([4,5]);
      ctx.beginPath();
      for (let i=0;i<=120;i++){ const t = TAU*i/120; i?ctx.lineTo(v.px(X(t)), v.py(Y(t))):ctx.moveTo(v.px(X(t)), v.py(Y(t))); }
      ctx.stroke(); ctx.setLineDash([]);
      const x = X(T), y = Y(T), r = Math.hypot(x, y);
      v.arrow(0, 0, x, y, '#5eead4', 2.8, 'r(t)');
      if (opt.mode === 'mag'){
        ctx.save(); ctx.setLineDash([4,4]); ctx.strokeStyle = 'rgba(255,209,102,.7)';
        ctx.beginPath(); ctx.moveTo(v.px(x), v.py(0)); ctx.lineTo(v.px(x), v.py(y)); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(v.px(0), v.py(0)); ctx.lineTo(v.px(x), v.py(0)); ctx.stroke(); ctx.restore();
        v.txt('x = ' + fmt(x), x/2-.3, -.32, '#ffd166', 13);
        v.txt('y = ' + fmt(y), x+.12, y/2, '#ffd166', 13);
      }
      if (opt.mode === 'vel' || opt.mode === 'pos'){
        v.arrow(x, y, x + dX(T)*.45, y + dY(T)*.45, '#ffd166', 2.6, 'ṙ(t)');
      }
      v.dot(x, y, 6, '#fff', true);
      api.readout(
        'r(t) = ' + fmt(x) + ' i + ' + fmt(y) + ' j（椭圆轨道）<br>' +
        '|r| = √(' + fmt(x*x) + ' + ' + fmt(y*y) + ') = <b>' + fmt(r) + '</b><br>' +
        (opt.mode === 'vel' ? '<span style="color:#ffd166">ṙ = ' + fmt(dX(T)) + ' i + ' + fmt(dY(T)) + ' j — 永远切着轨迹</span>' :
         opt.mode === 'mag' ? '<span style="color:#ffd166">两段虚线 + 箭头 = 勾股三角形</span>' :
         '<span style="color:#8fa0c8">青色 = 位置（原点出发）；金色 = 速度（切线方向）</span>')
      );
    };
  };

  /* ================= dot：点积 ================= */
  TYPES.dot = function(api){
    let A = { x: 2.4, y: 0.7 }, B = { x: 1.2, y: 1.9 };
    api.dragPoint = (mx, my, v) => {
      const p = v.inv(mx, my);
      const dA = Math.hypot(p.x - A.x, p.y - A.y), dB = Math.hypot(p.x - B.x, p.y - B.y);
      const t = dA < dB ? A : B;
      t.x = G.clamp(p.x, -3.4, 3.4); t.y = G.clamp(p.y, -2.4, 2.4);
    };
    api.draw = () => {
      const v = view2d(api.canvas, {x0:-3.8, x1:3.8, y0:-2.8, y1:2.8});
      v.clear(); v.axes({step:1});
      const { ctx } = v;
      const mA = Math.hypot(A.x,A.y), mB = Math.hypot(B.x,B.y);
      const dotv = A.x*B.x + A.y*B.y;
      const cosT = dotv/(mA*mB), th = Math.acos(G.clamp(cosT,-1,1));
      // projection of A onto B
      const k = dotv/(mB*mB);
      const px2 = k*B.x, py2 = k*B.y;
      ctx.save(); ctx.setLineDash([4,4]); ctx.strokeStyle = 'rgba(255,209,102,.6)';
      ctx.beginPath(); ctx.moveTo(v.px(A.x), v.py(A.y)); ctx.lineTo(v.px(px2), v.py(py2)); ctx.stroke(); ctx.restore();
      ctx.save(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4; ctx.shadowColor='#ffd166'; ctx.shadowBlur=8;
      ctx.beginPath(); ctx.moveTo(v.px(0), v.py(0)); ctx.lineTo(v.px(px2), v.py(py2)); ctx.stroke(); ctx.restore();
      v.arrow(0,0,A.x,A.y,'#5eead4',2.8,'r₁');
      v.arrow(0,0,B.x,B.y,'#a78bfa',2.8,'r₂');
      // angle arc
      const a1 = Math.atan2(A.y,A.x), a2 = Math.atan2(B.y,B.x);
      ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(v.px(0), v.py(0), 28, -a1, -a2, ((a2-a1+TAU)%TAU) < Math.PI); ctx.stroke();
      const col = dotv > 0.2 ? '#4ade80' : dotv < -0.2 ? '#fb7185' : '#f0f4ff';
      api.readout(
        '代数：x₁x₂ + y₁y₂ = ' + fmt(A.x*B.x) + ' + ' + fmt(A.y*B.y) + ' = <b style="color:' + col + '">' + fmt(dotv) + '</b><br>' +
        '几何：|r₁||r₂|cos(θ) = ' + fmt(mA) + '×' + fmt(mB) + '×' + fmt(cosT) + ' = <b style="color:' + col + '">' + fmt(mA*mB*cosT) + '</b> ✓ 两边恒等<br>' +
        'θ = ' + fmt(th*180/Math.PI,1) + '° ｜ <span style="color:#ffd166">金色影子（投影）× |r₂| = 点积</span>' +
        (Math.abs(dotv) < 0.2 ? ' ｜ <b style="color:#fff">接近垂直！点积 ≈ 0</b>' : '')
      );
    };
  };

  /* ================= cross：叉积 ================= */
  TYPES.cross = function(api){
    let ax = 2, ay = 0.4, bx = 0.5, by = 2;
    api.addSlider({ label:'a 的 x 分量', min:-3, max:3, step:.1, value:ax, oninput:v=>ax=v });
    api.addSlider({ label:'a 的 y 分量', min:-3, max:3, step:.1, value:ay, oninput:v=>ay=v });
    api.addSlider({ label:'b 的 x 分量', min:-3, max:3, step:.1, value:bx, oninput:v=>bx=v });
    api.addSlider({ label:'b 的 y 分量', min:-3, max:3, step:.1, value:by, oninput:v=>by=v });
    api.draw = () => {
      const { ctx, W, H } = G.fitCanvas(api.canvas);
      ctx.clearRect(0,0,W,H);
      const p = iso(40, W/2, H/2 + 40);
      isoGrid(ctx, p, 3);
      // axes
      isoArrow(ctx, p, [0,0,0], [3.6,0,0], 'rgba(160,190,255,.5)', 1.5, 'x');
      isoArrow(ctx, p, [0,0,0], [0,3.6,0], 'rgba(160,190,255,.5)', 1.5, 'y');
      isoArrow(ctx, p, [0,0,0], [0,0,3.4], 'rgba(160,190,255,.5)', 1.5, 'z');
      const cz = ax*by - ay*bx;
      // parallelogram
      const P0 = p(0,0,0), PA = p(ax,ay,0), PB = p(bx,by,0), PAB = p(ax+bx, ay+by, 0);
      ctx.fillStyle = cz >= 0 ? 'rgba(94,234,212,.16)' : 'rgba(251,113,133,.16)';
      ctx.beginPath(); ctx.moveTo(P0.X,P0.Y); ctx.lineTo(PA.X,PA.Y); ctx.lineTo(PAB.X,PAB.Y); ctx.lineTo(PB.X,PB.Y); ctx.closePath(); ctx.fill();
      isoArrow(ctx, p, [0,0,0], [ax,ay,0], '#5eead4', 2.8, 'r₁');
      isoArrow(ctx, p, [0,0,0], [bx,by,0], '#a78bfa', 2.8, 'r₂');
      if (Math.abs(cz) > 0.05) isoArrow(ctx, p, [0,0,0], [0,0,G.clamp(cz,-3.2,3.2)], '#ffd166', 3.2, 'r₁×r₂');
      api.readout(
        '两矢量都在 xy 平面（z = 0），行列式只剩 k 分量：<br>' +
        'x₁y₂ − y₁x₂ = ' + fmt(ax) + '×' + fmt(by) + ' − ' + fmt(ay) + '×' + fmt(bx) + ' = <b style="color:#ffd166">' + fmt(cz) + '</b><br>' +
        '金色箭头⊥两者（右手定则定上下），长度 = 平行四边形面积 = <b>' + fmt(Math.abs(cz)) + '</b>' +
        (Math.abs(cz) < 0.05 ? '<br><b style="color:#fb7185">叉积 ≈ 0：两矢量平行！</b>' : '')
      );
    };
  };

  /* ================= line3：空间直线 ================= */
  TYPES.line3 = function(api, opt){
    let t = 1;
    api.addSlider({ label:'参数 t', min:-2.5, max:2.5, step:.05, value:t, oninput:v=>t=v });
    const r1 = [0.5, -0.5, 1], r2 = [0.8, 0.9, 0.4];
    api.draw = () => {
      const { ctx, W, H } = G.fitCanvas(api.canvas);
      ctx.clearRect(0,0,W,H);
      const p = iso(42, W/2 - 10, H/2 + 60);
      isoGrid(ctx, p, 3);
      isoArrow(ctx, p, [0,0,0], [3.4,0,0], 'rgba(160,190,255,.45)', 1.4, 'x');
      isoArrow(ctx, p, [0,0,0], [0,3.4,0], 'rgba(160,190,255,.45)', 1.4, 'y');
      isoArrow(ctx, p, [0,0,0], [0,0,3.2], 'rgba(160,190,255,.45)', 1.4, 'z');
      const at = s => [r1[0]+s*r2[0], r1[1]+s*r2[1], r1[2]+s*r2[2]];
      isoLine(ctx, p, at(-3), at(3), 'rgba(255,209,102,.5)', 2, [6,5]);
      isoArrow(ctx, p, [0,0,0], r1, '#5eead4', 2.6, 'r₁ 锚点');
      const P = at(t);
      isoArrow(ctx, p, r1, P, '#a78bfa', 2.6, 't·r₂');
      const pt = p(P[0], P[1], P[2]);
      ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor='#ffd166'; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(pt.X, pt.Y, 6, 0, TAU); ctx.fill(); ctx.restore();
      // drop line to ground
      isoLine(ctx, p, P, [P[0],P[1],0], 'rgba(255,255,255,.2)', 1, [3,4]);
      const eq = opt.mode === 'param'
        ? 'x = 0.5 + 0.8t = <b>' + fmt(P[0]) + '</b><br>y = −0.5 + 0.9t = <b>' + fmt(P[1]) + '</b><br>z = 1 + 0.4t = <b>' + fmt(P[2]) + '</b>'
        : 'r(t) = r₁ + t·r₂ = (0.5, −0.5, 1) + ' + fmt(t) + '·(0.8, 0.9, 0.4)<br>= (<b>' + fmt(P[0]) + ', ' + fmt(P[1]) + ', ' + fmt(P[2]) + '</b>)';
      api.readout(eq + '<br><span style="color:#8fa0c8">拖动 t：锚点不动，沿方向矢量滑行 — t 像时间</span>');
    };
  };

  /* ================= plane3：空间平面 ================= */
  TYPES.plane3 = function(api, opt){
    let s = 0.6, t = 0.6;
    api.addSlider({ label:'参数 s', min:-1.5, max:1.5, step:.05, value:s, oninput:v=>s=v });
    api.addSlider({ label:'参数 t', min:-1.5, max:1.5, step:.05, value:t, oninput:v=>t=v });
    const r0 = [0.4, 0.4, 1.1], rA = [1.1, 0.2, 0.25], rB = [0.15, 1.05, 0.35];
    const n = [ rA[1]*rB[2]-rA[2]*rB[1], rA[2]*rB[0]-rA[0]*rB[2], rA[0]*rB[1]-rA[1]*rB[0] ];
    const d = n[0]*r0[0] + n[1]*r0[1] + n[2]*r0[2];
    api.draw = () => {
      const { ctx, W, H } = G.fitCanvas(api.canvas);
      ctx.clearRect(0,0,W,H);
      const p = iso(40, W/2 - 10, H/2 + 55);
      isoGrid(ctx, p, 3);
      const at = (ss, tt) => [r0[0]+ss*rA[0]+tt*rB[0], r0[1]+ss*rA[1]+tt*rB[1], r0[2]+ss*rA[2]+tt*rB[2]];
      // plane mesh
      ctx.strokeStyle = 'rgba(167,139,250,.3)';
      for (let i = -1.5; i <= 1.51; i += 0.5){
        const A = at(i,-1.5), B = at(i,1.5), C = at(-1.5,i), D = at(1.5,i);
        isoLine(ctx, p, A, B, 'rgba(167,139,250,.3)');
        isoLine(ctx, p, C, D, 'rgba(167,139,250,.3)');
      }
      isoArrow(ctx, p, [0,0,0], r0, '#5eead4', 2.4, 'r₀');
      isoArrow(ctx, p, r0, [r0[0]+s*rA[0], r0[1]+s*rA[1], r0[2]+s*rA[2]], '#60a5fa', 2.2, 's·r₁');
      const mid = [r0[0]+s*rA[0], r0[1]+s*rA[1], r0[2]+s*rA[2]];
      const P = at(s, t);
      isoArrow(ctx, p, mid, P, '#f472b6', 2.2, 't·r₂');
      const pt = p(P[0],P[1],P[2]);
      ctx.save(); ctx.fillStyle = '#fff'; ctx.shadowColor='#ffd166'; ctx.shadowBlur=14;
      ctx.beginPath(); ctx.arc(pt.X, pt.Y, 6, 0, TAU); ctx.fill(); ctx.restore();
      if (opt.mode === 'cart'){
        const nn = Math.hypot(n[0],n[1],n[2]);
        isoArrow(ctx, p, r0, [r0[0]+n[0]/nn*1.4, r0[1]+n[1]/nn*1.4, r0[2]+n[2]/nn*1.4], '#ffd166', 3, 'n = r₁×r₂');
      }
      const chk = n[0]*P[0]+n[1]*P[1]+n[2]*P[2];
      const eq = opt.mode === 'cart'
        ? '法向量 n = r₁×r₂ = (' + fmt(n[0]) + ', ' + fmt(n[1]) + ', ' + fmt(n[2]) + ')<br>平面方程：' + fmt(n[0]) + 'x + ' + fmt(n[1]) + 'y + ' + fmt(n[2]) + 'z = ' + fmt(d) + '<br>当前点代入 = ' + fmt(chk) + ' ✓ 恒等于 d，无论 s,t 怎么动！'
        : opt.mode === 'param'
        ? 'x = ' + fmt(P[0]) + '，y = ' + fmt(P[1]) + '，z = ' + fmt(P[2]) + '<br>每个坐标都是 s, t 的线性函数'
        : 'r(s,t) = r₀ + s·r₁ + t·r₂ = (' + fmt(P[0]) + ', ' + fmt(P[1]) + ', ' + fmt(P[2]) + ')<br><span style="color:#8fa0c8">两根滑杆 = 两个自由度 = 一张面</span>';
      api.readout(eq);
    };
  };

  /* ================= unitcircle：单位圆誓约 ================= */
  TYPES.unitcircle = function(api, opt){
    let th = 0.8, auto = true;
    api.addSlider({ label:'角 x (rad)', min:.06, max:1.5, step:.01, value:th, oninput:v=>{th=v; auto=false;} });
    api.addButton('⏯ 自动旋转', ()=> auto = !auto);
    api.loopDraw = (dt) => {
      if (auto) th = 0.78 + 0.68*Math.sin(performance.now()/1700);
      const v = view2d(api.canvas, {x0:-1.9, x1:3.4, y0:-1.55, y1:2.4});
      v.clear(); v.axes({step:1});
      const { ctx } = v;
      ctx.strokeStyle = 'rgba(160,190,255,.5)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(v.px(0), v.py(0), v.sx(1), 0, TAU); ctx.stroke();
      const c = Math.cos(th), s = Math.sin(th);
      const mode = opt.mode;
      // radius
      ctx.strokeStyle = '#f0f4ff'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(v.px(0), v.py(0)); ctx.lineTo(v.px(c), v.py(s)); ctx.stroke();
      // cos leg / sin leg
      ctx.strokeStyle = '#60a5fa'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(v.px(0), v.py(0)); ctx.lineTo(v.px(c), v.py(0)); ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.beginPath(); ctx.moveTo(v.px(c), v.py(0)); ctx.lineTo(v.px(c), v.py(s)); ctx.stroke();
      v.txt('cos', c/2 - .15, -.18, '#60a5fa', 14); v.txt('sin', c + .08, s/2, '#f472b6', 14);
      v.dot(c, s, 5, '#fff', true);
      if (mode === 'pythag'){
        // stacked bar: cos² + sin² = 1
        const bx = 2.0, bw = 0.5;
        ctx.fillStyle = 'rgba(96,165,250,.7)';
        ctx.fillRect(v.px(bx), v.py(c*c), v.sx(bw), v.py(0)-v.py(c*c));
        ctx.fillStyle = 'rgba(244,114,182,.7)';
        ctx.fillRect(v.px(bx), v.py(c*c + s*s), v.sx(bw), v.py(c*c)-v.py(c*c+s*s));
        ctx.strokeStyle = '#ffd166'; ctx.setLineDash([5,4]); ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(v.px(bx-0.25), v.py(1)); ctx.lineTo(v.px(bx+bw+0.25), v.py(1)); ctx.stroke(); ctx.setLineDash([]);
        v.txt('cos²x', bx + bw + .1, c*c/2, '#60a5fa', 14);
        v.txt('sin²x', bx + bw + .1, c*c + s*s/2, '#f472b6', 14);
        v.txt('恒 = 1', bx + bw + .28, 1.02, '#ffd166', 14);
        api.readout('cos²x + sin²x = ' + fmt(c*c) + ' + ' + fmt(s*s) + ' = <b style="color:#ffd166">1.00</b><br>角度怎么转，两块堆叠的高度纹丝不动 — 因为半径恒为 1（勾股定理）');
      } else if (mode === 'tan'){
        const tn = Math.tan(th), sc = 1/c;
        // tangent line at x=1
        ctx.strokeStyle = 'rgba(255,255,255,.25)';
        ctx.beginPath(); ctx.moveTo(v.px(1), v.py(-1.4)); ctx.lineTo(v.px(1), v.py(2.3)); ctx.stroke();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(v.px(1), v.py(0)); ctx.lineTo(v.px(1), v.py(tn)); ctx.stroke();
        ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(v.px(0), v.py(0)); ctx.lineTo(v.px(1), v.py(tn)); ctx.stroke();
        v.txt('tan x', 1.07, tn/2, '#ffd166', 15); v.txt('sec x（斜边）', 0.35, tn*0.62 + .15, '#5eead4', 14);
        api.readout('底 = 1，竖边 = tan x = ' + fmt(tn) + '，斜边 = sec x = ' + fmt(sc) + '<br>勾股：1² + tan²x = ' + fmt(1 + tn*tn) + ' = sec²x = ' + fmt(sc*sc) + ' ✓<br><span style="color:#8fa0c8">「tangent」本意就是切线段的长度</span>');
      } else {
        const ct = 1/Math.tan(th), cs = 1/s;
        ctx.strokeStyle = 'rgba(255,255,255,.25)';
        ctx.beginPath(); ctx.moveTo(v.px(-1.6), v.py(1)); ctx.lineTo(v.px(3.2), v.py(1)); ctx.stroke();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(v.px(0), v.py(1)); ctx.lineTo(v.px(ct), v.py(1)); ctx.stroke();
        ctx.strokeStyle = '#5eead4'; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(v.px(0), v.py(0)); ctx.lineTo(v.px(ct), v.py(1)); ctx.stroke();
        v.txt('cot x', ct/2, 1.1, '#ffd166', 15); v.txt('cosec x', ct*0.55 + .15, 0.45, '#5eead4', 14);
        api.readout('顶边 = cot x = ' + fmt(ct) + '，斜边 = cosec x = ' + fmt(cs) + '，竖边 = 1<br>勾股：cot²x + 1 = ' + fmt(ct*ct + 1) + ' = cosec²x = ' + fmt(cs*cs) + ' ✓');
      }
    };
  };

  /* ================= wave：恒等式波形对照 ================= */
  const WPRESETS = {
    sinadd: { py:true, L:(x,y)=>Math.sin(x+y), Rr:(x,y)=>Math.sin(x)*Math.cos(y)+Math.cos(x)*Math.sin(y),
      comps:[ {f:(x,y)=>Math.sin(x)*Math.cos(y), lab:'sin·cos'}, {f:(x,y)=>Math.cos(x)*Math.sin(y), lab:'cos·sin'} ],
      Ltxt:'sin(x+y)', Rtxt:'sin x cos y + cos x sin y' },
    cosadd: { py:true, L:(x,y)=>Math.cos(x+y), Rr:(x,y)=>Math.cos(x)*Math.cos(y)-Math.sin(x)*Math.sin(y),
      comps:[ {f:(x,y)=>Math.cos(x)*Math.cos(y), lab:'cos·cos'}, {f:(x,y)=>-Math.sin(x)*Math.sin(y), lab:'−sin·sin'} ],
      Ltxt:'cos(x+y)', Rtxt:'cos x cos y − sin x sin y' },
    tanadd: { py:true, L:(x,y)=>Math.tan(x+y), Rr:(x,y)=>(Math.tan(x)+Math.tan(y))/(1-Math.tan(x)*Math.tan(y)), comps:[],
      Ltxt:'tan(x+y)', Rtxt:'(tan x + tan y)/(1 − tan x tan y)' },
    sin2:   { L:x=>Math.sin(2*x), Rr:x=>2*Math.sin(x)*Math.cos(x),
      comps:[ {f:x=>Math.sin(x), lab:'sin x'}, {f:x=>Math.cos(x), lab:'cos x'} ],
      Ltxt:'sin(2x)', Rtxt:'2 sin x cos x' },
    cos2:   { L:x=>Math.cos(2*x), Rr:x=>1-2*Math.sin(x)**2,
      comps:[ {f:x=>Math.cos(x)**2-Math.sin(x)**2, lab:'cos²−sin²'}, {f:x=>2*Math.cos(x)**2-1, lab:'2cos²−1'} ],
      Ltxt:'cos(2x)', Rtxt:'1 − 2sin²x（另两形也重合）' },
    tan2:   { L:x=>Math.tan(2*x), Rr:x=>2*Math.tan(x)/(1-Math.tan(x)**2), comps:[],
      Ltxt:'tan(2x)', Rtxt:'2tan x / (1 − tan²x)' },
    sinsq:  { pa:true, L:(x,a)=>Math.sin(a*x)**2, Rr:(x,a)=>0.5*(1-Math.cos(2*a*x)),
      comps:[ {f:(x,a)=>0.5+x*0, lab:'中线 ½'} ], Ltxt:'sin²(ax)', Rtxt:'½(1 − cos 2ax)' },
    cossq:  { pa:true, L:(x,a)=>Math.cos(a*x)**2, Rr:(x,a)=>0.5*(1+Math.cos(2*a*x)),
      comps:[ {f:(x,a)=>0.5+x*0, lab:'中线 ½'} ], Ltxt:'cos²(ax)', Rtxt:'½(1 + cos 2ax)' }
  };
  TYPES.wave = function(api, opt){
    const P = WPRESETS[opt.preset];
    let y = 0.7, a = 1, mx = 0, sweep = 0;
    if (P.py) api.addSlider({ label:'第二个角 y (rad)', min:-1.5, max:1.5, step:.01, value:y, oninput:v=>y=v });
    if (P.pa) api.addSlider({ label:'参数 a', min:.5, max:3, step:.1, value:a, oninput:v=>a=v });
    api.loopDraw = (dt) => {
      sweep += dt*1.1;
      mx = -6.3 + (sweep % 1.0001) * 12.6;
      const ybox = opt.preset.startsWith('tan') ? 5 : 1.9;
      const v = view2d(api.canvas, {x0:-6.5, x1:6.5, y0:-ybox, y1:ybox});
      v.clear(); v.axes({step: Math.PI/2 > 1 ? 1.5708 : 1, stepY:1});
      const par = P.py ? y : a;
      const Lf = x => P.L(x, par), Rf = x => P.Rr(x, par);
      // components faint
      (P.comps||[]).forEach((c, i) => v.plot(x => c.f(x, par), -6.5, 6.5, ['rgba(96,165,250,.35)','rgba(244,114,182,.35)'][i] || 'rgba(255,255,255,.25)', 1.5, [5,4]));
      // LHS thick white-ish, RHS gold dashed on top — overlap proof
      v.plot(Lf, -6.5, 6.5, 'rgba(240,244,255,.9)', 3.4);
      v.plot(Rf, -6.5, 6.5, '#ffd166', 2, [7,5]);
      // sweep marker
      const Lv = Lf(mx), Rv = Rf(mx);
      if (isFinite(Lv) && Math.abs(Lv) < ybox){
        v.dot(mx, Lv, 6, '#5eead4', true);
        const { ctx } = v;
        ctx.save(); ctx.setLineDash([3,4]); ctx.strokeStyle = 'rgba(94,234,212,.4)';
        ctx.beginPath(); ctx.moveTo(v.px(mx), v.py(-ybox)); ctx.lineTo(v.px(mx), v.py(ybox)); ctx.stroke(); ctx.restore();
      }
      api.readout(
        '<span style="color:#f0f4ff">实线 = ' + P.Ltxt + '</span> ｜ <span style="color:#ffd166">金虚线 = ' + P.Rtxt + '</span><br>' +
        '扫描点 x = ' + fmt(mx) + '：左边 = <b>' + (isFinite(Lv)?fmt(Lv):'∞') + '</b>，右边 = <b>' + (isFinite(Rv)?fmt(Rv):'∞') + '</b><br>' +
        '<span style="color:#4ade80">两条曲线完全重合 — 恒等式：在每一个 x 都相等，不是方程是「同一条波」</span>'
      );
    };
  };

  /* ================= LABS.open：实验室模态框 ================= */
  window.LABS = {
    open(entry){
      const lab = entry.lab;
      if (!lab || !TYPES[lab.type]){ G.toast('该残片暂无实验室'); return; }
      AudioSys.play('collect');
      const body = G.el('div');
      const flex = G.el('div', 'lab-flex');
      const cw = G.el('div', 'lab-canvas-wrap');
      const canvas = document.createElement('canvas');
      canvas.style.height = '380px'; canvas.style.width = '100%';
      cw.appendChild(canvas);
      const side = G.el('div', 'lab-side');
      side.appendChild(G.el('div', 'lab-formula', MathText.span(entry.formula, entry.fsize || 16)));
      side.appendChild(G.el('div', 'lab-int', MathText.rich(entry.intuition, 13.5)));
      const readout = G.el('div', 'lab-readout', '…');
      side.appendChild(readout);
      const ctrls = G.el('div', '');
      ctrls.style.cssText = 'display:flex;flex-direction:column;gap:10px';
      side.appendChild(ctrls);
      flex.appendChild(cw); flex.appendChild(side);
      body.appendChild(flex);

      let handle = null, closed = false;
      const dlg = G.dialog({
        title: '🔬 直觉实验室 · ' + entry.nameCN + ' <span style="font-size:12px;color:var(--dim);letter-spacing:.1em"> ' + entry.nameEN + '</span>',
        html: body, cls: 'lab-modal',
        onClose(){ closed = true; if (handle) handle.stop(); }
      });
      dlg.box.style.maxWidth = 'min(1020px, 95vw)';

      const api = {
        canvas,
        addSlider(opts){ const s = G.slider(opts); s.el.style.minWidth = '0'; ctrls.appendChild(s.el); return s; },
        addButton(label, fn){ const b = G.btn(label, 'ghost small', fn); ctrls.appendChild(b); return b; },
        readout(html){ readout.innerHTML = html; },
        draw: null, loopDraw: null, dragPoint: null
      };

      requestAnimationFrame(()=>{
        if (closed) return;
        TYPES[lab.type](api, lab);
        if (api.dragPoint){
          let dragging = false;
          const getV = ()=> view2d.lastV;
          const onMove = e => {
            if (!dragging) return;
            const r = canvas.getBoundingClientRect();
            const mx = (e.clientX !== undefined ? e.clientX : e.touches[0].clientX) - r.left;
            const my = (e.clientY !== undefined ? e.clientY : e.touches[0].clientY) - r.top;
            // build a lightweight view matching canvas: use stored box via api._box set in draw? simpler: labs needing drag use known boxes
            const box = api._dragBox || {x0:-4.4,x1:4.4,y0:-3.3,y1:3.3};
            const W = r.width, H = r.height;
            const p = { x: box.x0 + mx/W*(box.x1-box.x0), y: box.y0 + (H-my)/H*(box.y1-box.y0) };
            api.dragPoint(mx, my, { inv: ()=>p });
            if (api.draw) api.draw();
          };
          canvas.addEventListener('mousedown', e => { dragging = true; onMove(e); });
          window.addEventListener('mousemove', onMove);
          window.addEventListener('mouseup', ()=> dragging = false);
          canvas.style.cursor = 'crosshair';
        }
        // drag boxes per type
        if (lab.type === 'argand') api._dragBox = {x0:-4.4, x1:4.4, y0:-3.3, y1:3.3};
        if (lab.type === 'dot') api._dragBox = {x0:-3.8, x1:3.8, y0:-2.8, y1:2.8};
        if (api.loopDraw){ handle = G.loop(api.loopDraw); }
        else if (api.draw){
          api.draw();
          // re-render on any slider input already handled via oninput → draw
          ctrls.querySelectorAll('input[type=range]').forEach(inp => inp.addEventListener('input', ()=> api.draw && api.draw()));
        }
      });
    }
  };
})();
