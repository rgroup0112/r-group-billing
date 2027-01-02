// R Group Smart Features (v2.2 — Back Button + Staff Edit/Delete + Full-Expr Calc + Smart Tools)
(function () {
  const RG = window.RGroup;
  const PREF_KEY = 'rgroup_smart_prefs_v2';
  const NOTE_KEY = 'rgroup_quick_note_v2';

  let prefs = { voice: true, sound: true, accentIdx: 0 };
  try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) {}
  function savePrefs() { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); }

  // ── 1. Topbar Back Button + Page History + Double-Back Exit Guard ──
  const pageStack = ['home'];
  let lastHomeBackAt = 0;

  function installBackNavigation() {
    const leftBar = document.querySelector('.topbar-left');
    if (leftBar && !document.getElementById('smartBackBtn')) {
      const backBtn = document.createElement('button');
      backBtn.id = 'smartBackBtn';
      backBtn.type = 'button';
      backBtn.className = 'icon-btn';
      backBtn.title = 'वापस जाएं';
      backBtn.textContent = '←';
      backBtn.style.fontWeight = '900';
      backBtn.onclick = () => handleSmartBack(false);
      leftBar.insertBefore(backBtn, leftBar.children[1] || null);
    }

    // Track page changes via nav clicks and goPage hook
    document.querySelectorAll('.nav-item[data-page]').forEach(btn => {
      btn.addEventListener('click', () => {
        const p = btn.dataset.page;
        if (p && pageStack[pageStack.length - 1] !== p) pageStack.push(p);
        syncBackBtnState();
      });
    });

    if (typeof window.goPage === 'function' && !window.goPage._smartWrapped) {
      const origGoPage = window.goPage;
      const wrappedGoPage = function (p) {
        if (p && pageStack[pageStack.length - 1] !== p) pageStack.push(p);
        const res = origGoPage.apply(this, arguments);
        syncBackBtnState();
        return res;
      };
      wrappedGoPage._smartWrapped = true;
      window.goPage = wrappedGoPage;
    }

    window.addEventListener('popstate', () => {
      // If a dynamic smart modal is open, close it first
      const dyn = document.getElementById('smartDynamicModal');
      if (dyn && dyn.classList.contains('active')) {
        dyn.classList.remove('active');
        return;
      }
      const openModalEl = document.querySelector('.modal-bg.active');
      if (openModalEl) return;

      if (pageStack.length > 1) {
        pageStack.pop();
        const prev = pageStack[pageStack.length - 1] || 'home';
        if (typeof window.goPage === 'function') {
          const curLen = pageStack.length;
          window.goPage(prev);
          pageStack.length = curLen;
        }
        syncBackBtnState();
      }
    }, true);

    syncBackBtnState();
  }

  function handleSmartBack(fromPop) {
    const dyn = document.getElementById('smartDynamicModal');
    if (dyn && dyn.classList.contains('active')) {
      dyn.classList.remove('active');
      return;
    }
    const openModalEl = document.querySelector('.modal-bg.active');
    if (openModalEl) {
      openModalEl.classList.remove('active');
      return;
    }

    if (pageStack.length > 1) {
      pageStack.pop();
      const prev = pageStack[pageStack.length - 1] || 'home';
      if (typeof window.goPage === 'function') {
        const curLen = pageStack.length;
        window.goPage(prev);
        pageStack.length = curLen;
      }
      syncBackBtnState();
      return;
    }

    if (!fromPop) {
      const now = Date.now();
      if (now - lastHomeBackAt < 1800) {
        RG?.toast('आप पहले से होम पेज पर हैं');
      } else {
        lastHomeBackAt = now;
        RG?.toast('होम पेज — दोबारा ← दबाएं');
      }
    }
  }

  function syncBackBtnState() {
    const btn = document.getElementById('smartBackBtn');
    if (!btn) return;
    const isHome = pageStack.length <= 1 && (pageStack[0] === 'home');
    btn.style.opacity = isHome ? '0.45' : '1';
  }

  // ── 2. Staff Edit & Delete Upgrade ──
  function enhanceStaffPage() {
    const listEl = document.getElementById('staffList');
    const st = RG?.getState();
    if (!listEl || !st || !Array.isArray(st.staff)) return;

    const rows = listEl.querySelectorAll('.exp-row');
    if (!st.staff.length || rows.length !== st.staff.length) return;

    // state.staff is rendered in order; attach Edit/Delete cleanly on each row
    st.staff.forEach((s, idx) => {
      const row = rows[idx];
      if (!row || row.querySelector('.smart-staff-actions')) return;
      const actionBox = row.querySelector('.row-flex');
      if (!actionBox) return;

      const wrap = document.createElement('span');
      wrap.className = 'smart-staff-actions row-flex';
      wrap.style.gap = '4px';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-outline btn-sm';
      editBtn.textContent = 'Edit';
      editBtn.onclick = (ev) => {
        ev.stopPropagation();
        const name = prompt('स्टाफ नाम:', s.name);
        if (name === null) return;
        const salRaw = prompt('मासिक सैलरी (₹):', s.salary ?? 0);
        if (salRaw === null || isNaN(parseFloat(salRaw))) return;
        const daysRaw = prompt('हाजिरी (दिन):', s.days ?? 0);
        if (daysRaw === null || isNaN(parseFloat(daysRaw))) return;
        const advRaw = prompt('एडवांस / खर्ची (₹):', s.advance ?? 0);
        if (advRaw === null || isNaN(parseFloat(advRaw))) return;

        s.name = name.trim() || s.name;
        s.salary = Math.max(0, parseFloat(salRaw));
        s.days = Math.max(0, parseFloat(daysRaw));
        s.advance = Math.max(0, parseFloat(advRaw));
        RG?.save();
        RG?.toast('स्टाफ अपडेट हो गया');
      };

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger btn-sm';
      delBtn.textContent = 'Delete';
      delBtn.onclick = (ev) => {
        ev.stopPropagation();
        if (!confirm(`${s.name} को स्टाफ लिस्ट से हटाएं?`)) return;
        st.staff.splice(idx, 1);
        RG?.save();
        RG?.toast('स्टाफ हटाया गया');
      };

      wrap.appendChild(editBtn);
      wrap.appendChild(delBtn);
      actionBox.appendChild(wrap);
    });
  }

  // ── 3. Smart Calculator (Full Expression "15+15=30" + Percentage "%") ──
  function upgradeCalculator() {
    const grid = document.querySelector('#calcModal .calc-grid');
    const disp = document.getElementById('calcDisp');
    if (!grid || !disp) return;

    const btns = grid.querySelectorAll('button');
    const lastBtn = btns[btns.length - 1];
    if (lastBtn && lastBtn.id !== 'calcPctBtn') {
      lastBtn.id = 'calcPctBtn';
      lastBtn.textContent = '%';
      lastBtn.setAttribute('onclick', "calcAct('%')");
    }

    let expr = '';
    let lastResult = null;
    let showingEq = false;

    window.calcAct = function (k) {
      const isOp = ['+', '-', '*', '/'].includes(k);

      if (k === 'C') {
        expr = ''; lastResult = null; showingEq = false;
        disp.value = '0';
        return;
      }
      if (k === 'B') {
        if (showingEq) { expr = lastResult !== null ? String(lastResult) : ''; showingEq = false; }
        else expr = expr.slice(0, -1);
        disp.value = expr || '0';
        return;
      }
      if (k === '%') {
        if (showingEq && lastResult !== null) { expr = String(lastResult); showingEq = false; }
        if (!expr) return;
        try {
          const m = expr.match(/^(.+?)([+\-*/])(\d+(?:\.\d+)?)$/);
          let res;
          if (m) {
            const base = Number(Function('"use strict";return (' + m[1] + ')')());
            const op = m[2];
            const pct = Number(m[3]);
            if (op === '*') res = (base * pct) / 100;
            else if (op === '+') res = base + (base * pct) / 100;
            else if (op === '-') res = base - (base * pct) / 100;
            else if (op === '/') res = (base / pct) * 100;
          } else {
            res = Number(Function('"use strict";return (' + expr + ')')()) / 100;
          }
          res = Math.round(res * 100) / 100;
          disp.value = `${expr}%=${res}`;
          lastResult = res; expr = String(res); showingEq = true;
        } catch (e) {
          disp.value = 'Err'; expr = ''; showingEq = false;
        }
        return;
      }
      if (k === '=') {
        if (!expr || showingEq) return;
        try {
          let res = Number(Function('"use strict";return (' + expr + ')')());
          if (!isFinite(res)) throw new Error('Err');
          res = Math.round(res * 100) / 100;
          disp.value = `${expr}=${res}`;
          lastResult = res; expr = String(res); showingEq = true;
        } catch (e) {
          disp.value = 'Err'; expr = ''; showingEq = false;
        }
        return;
      }

      if (showingEq) {
        expr = isOp ? (lastResult !== null ? String(lastResult) : '0') + k : k;
        showingEq = false;
      } else {
        expr += k;
      }
      disp.value = expr || '0';
    };
  }

  // ── 4. Custom Brand Accent Themes ──
  const ACCENTS = [
    { name: 'Teal', main: '#0d6e52', dark: '#09523d', soft: '#e6f4ef', border: '#b6dfd1' },
    { name: 'Royal Blue', main: '#1d4ed8', dark: '#1e40af', soft: '#eff6ff', border: '#bfdbfe' },
    { name: 'Gold', main: '#b45309', dark: '#92400e', soft: '#fffbeb', border: '#fde68a' },
    { name: 'Purple', main: '#6d28d9', dark: '#5b21b6', soft: '#f5f3ff', border: '#ddd6fe' }
  ];
  function applyAccent(idx) {
    const a = ACCENTS[idx % ACCENTS.length];
    const r = document.documentElement.style;
    r.setProperty('--accent', a.main);
    r.setProperty('--accent-dark', a.dark);
    r.setProperty('--surface-soft', a.soft);
    r.setProperty('--accent-border', a.border);
  }
  applyAccent(prefs.accentIdx);

  // ── 5. Smart Sound + Bill Voice Readout ──
  function playTing() {
    if (!prefs.sound) return;
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain); gain.connect(ctx.destination);
      osc.start(); osc.stop(ctx.currentTime + 0.25);
    } catch (e) {}
  }

  window.addEventListener('rgroup:billSaved', (e) => {
    const b = e.detail;
    playTing();
    if (!prefs.voice || !b || !('speechSynthesis' in window)) return;
    const msg = new SpeechSynthesisUtterance(`${b.custName} ka ${b.total} rupaye ka bill save hua`);
    msg.lang = 'hi-IN';
    window.speechSynthesis.speak(msg);
  });

  // ── 6. Smart Popup + Settings -> Features Buttons ──
  function showSmartPopup(title, bodyHtml) {
    let m = document.getElementById('smartDynamicModal');
    if (!m) {
      m = document.createElement('div');
      m.id = 'smartDynamicModal';
      m.className = 'modal-bg';
      m.innerHTML = `<div class="modal"><div class="modal-head"><h3 id="sdmTitle"></h3><button class="close-x" onclick="document.getElementById('smartDynamicModal').classList.remove('active')">×</button></div><div id="sdmBody"></div></div>`;
      document.body.appendChild(m);
    }
    document.getElementById('sdmTitle').textContent = title;
    document.getElementById('sdmBody').innerHTML = bodyHtml;
    m.classList.add('active');
  }

  function injectFeatureButtons() {
    const box = document.getElementById('smartFeaturesBox');
    if (!box || document.getElementById('sfBlurBtn')) return;

    const addBtn = (id, label, onClick) => {
      const b = document.createElement('button');
      b.id = id;
      b.className = 'btn btn-outline';
      b.textContent = label;
      b.onclick = onClick;
      box.appendChild(b);
      return b;
    };

    let blurred = false;
    addBtn('sfBlurBtn', '👁️ प्राइवेसी मोड (Blur)', () => {
      blurred = !blurred;
      document.querySelectorAll('.bento-value').forEach(el => {
        el.style.filter = blurred ? 'blur(7px)' : 'none';
      });
      RG?.toast(blurred ? 'प्राइवेसी मोड चालू' : 'प्राइवेसी मोड बंद');
    });

    addBtn('sfBriefBtn', '☀️ मॉर्निंग ब्रीफ', () => {
      const st = RG?.getState() || {};
      const totalDue = (st.customers || []).reduce((s, c) => s + Number(c.due || 0), 0);
      const dueCount = (st.customers || []).filter(c => Number(c.due || 0) > 0).length;
      const lowStock = (st.inventory || []).filter(i => Number(i.qty || 0) <= 5).length;
      showSmartPopup('☀️ आज का बिज़नेस ब्रीफ', `
        <div class="exp-row"><span>आज की फिक्स EMI</span><strong>₹380</strong></div>
        <div class="exp-row"><span>बकाया ग्राहक (${dueCount})</span><strong style="color:var(--danger);">${RG.fmtINR(totalDue)}</strong></div>
        <div class="exp-row"><span>लो-स्टॉक आइटम (≤5)</span><strong>${lowStock} आइटम</strong></div>
      `);
    });

    addBtn('sfNightBtn', '🌙 नाइट चेकलिस्ट', () => {
      showSmartPopup('🌙 दुकान बंद करने से पहले', `
        <div style="display:flex;flex-direction:column;gap:10px;font-size:13.5px;">
          <label><input type="checkbox" /> 1. आज का गल्ला (कैश) मिला लिया?</label>
          <label><input type="checkbox" /> 2. आज की ₹380 EMI लॉक कर दी?</label>
          <label><input type="checkbox" /> 3. सभी उधार और खर्च दर्ज हो गए?</label>
          <label><input type="checkbox" /> 4. JSON बैकअप सेव कर लिया?</label>
        </div>
      `);
    });

    addBtn('sfNoteBtn', '📝 क्विक नोट', () => {
      const saved = localStorage.getItem(NOTE_KEY) || '';
      showSmartPopup('📝 कच्चा हिसाब / क्विक नोट', `
        <textarea id="smartNoteArea" class="input" rows="6" placeholder="यहाँ कोई भी नंबर या कच्चा हिसाब लिखें...">${saved}</textarea>
        <button class="btn btn-primary" style="margin-top:10px;width:100%;" onclick="localStorage.setItem('${NOTE_KEY}', document.getElementById('smartNoteArea').value); window.RGroup?.toast('नोट सेव हुआ'); document.getElementById('smartDynamicModal').classList.remove('active');">सेव करें</button>
      `);
    });

    addBtn('sfThemeBtn', '🎨 कलर थीम बदलें', () => {
      prefs.accentIdx = (prefs.accentIdx + 1) % ACCENTS.length;
      savePrefs();
      applyAccent(prefs.accentIdx);
      RG?.toast('थीम: ' + ACCENTS[prefs.accentIdx].name);
    });

    const vBtn = addBtn('sfVoiceBtn', prefs.voice ? '🔊 वॉइस: ON' : '🔇 वॉइस: OFF', () => {
      prefs.voice = !prefs.voice; savePrefs();
      vBtn.textContent = prefs.voice ? '🔊 वॉइस: ON' : '🔇 वॉइस: OFF';
      RG?.toast(prefs.voice ? 'बिल वॉइस चालू' : 'बिल वॉइस बंद');
    });

    const sBtn = addBtn('sfSoundBtn', prefs.sound ? '🔔 साउंड: ON' : '🔕 साउंड: OFF', () => {
      prefs.sound = !prefs.sound; savePrefs();
      sBtn.textContent = prefs.sound ? '🔔 साउंड: ON' : '🔕 साउंड: OFF';
      if (prefs.sound) playTing();
    });
  }

  // Keep Staff Edit/Delete buttons alive after every renderAll()
  if (typeof window.renderAll === 'function' && !window.renderAll._smartWrapped) {
    const origRenderAll = window.renderAll;
    const wrappedRenderAll = function () {
      const res = origRenderAll.apply(this, arguments);
      enhanceStaffPage();
      applyAccent(prefs.accentIdx);
      return res;
    };
    wrappedRenderAll._smartWrapped = true;
    window.renderAll = wrappedRenderAll;
  }

  installBackNavigation();
  upgradeCalculator();
  injectFeatureButtons();
  enhanceStaffPage();
})();
