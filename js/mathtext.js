/* ============ MathText — 轻量公式渲染器 (TeX 子集) ============ */
(function(){
  const SYM = {
    theta:'θ', pi:'π', mu:'μ', sigma:'σ', alpha:'α', beta:'β', phi:'φ', omega:'ω', lambda:'λ', Delta:'Δ',
    le:'≤', ge:'≥', ne:'≠', pm:'±', mp:'∓', times:'×', cdot:'·', div:'÷', infty:'∞',
    to:'→', approx:'≈', deg:'°', ldots:'…', prime:'′', in:'∈', propto:'∝', star:'★'
  };
  const BIG = { int:'∫', sum:'∑', prod:'∏' };
  const FN  = ['cosec','arcsin','arccos','arctan','sin','cos','tan','sec','cot','log','ln','cis','Arg','Var','sd','E'];
  const OPS = '+=<>−×·≤≥≠±∓≈→∈∝';

  function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  // tokenizer: returns array of {t:'cmd'|'ch'|'open'|'close'|'sup'|'sub'|'amp'|'row', v}
  function lex(src){
    const out = [];
    let i = 0;
    while (i < src.length){
      const c = src[i];
      if (c === '\\'){
        if (src[i+1] === '\\'){ out.push({t:'row'}); i += 2; continue; }
        if (src[i+1] === ',' || src[i+1] === ';'){ out.push({t:'cmd', v: src[i+1] === ',' ? 'thin' : 'sp'}); i += 2; continue; }
        let j = i+1, name = '';
        while (j < src.length && /[a-zA-Z]/.test(src[j])){ name += src[j]; j++; }
        out.push({t:'cmd', v:name}); i = j; continue;
      }
      if (c === '{'){ out.push({t:'open'}); i++; continue; }
      if (c === '}'){ out.push({t:'close'}); i++; continue; }
      if (c === '^'){ out.push({t:'sup'}); i++; continue; }
      if (c === '_'){ out.push({t:'sub'}); i++; continue; }
      if (c === '&'){ out.push({t:'amp'}); i++; continue; }
      out.push({t:'ch', v:c}); i++;
    }
    return out;
  }

  function P(toks){ this.toks = toks; this.i = 0; }
  P.prototype.peek = function(){ return this.toks[this.i]; };
  P.prototype.next = function(){ return this.toks[this.i++]; };
  P.prototype.done = function(){ return this.i >= this.toks.length; };

  // parse a {...} group or single token → html
  function parseArg(p){
    const tk = p.peek();
    if (!tk) return '';
    if (tk.t === 'open'){ p.next(); return parseSeq(p, true); }
    p.next();
    return renderTok(tk, p);
  }

  function renderChar(c){
    if (c === ' ') return '<span class="mt-sp" style="width:.28em"></span>';
    if (c === '-') c = '−';
    if (/[a-zA-Z]/.test(c)) return '<i class="mt-i">'+c+'</i>';
    if (OPS.includes(c)) return '<span class="mt-op">'+esc(c)+'</span>';
    if (c === ',') return '<span style="margin-right:.22em">,</span>';
    return esc(c);
  }

  function renderTok(tk, p){
    if (tk.t === 'ch') return renderChar(tk.v);
    if (tk.t === 'cmd') return renderCmd(tk.v, p);
    if (tk.t === 'row' || tk.t === 'amp') return '';
    return '';
  }

  function renderCmd(name, p){
    if (SYM[name]){
      const s = SYM[name];
      return OPS.includes(s) ? '<span class="mt-op">'+s+'</span>' : (/[θπμσαβφωλ]/.test(s) ? '<i class="mt-i">'+s+'</i>' : s);
    }
    if (BIG[name]) return '<span class="mt-big">'+BIG[name]+'</span>';
    if (FN.includes(name)) return '<span class="mt-fn">'+name+'</span>';
    switch(name){
      case 'frac': { const a = parseArg(p), b = parseArg(p);
        return '<span class="mt-frac"><span class="mt-num">'+a+'</span><span class="mt-den">'+b+'</span></span>'; }
      case 'sqrt': { const a = parseArg(p);
        return '<span class="mt-sqrt"><span class="mt-rad">√</span><span class="mt-rcnt">'+a+'</span></span>'; }
      case 'ut': { const a = parseArg(p);
        return '<span class="mt-ut">'+a+'<span class="tld">~</span></span>'; }
      case 'bar': { const a = parseArg(p); return '<span class="mt-bar">'+a+'</span>'; }
      case 'dot': { const a = parseArg(p); return '<span class="mt-acc">'+a+'<span class="acc">˙</span></span>'; }
      case 'vbar': return '<span style="margin:0 .12em">|</span>';
      case 'thin': return '<span style="display:inline-block;width:.14em"></span>';
      case 'sp':   return '<span style="display:inline-block;width:.3em"></span>';
      case 'quad': return '<span style="display:inline-block;width:1.1em"></span>';
      case 'text': { // upright plain text
        const tk = p.peek(); let s = '';
        if (tk && tk.t === 'open'){ p.next();
          let depth = 1;
          while (!p.done()){
            const t = p.next();
            if (t.t === 'open') depth++;
            else if (t.t === 'close'){ depth--; if (!depth) break; }
            else if (t.t === 'ch') s += t.v;
            else if (t.t === 'cmd' && SYM[t.v]) s += SYM[t.v];
          }
        }
        return '<span class="mt-fn">'+esc(s)+'</span>'; }
      case 'det': { // \det{ a & b \\ c & d }
        const tk = p.peek(); if (!tk || tk.t !== 'open') return '';
        p.next();
        const rows = [[]]; let cell = '';
        let depth = 1;
        const flush = ()=>{ rows[rows.length-1].push(cell); cell=''; };
        while (!p.done()){
          const t = p.peek();
          if (t.t === 'open'){ depth++; cell += parseArg(p); continue; }
          if (t.t === 'close'){ depth--; p.next(); if (!depth){ flush(); break; } continue; }
          if (t.t === 'amp'){ p.next(); flush(); continue; }
          if (t.t === 'row'){ p.next(); flush(); rows.push([]); continue; }
          p.next(); cell += renderTok(t, p);
        }
        let html = '<span class="mt-det"><span class="bar"></span><table><tbody>';
        rows.forEach(r=>{ html += '<tr>' + r.map(c=>'<td>'+c+'</td>').join('') + '</tr>'; });
        html += '</tbody></table><span class="bar"></span></span>';
        return html; }
      default: return '<span class="mt-fn">'+esc(name)+'</span>';
    }
  }

  // parse sequence until close brace (if inGroup) or end
  function parseSeq(p, inGroup){
    let html = '';
    while (!p.done()){
      const tk = p.peek();
      if (tk.t === 'close'){ if (inGroup){ p.next(); break; } p.next(); continue; }
      if (tk.t === 'sup'){ p.next(); html += '<sup>'+parseArg(p)+'</sup>'; continue; }
      if (tk.t === 'sub'){ p.next(); html += '<sub>'+parseArg(p)+'</sub>'; continue; }
      p.next();
      html += renderTok(tk, p);
    }
    return html;
  }

  const MathText = {
    html(src){ // formula source → inner html
      try { return parseSeq(new P(lex(src)), false); }
      catch(e){ return esc(src); }
    },
    render(src, size){ // → element
      const el = document.createElement('span');
      el.className = 'mt';
      if (size) el.style.fontSize = size + 'px';
      el.innerHTML = MathText.html(src);
      return el;
    },
    span(src, size){ // → html string with wrapper
      return '<span class="mt"'+(size?' style="font-size:'+size+'px"':'')+'>'+MathText.html(src)+'</span>';
    },
    rich(text, size){ // text with $...$ inline math → html string
      let out = '', i = 0;
      while (i < text.length){
        const a = text.indexOf('$', i);
        if (a === -1){ out += esc(text.slice(i)); break; }
        const b = text.indexOf('$', a+1);
        if (b === -1){ out += esc(text.slice(i)); break; }
        out += esc(text.slice(i, a));
        out += MathText.span(text.slice(a+1, b), size);
        i = b + 1;
      }
      return out;
    }
  };

  const st = document.createElement('style');
  st.textContent = '.mt .mt-op{margin:0 .18em}';
  document.head.appendChild(st);

  window.MathText = MathText;
})();
