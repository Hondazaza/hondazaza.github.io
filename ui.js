    window.ARMOR_PRESETS = {
      azure:    { id:'azure',    name:'นินจาสายฟ้าคราม',  armor:'#1d4ed8', dark:'#172554', trim:'#e2e8f0', cloth:'#0f172a', energy:'#00e5ff', crest:'crescent', personality:'nimble',     gradL:'linear-gradient(90deg,#1d4ed8,#00e5ff)', gradR:'linear-gradient(270deg,#1d4ed8,#00e5ff)' },
      crimson:  { id:'crimson',  name:'โชกุนเพลิงสุริยัน', armor:'#dc2626', dark:'#450a0a', trim:'#fbbf24', cloth:'#270b0e', energy:'#ff6a00', crest:'horns',    personality:'aggressive', gradL:'linear-gradient(90deg,#b91c1c,#ff6a00)', gradR:'linear-gradient(270deg,#b91c1c,#ff6a00)' },
      emerald:  { id:'emerald',  name:'นักรบมรกตอสูร',   armor:'#059669', dark:'#022c22', trim:'#f59e0b', cloth:'#052e16', energy:'#00e676', crest:'antlers',  personality:'defensive',  gradL:'linear-gradient(90deg,#047857,#00e676)', gradR:'linear-gradient(270deg,#047857,#00e676)' },
      amethyst: { id:'amethyst', name:'จอมยุทธ์ม่วงดารา', armor:'#7c3aed', dark:'#2e1065', trim:'#e2e8f0', cloth:'#1e1035', energy:'#e879f9', crest:'star',     personality:'nimble',     gradL:'linear-gradient(90deg,#6d28d9,#e879f9)', gradR:'linear-gradient(270deg,#6d28d9,#e879f9)' },
      solar:    { id:'solar',    name:'ราชันย์ทองคำขาว',  armor:'#f1f5f9', dark:'#64748b', trim:'#f59e0b', cloth:'#1e293b', energy:'#fbbf24', crest:'sunfan',   personality:'parry',      gradL:'linear-gradient(90deg,#f59e0b,#fde047)', gradR:'linear-gradient(270deg,#f59e0b,#fde047)' },
      obsidian: { id:'obsidian', name:'ยมทูตออบซิเดียน',  armor:'#27272a', dark:'#09090b', trim:'#e11d48', cloth:'#0a0a0c', energy:'#c084fc', crest:'crown',    personality:'aggressive', gradL:'linear-gradient(90deg,#7e22ce,#c084fc)', gradR:'linear-gradient(270deg,#7e22ce,#c084fc)' }
    };

    window.ARENA_PRESETS = {
      moonlit: { id:'moonlit', name:'สังเวียนศิลาแสงจันทร์', skyTop:'#050918', skyMid:'#0f2046', skyBot:'#081126', fog:0x081126, floor:'#0e1b33', rune:'#00e5ff', moon:'#e0f2fe', moonHalo:'rgba(56,189,248,0.42)', pillar:'#1e293b', lantern:'#fbbf24', eclipse:false, bamboo:false },
      crimson: { id:'crimson', name:'ศาลเจ้าจันทราโลหิต',  skyTop:'#14040a', skyMid:'#380c19', skyBot:'#19060c', fog:0x1a060b, floor:'#210c12', rune:'#ff3b5c', moon:'#ff6b6b', moonHalo:'rgba(239,68,68,0.46)', pillar:'#35151d', lantern:'#fb923c', eclipse:true,  bamboo:false },
      jade:    { id:'jade',    name:'ป่าวิญญาณมรกต',       skyTop:'#031410', skyMid:'#0b3a2e', skyBot:'#051c17', fog:0x051c17, floor:'#0b241e', rune:'#00e676', moon:'#a7f3d0', moonHalo:'rgba(16,185,129,0.42)', pillar:'#12352c', lantern:'#6ee7b7', eclipse:false, bamboo:true  },
      astral:  { id:'astral',  name:'แท่นบูชาสุริยันทอง',   skyTop:'#0d0721', skyMid:'#261554', skyBot:'#120a2c', fog:0x110a29, floor:'#1a1133', rune:'#fbbf24', moon:'#fef08a', moonHalo:'rgba(251,191,36,0.46)', pillar:'#2b1d4e', lantern:'#fde047', eclipse:true,  bamboo:false }
    };

    window.WEAPON_PRESETS = {
      katana:     { id:'katana',     name:'คาตานะเงารัตติกาล', icon:'🗡️', shape:'sword', damage:1.00, speed:1.00, range:1.00, color:'#00e5ff', desc:'อาวุธสมดุลทุกสถานการณ์' },
      wakizashi:  { id:'wakizashi',  name:'วากิซาชิสายฟ้า', icon:'🔪', shape:'shortSword', damage:0.82, speed:1.16, range:0.82, color:'#7dd3fc', desc:'เร็ว ปลอดภัย และรีชสั้น' },
      odachi:     { id:'odachi',     name:'โอดาชิจันทรา', icon:'⚔️', shape:'longSword', damage:1.18, speed:0.82, range:1.18, color:'#a5b4fc', desc:'หนัก ระยะไกล ช้ากว่าเล็กน้อย' },
      naginata:   { id:'naginata',   name:'นางินาตาฤๅษี', icon:'🔱', shape:'naginata', damage:1.08, speed:0.92, range:1.38, color:'#22d3ee', desc:'จู่โจมจากระยะไกลเป็นพิเศษ' },
      kusarigama: { id:'kusarigama', name:'คูซาริงามาหมอก', icon:'⛓️', shape:'kusarigama', damage:0.92, speed:1.10, range:1.28, color:'#c084fc', desc:'โซ่ยาว ใช้หลบเลี่ยงได้ดี' },
      kanabo:     { id:'kanabo',     name:'คานาโบ่นอสูร', icon:'🏏', shape:'kanabo', damage:1.34, speed:0.72, range:0.92, color:'#fb7185', desc:'ความเสียหายสูง ออกช้า' },
      yari:       { id:'yari',       name:'ยาริเหล็กเสา', icon:'🦯', shape:'yari', damage:0.96, speed:1.04, range:1.42, color:'#34d399', desc:'พุ่งแทงเร็วและต่อเนื่อง' },
      tachi:      { id:'tachi',      name:'ทาจิสายเลือด', icon:'🗡️', shape:'curvedSword', damage:1.12, speed:0.94, range:1.10, color:'#fb923c', desc:'ดาบโค้งกำลังสูง มีระยะดี' },
      raiden:     { id:'raiden',     name:'เรเดนเพลิงฟ้า', icon:'⚡', shape:'raiden', damage:1.08, speed:1.12, range:1.04, color:'#fde047', desc:'สายฟ้าเร็ว กดดันศัตรูได้ดี' },
      moon:       { id:'moon',       name:'ดาบจักรจันทร์', icon:'🌙', shape:'moonSword', damage:1.22, speed:0.88, range:1.25, color:'#e879f9', desc:'ไม้ตายหนักและตวัดกว้าง' }
    };

    // Level ที่ต้องใช้เพื่อปลดล็อกอาวุธแต่ละชนิด
    window.WEAPON_UNLOCK_LEVELS = {
      katana:1, wakizashi:2, odachi:3, naginata:4, kusarigama:5,
      kanabo:6, yari:7, tachi:8, raiden:10, moon:12
    };

    window.ACHIEVEMENTS = [
      { id:'first_win',    title:'ชัยชนะครั้งแรก',       desc:'ชนะการประลองโหมดดวลเดี่ยว 1v1',       icon:'👑' },
      { id:'parry_master', title:'จ้าวแห่งการปัดดาบ',    desc:'ปัดดาบสมบูรณ์ครบ 5 ครั้ง',            icon:'🛡️' },
      { id:'clash_war',    title:'ศึกปะทะโลหะ',          desc:'เกิดการปะทะดาบกลางอากาศ 3 ครั้ง',      icon:'⚔️' },
      { id:'style_sss',    title:'ลีลาขั้นเทพ SSS',       desc:'ทำระดับสไตล์ SSS ในคอมโบเดียว',        icon:'✨' },
      { id:'boss_slayer',  title:'ผู้พิชิตขุนพล เวฟ 5',  desc:'ผ่านเวฟที่ 5 ในโหมดเอาชีวิตรอด',       icon:'💀' },
      { id:'runner_1000',  title:'ตำนานเงาพันเมตร',      desc:'วิ่งไกลเกิน 1,000 เมตรในรอบเดียว',     icon:'⚡' },
      { id:'fever_trig',   title:'คลั่งแสงจันทร์',        desc:'เปิดใช้งานโหมด Fever ในโหมดวิ่ง',      icon:'🔥' },
      { id:'eclipse_fin',  title:'ดาบผ่าจันทร์ทมิฬ',     desc:'ปล่อยท่าไม้ตายผ่าจันทร์ทมิฬสำเร็จ',    icon:'🌙' },
      { id:'time_hunter',  title:'นักล่าในความมืด',      desc:'กำจัดศัตรู 5 ตัวในโหมดจับเวลา 60s',    icon:'⏳' },
      { id:'collector',    title:'จอมยุทธ์มากเกราะ',     desc:'ทดลองสวมชุดเกราะอย่างน้อย 4 สไตล์',    icon:'🎭' }
    ];

    function safeLoad(k, fb) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch (e) { return fb; } }
    function safeSave(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

    const defaultCareer = {
      wins:0, kos:0, parries:0, clashes:0, ults:0,
      bestWave:0, bestKills:0, bestRunnerScore:0, bestRunnerDist:0,
      armorsUsed:{ azure:true }, achievements:{},
      level:1, exp:0, totalExp:0
    };

    window.GameState = {
      p1Color: 'azure',
      p2Color: 'crimson',
      arena: 'moonlit',
      difficulty: 'medium',
      mode: 'duel',
      quality: 'high',
      activeEngine: '2d',
      lastRenderError: '',
      active: false,
      paused: false,
      sfxOn: true,
      bgmOn: true,
      showControls: true,
      dummyMode: 'stand',
      p1Weapon: safeLoad('nsf3d_gm_v1_weapon', 'katana'),
      career: Object.assign({}, defaultCareer, safeLoad('nsf3d_gm_v1_career', {}))
    };

    // ย้ายข้อมูลเซฟเก่าให้รองรับระบบ Level โดยไม่ลบสถิติเดิม
    window.GameState.career = Object.assign({}, defaultCareer, window.GameState.career || {});
    window.GameState.career.armorsUsed = Object.assign({ azure:true }, window.GameState.career.armorsUsed || {});
    window.GameState.career.achievements = Object.assign({}, window.GameState.career.achievements || {});
    window.GameState.career.level = Math.max(1, Math.floor(Number(window.GameState.career.level) || 1));
    window.GameState.career.exp = Math.max(0, Number(window.GameState.career.exp) || 0);
    window.GameState.career.totalExp = Math.max(0, Number(window.GameState.career.totalExp) || 0);

    window.showToast = function (msg) {
      const layer = document.getElementById('toast-layer'); if (!layer) return;
      const el = document.createElement('div');
      el.className = 'toast-msg';
      el.textContent = msg;
      layer.appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2900);
    };

    window.saveCareer = function () { safeSave('nsf3d_gm_v1_career', window.GameState.career); };

    window.getExpRequired = function (level) {
      const lv = Math.max(1, Math.floor(Number(level) || 1));
      return 100 + (lv - 1) * 50;
    };

    window.getPlayerRank = function (level) {
      const lv = Math.max(1, Math.floor(Number(level) || 1));
      if (lv >= 30) return { name:'ตำนานเงารัตติกาล', icon:'👑' };
      if (lv >= 20) return { name:'จักรพรรดินักดาบ', icon:'🐉' };
      if (lv >= 15) return { name:'แม่ทัพปีศาจ', icon:'🔥' };
      if (lv >= 10) return { name:'ซามูไรชั้นสูง', icon:'⚔️' };
      if (lv >= 5) return { name:'นักรบชำนาญการ', icon:'🛡️' };
      return { name:'ผู้ฝึกหัด', icon:'🌱' };
    };

    window.refreshPlayerProgress = function () {
      const c = window.GameState.career;
      const required = window.getExpRequired(c.level);
      const rank = window.getPlayerRank(c.level);
      const percent = Math.max(0, Math.min(100, (c.exp / required) * 100));
      const levelEl = document.getElementById('player-level');
      const expTextEl = document.getElementById('player-exp-text');
      const expFillEl = document.getElementById('player-exp-fill');
      const rankEl = document.getElementById('player-rank');
      if (levelEl) levelEl.textContent = String(c.level);
      if (expTextEl) expTextEl.textContent = c.exp + ' / ' + required + ' EXP';
      if (expFillEl) expFillEl.style.width = percent + '%';
      if (rankEl) rankEl.textContent = rank.icon + ' ' + rank.name;
      return { level:c.level, exp:c.exp, required:required, rank:rank, percent:percent };
    };

    window.addPlayerExp = function (amount) {
      const gain = Number(amount);
      if (!Number.isFinite(gain) || gain <= 0) return null;
      const c = window.GameState.career;
      c.level = Math.max(1, Math.floor(Number(c.level) || 1));
      c.exp = Math.max(0, Number(c.exp) || 0);
      c.totalExp = Math.max(0, Number(c.totalExp) || 0);
      c.exp += Math.floor(gain);
      c.totalExp += Math.floor(gain);
      let levelsGained = 0;
      while (c.exp >= window.getExpRequired(c.level)) {
        c.exp -= window.getExpRequired(c.level);
        c.level += 1;
        levelsGained += 1;
      }
      window.saveCareer();
      window.refreshPlayerProgress();
      if (levelsGained > 0) {
        const rank = window.getPlayerRank(c.level);
        window.showToast('⬆️ LEVEL UP! ระดับ ' + c.level + ' • ' + rank.name);
        const shop = document.getElementById('weapon-shop-modal');
        if (shop && !shop.classList.contains('modal-hidden')) window.openWeaponShop();
      } else {
        window.showToast('✨ ได้รับ ' + Math.floor(gain) + ' EXP');
      }
      return {
        gained:Math.floor(gain), level:c.level, exp:c.exp,
        required:window.getExpRequired(c.level), levelsGained:levelsGained
      };
    };

    // เรียกจากจุดจบการแข่งขัน: awardMatchExp({ won:true, mode:'duel', score:0 })
    window.awardMatchExp = function (result) {
      result = result || {};
      const mode = result.mode || window.GameState.mode;
      if (mode === 'training' || mode === 'versus2p') return null;
      let reward = 50;
      if (result.won === true) reward += 50;
      const score = Number(result.score);
      if (mode === 'runner' && Number.isFinite(score) && score > 0) {
        reward += Math.floor(score / 100);
      } else if (mode === 'survival' && Number.isFinite(score) && score > 0) {
        reward += Math.min(100, score * 8);
      } else if (mode === 'timeattack' && Number.isFinite(score) && score > 0) {
        reward += Math.min(120, score * 6);
      }
      return window.addPlayerExp(reward);
    };

    window.unlockAchievement = function (id, out) {
      if (!window.GameState.career.achievements) window.GameState.career.achievements = {};
      if (!window.GameState.career.achievements[id]) {
        window.GameState.career.achievements[id] = true;
        window.saveCareer();
        const a = window.ACHIEVEMENTS.find(function (x) { return x.id === id; });
        if (a) {
          window.showToast('🏆 ปลดล็อก: ' + a.icon + ' ' + a.title);
          if (Array.isArray(out)) out.push(a.icon + ' ' + a.title);
        }
      }
    };

    window.syncHudColors = function () {
      const p1 = window.ARMOR_PRESETS[window.GameState.p1Color] || window.ARMOR_PRESETS.azure;
      const p2 = window.ARMOR_PRESETS[window.GameState.p2Color] || window.ARMOR_PRESETS.crimson;
      const b1 = document.getElementById('p1-hp-bar'), b2 = document.getElementById('p2-hp-bar');
      const d1 = document.getElementById('p1-hud-dot'), d2 = document.getElementById('p2-hud-dot');
      if (b1) b1.style.background = p1.gradL;
      if (b2) b2.style.background = p2.gradR;
      if (d1) { d1.style.background = p1.energy; d1.style.boxShadow = '0 0 8px ' + p1.energy; }
      if (d2) { d2.style.background = p2.energy; d2.style.boxShadow = '0 0 8px ' + p2.energy; }
    };

    window.refreshMenuRecords = function () {
      const c = window.GameState.career;
      const bw = document.getElementById('menu-best-wave');
      const bk = document.getElementById('menu-best-kills');
      const br = document.getElementById('menu-best-runner');
      if (bw) bw.textContent = 'เวฟ: ' + (c.bestWave || 0);
      if (bk) bk.textContent = 'สถิติ: ' + (c.bestKills || 0);
      if (br) br.textContent = 'สถิติ: ' + (c.bestRunnerScore || 0).toLocaleString();
      window.refreshPlayerProgress();
    };

    window.selectArmor = function (side, key) {
      const p = window.ARMOR_PRESETS[key]; if (!p) return;
      if (side === 'p1') {
        window.GameState.p1Color = key;
        const l = document.getElementById('p1-color-label'); if (l) l.textContent = p.name;
        if (!window.GameState.career.armorsUsed) window.GameState.career.armorsUsed = {};
        window.GameState.career.armorsUsed[key] = true;
        if (Object.keys(window.GameState.career.armorsUsed).length >= 4) window.unlockAchievement('collector');
        window.saveCareer();
      } else {
        window.GameState.p2Color = key;
        const l = document.getElementById('p2-color-label'); if (l) l.textContent = p.name;
      }
      document.querySelectorAll('.' + side + '-swatch').forEach(function (btn) {
        const m = btn.getAttribute('data-color') === key;
        btn.style.borderColor = m ? '#ffffff' : '#334155';
        btn.style.transform = m ? 'scale(1.16)' : 'scale(1)';
        btn.style.boxShadow = m ? ('0 0 12px ' + p.energy) : 'none';
      });
      window.syncHudColors();
      if (window.GameEngine && window.GameEngine.updateColors) window.GameEngine.updateColors();
    };

    window.selectArena = function (key) {
      if (!window.ARENA_PRESETS[key]) return;
      window.GameState.arena = key;
      document.querySelectorAll('.arena-btn').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-arena') === key);
      });
      if (window.GameEngine && window.GameEngine.applyArena) window.GameEngine.applyArena(key);
    };

    window.selectDifficulty = function (key) {
      window.GameState.difficulty = key;
      document.querySelectorAll('.diff-btn').forEach(function (btn) {
        btn.classList.toggle('active', btn.getAttribute('data-diff') === key);
      });
    };

    window.setQuality = function (q) {
      window.GameState.quality = q;
      const lbl = q === 'high' ? 'สูง' : q === 'medium' ? 'กลาง' : 'ลื่นไหล';
      const b = document.getElementById('btn-menu-quality'); if (b) b.textContent = '⚙️ กราฟิก: ' + lbl;
      if (window.GameEngine && window.GameEngine.applyQuality) window.GameEngine.applyQuality(q);
    };
    window.cycleQuality = function () {
      const order = ['high', 'medium', 'low'];
      window.setQuality(order[(order.indexOf(window.GameState.quality) + 1) % order.length]);
    };

    window.toggleSFX = function () {
      window.GameState.sfxOn = !window.GameState.sfxOn;
      const t = window.GameState.sfxOn ? '🔊 SFX' : '🔇 SFX';
      const a = document.getElementById('btn-menu-sfx'), b = document.getElementById('btn-hud-sfx');
      if (a) a.textContent = t; if (b) b.textContent = t;
    };
    window.toggleBGM = function () {
      window.GameState.bgmOn = !window.GameState.bgmOn;
      const t = window.GameState.bgmOn ? '🎵 BGM' : '🎵 ปิด';
      const a = document.getElementById('btn-menu-bgm'), b = document.getElementById('btn-hud-bgm');
      if (a) a.textContent = t; if (b) b.textContent = t;
      if (window.GameEngine && window.GameEngine.syncBgm) window.GameEngine.syncBgm();
    };
    window.toggleControls = function () {
      window.GameState.showControls = !window.GameState.showControls;
      const pad = document.getElementById('touch-controls');
      if (pad) pad.classList.toggle('hidden', !window.GameState.showControls || window.GameState.mode === 'versus2p');
    };
    window.openWeaponShop = function () {
      const list = document.getElementById('weapon-list');
      if (list) {
        list.innerHTML = Object.values(window.WEAPON_PRESETS).map(function (weapon) {
          const selected = window.GameState.p1Weapon === weapon.id;
          const requiredLevel = window.WEAPON_UNLOCK_LEVELS[weapon.id] || 1;
          const unlocked = window.GameState.career.level >= requiredLevel;
          const stateText = unlocked ? (selected ? '✓ ใช้แล้ว' : 'เลือก') : '🔒 Level ' + requiredLevel;
          return '<button type="button" class="weapon-card ' + (selected ? 'active' : '') + (unlocked ? '' : ' locked') + '"' +
            (unlocked ? ' onclick="window.selectWeapon(\'' + weapon.id + '\')"' : ' disabled aria-disabled="true"') + '>' +
            '<span class="weapon-icon">' + weapon.icon + '</span>' +
            '<span class="weapon-info"><strong>' + weapon.name + '</strong><small>' + weapon.desc + '</small>' +
            '<span class="weapon-stats"><b>พลัง ' + Math.round(weapon.damage * 100) + '%</b><b>เร็ว ' + Math.round(weapon.speed * 100) + '%</b><b>ระยะ ' + Math.round(weapon.range * 100) + '%</b></span></span>' +
            '<span class="weapon-selected">' + stateText + '</span></button>';
        }).join('');
      }
      const modal = document.getElementById('weapon-shop-modal');
      if (modal) modal.classList.remove('modal-hidden');
    };
    window.closeWeaponShop = function () {
      const modal = document.getElementById('weapon-shop-modal');
      if (modal) modal.classList.add('modal-hidden');
    };
    window.selectWeapon = function (weaponId) {
      if (!window.WEAPON_PRESETS[weaponId]) return;
      const requiredLevel = window.WEAPON_UNLOCK_LEVELS[weaponId] || 1;
      if (window.GameState.career.level < requiredLevel) {
        window.showToast('🔒 ต้องมี Level ' + requiredLevel + ' เพื่อปลดล็อกอาวุธนี้');
        return;
      }
      window.GameState.p1Weapon = weaponId;
      safeSave('nsf3d_gm_v1_weapon', weaponId);
        if (window.GameEngine && window.GameEngine.updateColors) window.GameEngine.updateColors();
      window.showToast('เลือกอาวุธ: ' + window.WEAPON_PRESETS[weaponId].name);
      window.openWeaponShop();
    };

    window.toggleRenderer = function () {
      if (window.GameEngine && window.GameEngine.toggleRenderer) window.GameEngine.toggleRenderer();
    };

    window.startMode = function (mode) {
      window.GameState.mode = mode;
      window.GameState.active = true;
      window.GameState.paused = false;
      ['main-menu', 'pause-modal', 'end-modal', 'stats-modal'].forEach(function (id) {
        const el = document.getElementById(id); if (el) el.classList.add('modal-hidden');
      });
      const hud = document.getElementById('hud-layer'); if (hud) hud.classList.remove('hidden');
      const pad = document.getElementById('touch-controls');
      if (pad) pad.classList.toggle('hidden', !window.GameState.showControls || mode === 'versus2p');
      window.syncHudColors();
      if (window.GameEngine && window.GameEngine.startMatch) window.GameEngine.startMatch(mode);
    };

    window.restartMatch = function () { window.startMode(window.GameState.mode); };
    window.togglePause = function () {
      if (!window.GameState.active) return;
      if (window.GameState.paused) window.resumeGame();
      else {
        window.GameState.paused = true;
        const p = document.getElementById('pause-modal'); if (p) p.classList.remove('modal-hidden');
      }
    };
    window.resumeGame = function () {
      window.GameState.paused = false;
      const p = document.getElementById('pause-modal'); if (p) p.classList.add('modal-hidden');
    };
    window.returnToMenu = function () {
      window.GameState.active = false;
      window.GameState.paused = false;
      ['hud-layer'].forEach(function (id) { const e = document.getElementById(id); if (e) e.classList.add('hidden'); });
      ['pause-modal', 'end-modal', 'stats-modal'].forEach(function (id) { const e = document.getElementById(id); if (e) e.classList.add('modal-hidden'); });
      const m = document.getElementById('main-menu'); if (m) m.classList.remove('modal-hidden');
      window.refreshMenuRecords();
      if (window.GameEngine && window.GameEngine.resetToShowcase) window.GameEngine.resetToShowcase();
    };
    window.openStats = function () {
      const c = window.GameState.career;
      const g = document.getElementById('lifetime-stats-grid');
      if (g) {
        const rank = window.getPlayerRank(c.level);
        const expRequired = window.getExpRequired(c.level);
        g.innerHTML =
          '<div><div style="font-size:11px;color:#94a3b8;">Level / Rank</div><div style="font-size:18px;font-weight:900;color:#fcd34d;">Lv. ' + c.level + ' • ' + rank.name + '</div></div>' +
          '<div><div style="font-size:11px;color:#94a3b8;">EXP ปัจจุบัน</div><div style="font-size:18px;font-weight:900;color:#67e8f9;">' + c.exp + ' / ' + expRequired + '</div></div>' +
          '<div><div style="font-size:11px;color:#94a3b8;">EXP สะสมทั้งหมด</div><div style="font-size:18px;font-weight:900;color:#c084fc;">' + c.totalExp.toLocaleString() + '</div></div>' +
          '<div><div style="font-size:11px;color:#94a3b8;">ชนะทั้งหมด</div><div style="font-size:18px;font-weight:900;color:#67e8f9;">' + (c.wins || 0) + '</div></div>' +
          '<div><div style="font-size:11px;color:#94a3b8;">น็อกเอาต์</div><div style="font-size:18px;font-weight:900;color:#fb7185;">' + (c.kos || 0) + '</div></div>' +
          '<div><div style="font-size:11px;color:#94a3b8;">ปัดดาบสมบูรณ์</div><div style="font-size:18px;font-weight:900;color:#fcd34d;">' + (c.parries || 0) + '</div></div>' +
          '<div><div style="font-size:11px;color:#94a3b8;">เวฟสูงสุด</div><div style="font-size:18px;font-weight:900;color:#c084fc;">' + (c.bestWave || 0) + '</div></div>' +
          '<div><div style="font-size:11px;color:#94a3b8;">คะแนนวิ่งสูงสุด</div><div style="font-size:18px;font-weight:900;color:#6ee7b7;">' + (c.bestRunnerScore || 0).toLocaleString() + '</div></div>' +
          '<div><div style="font-size:11px;color:#94a3b8;">ระยะทางวิ่งสูงสุด</div><div style="font-size:18px;font-weight:900;color:#7dd3fc;">' + (c.bestRunnerDist || 0) + ' ม.</div></div>';
      }
      const list = document.getElementById('achievements-list');
      if (list) {
        const ach = c.achievements || {};
        list.innerHTML = window.ACHIEVEMENTS.map(function (a) {
          const ok = !!ach[a.id];
          return '<div class="ach-item ' + (ok ? 'unlocked' : '') + '"><span style="font-size:24px;">' + a.icon + '</span><div><div style="font-size:12px;font-weight:800;color:' + (ok ? '#fcd34d' : '#e2e8f0') + ';">' + a.title + (ok ? ' ✓' : '') + '</div><div style="font-size:10px;color:#94a3b8;">' + a.desc + '</div></div></div>';
        }).join('');
      }
      const sm = document.getElementById('stats-modal'); if (sm) sm.classList.remove('modal-hidden');
    };
    window.closeStats = function () { const sm = document.getElementById('stats-modal'); if (sm) sm.classList.add('modal-hidden'); };

    window.setDummyMode = function (val) {
      window.GameState.dummyMode = val;
      document.querySelectorAll('.dummy-btn').forEach(function (b) { b.classList.remove('active'); });
      const act = document.getElementById('dummy-' + val); if (act) act.classList.add('active');
    };
    window.resetTrainingState = function () { if (window.GameEngine && window.GameEngine.resetTraining) window.GameEngine.resetTraining(); };

    window.selectArmor('p1', window.GameState.p1Color);
    window.selectArmor('p2', window.GameState.p2Color);
    window.selectArena(window.GameState.arena);
    window.selectDifficulty(window.GameState.difficulty);
    window.refreshMenuRecords();
    window.saveCareer();
