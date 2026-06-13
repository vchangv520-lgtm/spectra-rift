/* ============ BOSS — 守卫者战斗引擎 ============ */
(function(){
  window.BOSS = {
    start(world){
      const bank = CODEX.bank(world.id);
      if (!bank.length){ G.toast('题库缺失'); return; }
      G.show('boss');
      AudioSys.music('boss');
      const scr = G.screens.boss;
      scr.innerHTML = '';

      const totalHP = bank.length;
      let hp = totalHP, shields = 3, queue = G.shuffle(bank), qStart = 0, locked = false;

      // ---------- layout ----------
      const stage = G.el('div', 'boss-stage');
      const bg = G.el('canvas', 'world-bg');
      stage.appendChild(bg);
      G.paintWorldBG(bg, '#fb7185');

      const arena = G.el('div', 'boss-arena');
      const hpwrap = G.el('div', 'boss-hpwrap');
      hpwrap.innerHTML = '<div class="boss-name">' + world.boss.emoji + ' ' + world.boss.name + ' — ' + world.nameCN + '守卫者</div>' +
        '<div class="hpbar"><div class="fill" style="width:100%"></div></div>';
      arena.appendChild(hpwrap);

      const sprite = G.el('div', 'boss-sprite', world.boss.emoji);
      arena.appendChild(sprite);

      const shieldsEl = G.el('div', 'player-shields');
      for (let i = 0; i < 3; i++) shieldsEl.appendChild(G.el('span', 'shield', '🛡️'));
      arena.appendChild(shieldsEl);

      const flee = G.btn('‹ 撤退', 'ghost small', ()=> G.openWorld(world.id));
      flee.style.cssText = 'position:absolute;top:14px;left:16px;z-index:8';
      arena.appendChild(flee);

      const prog = G.el('div', 'hud-pill', '');
      prog.style.cssText = 'position:absolute;top:14px;right:16px;z-index:8';
      arena.appendChild(prog);

      const qbox = G.el('div', 'boss-qbox');
      stage.appendChild(arena);
      stage.appendChild(qbox);
      scr.appendChild(stage);

      const hpFill = hpwrap.querySelector('.fill');
      function updHud(){
        hpFill.style.width = (hp/totalHP*100) + '%';
        prog.innerHTML = '⚔ 剩余护甲 <b style="color:var(--red)">' + hp + '</b>/' + totalHP;
        [...shieldsEl.children].forEach((s, i) => s.classList.toggle('lost', i >= shields));
      }

      function laserFX(hit){
        const r = sprite.getBoundingClientRect();
        const cx = r.left + r.width/2, cy = r.top + r.height/2;
        if (hit){
          G.burst(cx, cy, ['#ffd166','#fb7185','#fff'], 36);
          sprite.classList.remove('shake'); void sprite.offsetWidth; sprite.classList.add('shake');
          sprite.style.filter = 'drop-shadow(0 0 60px rgba(255,209,102,.9)) brightness(1.6)';
          setTimeout(()=> sprite.style.filter = '', 320);
          const d = G.el('div', 'dmg-float', '-1');
          d.style.left = (cx + G.rf(-40, 40)) + 'px'; d.style.top = (cy - 60) + 'px';
          document.body.appendChild(d); setTimeout(()=> d.remove(), 1000);
        } else {
          stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake');
        }
      }

      function ask(){
        if (!queue.length) queue = G.shuffle(bank.slice());
        const q = queue.shift();
        qStart = performance.now();
        locked = false;
        qbox.innerHTML = '';
        qbox.appendChild(G.el('div', 'boss-q', MathText.rich(q.q, 17)));
        const grid = G.el('div', 'boss-opts');
        // shuffle options, remember where answer went
        const order = G.shuffle(q.opts.map((o, i) => ({ o, i })));
        order.forEach((item, k) => {
          const b = G.el('button', 'boss-opt', '<span class="key">' + (k+1) + '</span><span>' + MathText.rich(item.o, 15.5) + '</span>');
          b.onclick = ()=> answer(item.i === q.a, b, grid, order, q);
          grid.appendChild(b);
        });
        qbox.appendChild(grid);
        G.onKey(e => {
          const k = parseInt(e.key);
          if (k >= 1 && k <= order.length && !locked) grid.children[k-1].click();
        });
      }

      function answer(right, btn, grid, order, q){
        if (locked) return; locked = true;
        [...grid.children].forEach((b, k) => {
          b.disabled = true;
          if (order[k].i === q.a) b.classList.add('right');
        });
        const fast = (performance.now() - qStart) < 12000;
        if (right){
          AudioSys.play('laser');
          setTimeout(()=> AudioSys.play('bosshit'), 120);
          hp--; updHud(); laserFX(true);
          if (fast){
            const d = G.el('div', 'dmg-float', 'CRIT!');
            d.style.left = '50%'; d.style.top = '30%'; d.style.color = 'var(--cyan)';
            document.body.appendChild(d); setTimeout(()=> d.remove(), 1000);
          }
        } else {
          btn.classList.add('wrong');
          AudioSys.play('bosshurt');
          shields--; updHud(); laserFX(false);
          queue.push(q); // 错题回炉
          G.toast(G.pick(world.boss.taunts || ['「就这点本事？」']), 'red');
        }
        // explanation
        const ex = G.el('div', 'boss-expl', (right ? '✅ ' : '❌ 正确答案已高亮 · ') + MathText.rich(q.expl, 14));
        qbox.appendChild(ex);
        const cont = G.btn(hp <= 0 ? '⚡ 终结一击' : (shields <= 0 ? '…' : '继续 ▸'), 'primary', ()=> next());
        cont.style.marginTop = '12px';
        qbox.appendChild(cont);
        const kh = G.onKey(e => { if (e.key === 'Enter' || e.key === ' '){ kh.stop(); next(); } });
      }

      function next(){
        if (hp <= 0){ winSeq(); return; }
        if (shields <= 0){ loseSeq(); return; }
        ask();
      }

      function winSeq(){
        AudioSys.play('boom');
        sprite.style.transition = 'all .9s ease';
        sprite.style.transform = 'scale(2.2)'; sprite.style.opacity = '0'; sprite.style.filter = 'blur(8px) brightness(3)';
        const r = sprite.getBoundingClientRect();
        G.burst(r.left + r.width/2, r.top + r.height/2, ['#ffd166','#fb7185','#5eead4','#fff'], 90);
        qbox.innerHTML = '<div style="text-align:center;padding:14px;font-size:18px;letter-spacing:.2em;color:var(--gold);font-weight:800">守卫者倒下了…星核显现！</div>';
        setTimeout(()=> G.bossWin(world), 1500);
      }

      function loseSeq(){
        AudioSys.play('fail');
        G.dialog({
          title: '💥 护盾耗尽',
          html: '<div style="color:var(--dim);line-height:1.9">' + world.boss.name + '：「回去把残片再读一遍吧，小数学家。」<br>提示：在公式图鉴的<b style="color:var(--cyan)">直觉实验室</b>里把公式玩明白，再来挑战！</div>',
          closable: false,
          buttons: [
            { label: '🔁 再战', cls: 'primary', fn: ()=> BOSS.start(world) },
            { label: '撤退', cls: 'ghost', fn: ()=> G.openWorld(world.id) }
          ]
        });
      }

      updHud();
      G.story(world.boss.intro || ['⚠ 警告：检测到星核守卫者。它只对「正确的数学」低头。答对削减护甲，答错损失护盾（共 3 层）。15 秒内作答触发会心一击特效。上吧！'], ()=> ask());
    }
  };
})();
