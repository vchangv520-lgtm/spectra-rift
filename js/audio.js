/* ============ AudioSys — 程序化合成音效 / 氛围音乐 ============ */
(function(){
  let ctx = null, master = null, musicGain = null, sfxGain = null;
  let muted = false, musicNodes = [], musicTimer = null, curMood = null;

  function ensure(){
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.9; master.connect(ctx.destination);
      sfxGain = ctx.createGain(); sfxGain.gain.value = 0.7; sfxGain.connect(master);
      musicGain = ctx.createGain(); musicGain.gain.value = 0.32; musicGain.connect(master);
      return true;
    } catch(e){ return false; }
  }

  function env(g, t0, a, d, peak){
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + a + d);
  }

  function tone(freq, type, a, d, peak, when, dest, detune){
    const t0 = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    if (detune) o.detune.value = detune;
    env(g, t0, a, d, peak);
    o.connect(g); g.connect(dest || sfxGain);
    o.start(t0); o.stop(t0 + a + d + 0.05);
  }

  function noise(dur, peak, when, filterFreq){
    const t0 = ctx.currentTime + (when || 0);
    const len = Math.max(1, ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random()*2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = ctx.createGain(); env(g, t0, 0.005, dur, peak);
    src.connect(f); f.connect(g); g.connect(sfxGain);
    src.start(t0); src.stop(t0 + dur + 0.05);
  }

  function sweep(f1, f2, dur, type, peak, when){
    const t0 = ctx.currentTime + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f1, t0);
    o.frequency.exponentialRampToValueAtTime(Math.max(20,f2), t0 + dur);
    env(g, t0, 0.01, dur, peak);
    o.connect(g); g.connect(sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  const SFX = {
    click(){ tone(880, 'sine', .004, .07, .18); },
    hover(){ tone(1320, 'sine', .003, .04, .07); },
    success(){ [523.25, 659.25, 783.99].forEach((f,i)=> tone(f,'triangle',.01,.34,.22,i*0.085)); },
    win(){ [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f,i)=> tone(f,'triangle',.01,.5,.24,i*0.11)); noise(.6,.05,.4,3000); },
    fail(){ sweep(330,140,.3,'sawtooth',.12); tone(110,'triangle',.01,.35,.16,.02); },
    collect(){ sweep(700,1900,.16,'sine',.16); tone(1567.98,'sine',.01,.4,.16,.1); },
    pour(){ noise(.5,.08,0,800); },
    laser(){ sweep(1600,220,.22,'sawtooth',.14); },
    boom(){ noise(.7,.3,0,400); tone(70,'sine',.01,.6,.3); },
    bosshit(){ noise(.3,.2,0,900); sweep(440,110,.25,'square',.1); },
    bosshurt(){ sweep(220,90,.4,'sawtooth',.18); noise(.5,.18,0,600); },
    step(){ tone(440,'sine',.004,.06,.1); },
    tick(){ tone(1100,'sine',.002,.03,.08); },
    warp(){ sweep(160,1400,.8,'sine',.16); sweep(140,1200,.9,'triangle',.1,.05); },
    shard(){ [1046.5,1318.5,1567.98].forEach((f,i)=> tone(f,'sine',.008,.5,.15,i*0.07)); },
    type(){ tone(1900 + Math.random()*500,'sine',.002,.025,.045); }
  };

  // ---- generative ambient music ----
  const MOODS = {
    galaxy:    { root: 110.00, scale:[0,3,5,7,10], wave:'sine',     pace:3.6 },
    forge:     { root: 98.00,  scale:[0,2,5,7,9],  wave:'triangle', pace:3.0 },
    argand:    { root: 123.47, scale:[0,3,5,8,10], wave:'sine',     pace:2.8 },
    casino:    { root: 130.81, scale:[0,4,7,9,11], wave:'triangle', pace:2.2 },
    flux:      { root: 110.00, scale:[0,2,3,7,8],  wave:'sine',     pace:2.4 },
    atelier:   { root: 87.31,  scale:[0,2,4,7,11], wave:'sine',     pace:3.2 },
    gravitas:  { root: 82.41,  scale:[0,3,7,10],   wave:'triangle', pace:3.4 },
    vectoria:  { root: 92.50,  scale:[0,2,5,7,10], wave:'sine',     pace:3.0 },
    resonance: { root: 146.83, scale:[0,4,5,7,9],  wave:'sine',     pace:2.6 },
    boss:      { root: 73.42,  scale:[0,1,5,6,10], wave:'sawtooth', pace:1.6 }
  };

  function stopMusic(){
    if (musicTimer){ clearInterval(musicTimer); musicTimer = null; }
    musicNodes.forEach(n=>{ try{ n.stop(); }catch(e){} });
    musicNodes = []; curMood = null;
  }

  function startMusic(mood){
    if (!ensure() || muted) { curMood = mood; return; }
    if (curMood === mood && musicTimer) return;
    stopMusic();
    curMood = mood;
    const m = MOODS[mood]; if (!m) return;
    // drone: root + fifth, slow detuned pair
    [[1,0.05],[1,-0.06],[1.5,0.04]].forEach(([mult, det])=>{
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = m.wave; o.frequency.value = m.root * mult; o.detune.value = det*100;
      g.gain.value = 0.05;
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.07 + Math.random()*0.06; lg.gain.value = 0.025;
      lfo.connect(lg); lg.connect(g.gain);
      o.connect(g); g.connect(musicGain);
      o.start(); lfo.start();
      musicNodes.push(o, lfo);
    });
    // sparse melody bells
    musicTimer = setInterval(()=>{
      if (muted || !ctx) return;
      if (Math.random() < 0.75){
        const oct = Math.random() < 0.5 ? 2 : 4;
        const f = m.root * oct * Math.pow(2, m.scale[Math.floor(Math.random()*m.scale.length)]/12);
        const t0 = ctx.currentTime + Math.random()*0.5;
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.exponentialRampToValueAtTime(0.07, t0 + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
        o.connect(g); g.connect(musicGain);
        o.start(t0); o.stop(t0 + 2.6);
      }
    }, m.pace * 1000);
  }

  window.AudioSys = {
    unlock(){ ensure(); if (curMood && !musicTimer && !muted) startMusic(curMood); },
    play(name){ if (muted || !ensure()) return; try{ SFX[name] && SFX[name](); }catch(e){} },
    music(mood){ if (mood === null){ stopMusic(); return; } if (!ctx){ curMood = mood; return; } startMusic(mood); },
    get muted(){ return muted; },
    toggle(){
      muted = !muted;
      if (muted){ const cm = curMood; stopMusic(); curMood = cm; }
      else { ensure(); if (curMood) { const cm = curMood; curMood = null; startMusic(cm); } }
      return muted;
    }
  };
})();
