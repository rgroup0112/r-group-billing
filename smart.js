
// R Group Smart Features (v2.0 — % Calculator + Smart Tools)
(function () {
  const RG = window.RGroup;
  const PREF_KEY = 'rgroup_smart_prefs_v2';
  const NOTE_KEY = 'rgroup_quick_note_v2';

  let prefs = { voice: true, sound: true, accentIdx: 0 };
  try { prefs = Object.assign(prefs, JSON.parse(localStorage.getItem(PREF_KEY) || '{}')); } catch (e) {}
  function savePrefs() { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); }

  // ── 1. Calculator Percentage (%) Upgrade ──
  function upgradeCalculator() {
    const grid = document.querySelector('#calcModal .calc-grid');
    const disp = document.getElementById('calcDisp');
    if (!grid || !disp || document.getElementById('calcPctBtn')) return;

    // Replace the duplicate "OK" button at the end with "%"
    const btns = grid.querySelectorAll('button');
    const lastBtn = btns[btns.length - 1];
    if (lastBtn) {
      lastBtn.id = 'calcPctBtn';
      lastBtn.textContent = '%';
      lastBtn.onclick = () => smartCalcPct();
    }

    function smartCalcPct() {
      let expr = (disp.value || '').trim();
      if (!expr || expr === '0' || expr === 'Err') return;
      try {
        // Match: base [op] num  (e.g. 1000*10, 1000+18, 500-5)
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
        disp.value = String(res);
        // Sync internal calcExpr by triggering C then typing result
        if (typeof window.calcAct === 'function') {
          window.calcAct('C');
          String(res).split('').forEach(ch => window.calcAct(ch));
        }
      } catch (e) {
        disp.value = 'Err';
      }
    }
  }

  // ── 2. Custom Brand Accent Themes ──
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

  // ── 3. Smart Sound Effect (Web Audio Beep) ──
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

  // ── 4. Bill Voice Readout + Sound on Bill Save ──
  window.addEventListener('rgroup:billSaved', (e) => {
    const b = e.detail;
    playTing();
    if (!prefs.voice || !b || !('speechSynthesis' in window)) return;
    const msg = new SpeechSynthesisUtterance(`${b.custName} ka ${b.total} rupaye ka bill save hua`);
    msg.lang = 'hi-IN';
    window.speechSynthesis.speak(msg);
  });

  // ── 5. Helper to create Smart Modals ──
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

  // ── 6. Add Smart Buttons to Settings -> Features ──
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

    // Privacy Blur (Boss Mode)
    let blurred = false;
    addBtn('sfBlurBtn', '👁️ प्राइवेसी मोड (Blur)', () => {
      blurred = !blurred;
      document.querySelectorAll('.bento-value').forEach(el => {
        el.style.filter = blurred ? 'blur(7px)' : 'none';
      });
      RG?.toast(blurred ? 'प्राइवेसी मोड चालू' : 'प्राइवेसी मोड बंद');
    });

    // Morning Business Brief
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

    // Night Closing Checklist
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

    // Floating Quick Note
    addBtn('sfNoteBtn', '📝 क्विक नोट', () => {
      const saved = localStorage.getItem(NOTE_KEY) || '';
      showSmartPopup('📝 कच्चा हिसाब / क्विक नोट', `
        <textarea id="smartNoteArea" class="input" rows="6" placeholder="यहाँ कोई भी नंबर या कच्चा हिसाब लिखें...">${saved}</textarea>
        <button class="btn btn-primary" style="margin-top:10px;width:100%;" onclick="localStorage.setItem('${NOTE_KEY}', document.getElementById('smartNoteArea').value); window.RGroup?.toast('नोट सेव हुआ'); document.getElementById('smartDynamicModal').classList.remove('active');">सेव करें</button>
      `);
    });

    // Custom Brand Theme
    addBtn('sfThemeBtn', '🎨 कलर थीम बदलें', () => {
      prefs.accentIdx = (prefs.accentIdx + 1) % ACCENTS.length;
      savePrefs();
      applyAccent(prefs.accentIdx);
      RG?.toast('थीम: ' + ACCENTS[prefs.accentIdx].name);
    });

    // Voice & Sound Toggles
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

  upgradeCalculator();
  injectFeatureButtons();
})();
