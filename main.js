    (function () {
      'use strict';

      function hexToInt(hex) { return parseInt(String(hex || '#00e5ff').replace('#', ''), 16) || 0x00e5ff; }
      function safeNum(v, fb) { return Number.isFinite(v) ? v : (fb || 0); }
      function safeRad(r) { return Math.max(0.1, Number.isFinite(r) ? r : 0.1); }
      function damp(cur, tgt, lambda, dt) { return cur + (tgt - cur) * (1 - Math.exp(-lambda * dt)); }
      function easeInBack(t) { const c1 = 1.70158, c3 = c1 + 1; return c3 * t * t * t - c1 * t * t; }
      function easeOutExpo(t) { return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); }

      function roundedRectPath(ctx, x, y, w, h, r) {
        const rr = Math.max(0, Math.min(safeRad(r), Math.abs(w) / 2, Math.abs(h) / 2));
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + w - rr, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
        ctx.lineTo(x + w, y + h - rr);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
        ctx.lineTo(x + rr, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
        ctx.lineTo(x, y + rr);
        ctx.quadraticCurveTo(x, y, x + rr, y);
        ctx.closePath();
      }

      const fbCanvas = document.getElementById('fallback-canvas');
      const glCanvas = document.getElementById('webgl-canvas');
      const fbCtx = fbCanvas ? fbCanvas.getContext('2d') : null;

      function setActiveCanvas(engine) {
        window.GameState.activeEngine = engine;
        if (fbCanvas && glCanvas) {
          if (engine === '3d') {
            glCanvas.className = window.GameState.mode === 'runner' ? 'runner-3d-active' : 'canvas-hidden';
            fbCanvas.className = window.GameState.mode === 'runner' ? 'canvas-hidden' : '';
          } else {
            glCanvas.className = 'canvas-hidden';
            fbCanvas.className = '';
          }
        }
        const badge = document.getElementById('engine-status-badge');
        if (badge) {
          badge.textContent = (engine === '3d') ? 'โหมด 3D WebGL' : 'โหมด 2.5D HD';
          badge.className = (engine === '3d') ? 'engine-btn webgl' : 'engine-btn';
        }
      }

      let curW = 0, curH = 0, curDpr = 1;
      function getDpr() {
        const q = window.GameState.quality, dev = window.devicePixelRatio || 1;
        return q === 'low' ? 1.0 : q === 'medium' ? Math.min(dev, 1.5) : Math.min(dev, 2.0);
      }
      function ensureCanvasSize() {
        const w = Math.max(window.innerWidth || 1280, 320);
        const h = Math.max(window.innerHeight || 720, 240);
        const dpr = getDpr();
        if (w !== curW || h !== curH || dpr !== curDpr || (fbCanvas && fbCanvas.width === 0)) {
          curW = w; curH = h; curDpr = dpr;
          if (fbCanvas) { fbCanvas.width = Math.round(w * dpr); fbCanvas.height = Math.round(h * dpr); }
          if (Engine3D.ready && Engine3D.renderer && Engine3D.camera) {
            try {
              Engine3D.renderer.setPixelRatio(dpr);
              Engine3D.renderer.setSize(w, h, false);
              Engine3D.camera.aspect = w / h;
              Engine3D.camera.updateProjectionMatrix();
            } catch (e) {}
          }
        }
        return { w: curW, h: curH, dpr: curDpr };
      }

      /* Procedural Japanese Web Audio Synth (Hirajoshi scale + taiko + FM metal clash) */
      const SoundFX = {
        ctx: null, bgmTimer: null,
        init() {
          try {
            if (!this.ctx) {
              const AC = window.AudioContext || window.webkitAudioContext;
              if (AC) this.ctx = new AC();
            }
            if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(function () {});
          } catch (e) {}
        },
        syncBgm() {
          try {
            if (!window.GameState.bgmOn) { if (this.bgmTimer) { clearInterval(this.bgmTimer); this.bgmTimer = null; } return; }
            if (this.bgmTimer) return;
            // Japanese Hirajoshi pentatonic scale (D, E, F, A, Bb)
            const notes = [293.66, 329.63, 349.23, 440.0, 466.16, 440.0, 349.23, 293.66];
            let i = 0;
            this.bgmTimer = setInterval(() => {
              if (!window.GameState.bgmOn || !this.ctx || this.ctx.state !== 'running') return;
              try {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(notes[i % notes.length], now);
                g.gain.setValueAtTime(0.0001, now);
                g.gain.linearRampToValueAtTime(0.032, now + 0.04);
                g.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);
                osc.connect(g); g.connect(this.ctx.destination);
                osc.start(now); osc.stop(now + 1.2);
                if (i % 4 === 0) this.taiko(0.045);
                i++;
              } catch (e) {}
            }, 950);
          } catch (e) {}
        },
        taiko(vol) {
          if (!window.GameState.sfxOn && vol > 0.06) return;
          try {
            this.init(); if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
            osc.type = 'sine'; osc.frequency.setValueAtTime(98, now); osc.frequency.exponentialRampToValueAtTime(38, now + 0.42);
            g.gain.setValueAtTime(vol || 0.22, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
            osc.connect(g); g.connect(this.ctx.destination); osc.start(now); osc.stop(now + 0.48);
          } catch (e) {}
        },
        shing() { this.tone(1850, 2600, 0.22, 'sine', 0.14); this.tone(1100, 1900, 0.18, 'triangle', 0.09); },
        tone(f1, f2, dur, type, vol) {
          if (!window.GameState.sfxOn) return;
          try {
            this.init(); if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator(), g = this.ctx.createGain();
            osc.type = type || 'sine';
            osc.frequency.setValueAtTime(Math.max(20, f1), now);
            osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
            g.gain.setValueAtTime(vol || 0.12, now);
            g.gain.exponentialRampToValueAtTime(0.001, now + dur);
            osc.connect(g); g.connect(this.ctx.destination); osc.start(now); osc.stop(now + dur);
          } catch (e) {}
        },
        swing(step) { const f = [680, 610, 820, 340, 250, 920][step] || 560; this.tone(f, f * 0.24, step >= 3 ? 0.22 : 0.13, 'triangle', 0.14); },
        hit(heavy, fin) { this.tone(heavy ? 240 : 320, fin ? 42 : 55, fin ? 0.34 : 0.16, 'sawtooth', fin ? 0.2 : 0.15); if (fin) this.taiko(0.18); },
        block() { this.tone(920, 610, 0.12, 'square', 0.09); },
        clash() { this.tone(1680, 920, 0.26, 'sawtooth', 0.18); this.tone(2380, 1540, 0.3, 'sine', 0.16); },
        parry() { this.tone(1420, 2140, 0.32, 'sine', 0.22); this.tone(980, 1480, 0.26, 'triangle', 0.12); },
        guardBreak() { this.tone(520, 78, 0.4, 'sawtooth', 0.22); this.taiko(0.2); },
        ultimate() { this.taiko(0.28); this.tone(140, 740, 0.4, 'sawtooth', 0.18); this.shing(); },
        dash() { this.tone(260, 660, 0.14, 'sine', 0.1); },
        jump() { this.tone(260, 600, 0.14, 'sine', 0.11); },
        slide() { this.tone(180, 92, 0.18, 'triangle', 0.1); },
        orb(streak) { const pent = [587.33, 659.25, 698.46, 880.0, 932.33, 1174.66]; const f = pent[(streak || 0) % pent.length]; this.tone(f, f * 1.12, 0.12, 'sine', 0.12); },
        graze() { this.tone(1240, 1680, 0.14, 'sine', 0.12); },
        fever() { this.taiko(0.24); this.tone(587.33, 1174.66, 0.35, 'triangle', 0.16); },
        shatter() { this.tone(440, 110, 0.22, 'sawtooth', 0.18); },
        gong() { this.taiko(0.25); this.tone(784, 760, 0.52, 'sine', 0.18); }
      };

      /* Complete Moveset (incl. Air-Launch, Ground-Bounce, Dash Iai Pierce, Ultimate) */
      function getP1WeaponStats() {
        return window.WEAPON_PRESETS && window.WEAPON_PRESETS[window.GameState.p1Weapon]
          ? window.WEAPON_PRESETS[window.GameState.p1Weapon]
          : (window.WEAPON_PRESETS ? window.WEAPON_PRESETS.katana : { damage:1, speed:1, range:1, color:'#00e5ff' });
      }

      const ATTACK_DATA = {
        SLASH_1:   { startup:0.06, active:0.09,  recovery:0.14, dmg:8,  guard:10, spirit:9,  stun:0.22, knockback:3.4, lunge:5.0,  reach:2.5,  heavy:false, fin:false, glint:'#7dd3fc', hitstop:0.055, nextL:'SLASH_2', nextH:'CLEAVE_1' },
        SLASH_2:   { startup:0.07, active:0.095, recovery:0.16, dmg:10, guard:13, spirit:11, stun:0.26, knockback:4.5, lunge:6.0,  reach:2.6,  heavy:false, fin:false, glint:'#ffffff', hitstop:0.06,  nextL:'SLASH_3', nextH:'CLEAVE_1' },
        SLASH_3:   { startup:0.09, active:0.125, recovery:0.24, dmg:14, guard:18, spirit:15, stun:0.42, knockback:7.6, lift:8.8, lunge:6.8, reach:2.75, heavy:true,  fin:true,  glint:'#fde047', hitstop:0.075, nextL:null, nextH:null },
        CLEAVE_1:  { startup:0.11, active:0.12,  recovery:0.21, dmg:14, guard:24, spirit:14, stun:0.34, knockback:5.8, lunge:6.2,  reach:2.82, heavy:true,  fin:false, glint:'#fbbf24', hitstop:0.068, bounce:true, nextL:'SLASH_2', nextH:'CLEAVE_2' },
        CLEAVE_2:  { startup:0.12, active:0.16,  recovery:0.28, dmg:19, guard:28, spirit:18, stun:0.48, knockback:10.5,lift:5.2, lunge:7.2, reach:3.05, heavy:true,  fin:true,  glint:'#fb923c', hitstop:0.085, wallBounce:true, nextL:null, nextH:null },
        IAI_LUNGE: { startup:0.07, active:0.14,  recovery:0.20, dmg:15, guard:20, spirit:14, stun:0.34, knockback:6.4, lunge:13.5, reach:3.1,  heavy:true,  fin:false, glint:'#67e8f9', hitstop:0.07,  nextL:'SLASH_2', nextH:'CLEAVE_2' },
        ULTIMATE:  { startup:0.16, active:0.24,  recovery:0.24, dmg:30, guard:50, spirit:0,  stun:0.6,  knockback:12.5,lift:6.0, lunge:13.8, reach:4.1,  heavy:true,  fin:true,  glint:'#f43f5e', hitstop:0.11, isUlt:true, wallBounce:true, nextL:null, nextH:null }
      };

      function createFighter(x, facing) {
        return {
          x: x, y: 0, z: 0, vx: 0, vy: 0, vz: 0,
          hp: 100, maxHp: 100, guard: 100, spirit: 0,
          state: 'IDLE', attackKey: null, phase: 'STARTUP',
          phaseTimer: 0, phaseDuration: 0.1, stateTimer: 0, hasHit: false,
          bufferAction: null, bufferTimer: 0, guardHeldTime: 0,
          dashAttackWindow: 0, stylePts: 0,
          comboCount: 0, comboDmg: 0, hitFlash: 0, jitter: 0, invuln: 0,
          facing: facing, yaw: facing > 0 ? Math.PI / 2 : -Math.PI / 2, spinAngle: 0,
          dmgDealt: 0, hits: 0, parries: 0, clashes: 0, ults: 0,
          aiTimer: 1.0, aiChoice: 'WAIT',
          slash: { active: false }, shield: { active: false },
          glint: { active: false, color: '#ffffff', timer: 0 },
          trail: [], afterimages: [],
          scarf: [{ x:x, y:1.3 }, { x:x-facing*0.2, y:1.25 }, { x:x-facing*0.4, y:1.2 }, { x:x-facing*0.6, y:1.15 }, { x:x-facing*0.8, y:1.1 }],
          pose: { hipY: 0.96, lHipX: 0 }
        };
      }

      const LANE_WIDTH = 2.35;
      const COLOR_CYCLE = ['crimson', 'amethyst', 'emerald', 'solar', 'obsidian', 'azure'];
      const ARENA_CYCLE = ['moonlit', 'crimson', 'jade', 'astral'];

      const Match = {
        round: 1, timer: 99, timerAccum: 0, introTimer: 0,
        p1Wins: 0, p2Wins: 0, wave: 1, kills: 0, maxCombo: 0,
        roundOver: false, floorPulse: { active:false, color:'#00e5ff', timer:0 },
        hitstop: { active: false, timer: 0 },
        clash: { active: false, timer: 0 },
        slowmo: { active: false, timer: 0, scale: 1 },
        ultCutIn: { active: false, timer: 0, owner: null, color: '#00e5ff' },
        delayedCuts: [],
        p1: createFighter(-2.9, 1),
        p2: createFighter(2.9, -1),
        particles: [], dust: [], flares: [], shockwaves: [], afterimages: [],
        runner: {
          lane: 0, lanePos: 0, prevLane: 0, x: 0, y: 0, vy: 0, grounded: true,
          slideTimer: 0, slashTimer: 0, slashCooldown: 0,
          invuln: 0, thunderTimer: 0, feverTimer: 0,
          shields: 3, maxShields: 3, coins: 0, crystalsBroken: 0,
          graceTimer: 3.0, hitFlash: 0,
          baseSpeed: 24.0, speed: 24.0, distance: 0, score: 0,
          orbStreak: 0, mult: 1, trackOffset: 0,
          spawnDistAccum: 0, nextWaveGap: 24.0, waveIndex: 0,
          zoneIdx: 0, stageText: 'ด่าน 1 • มหานครแสงตะวัน', entities: [],
          reset() {
            this.lane = 0; this.lanePos = 0; this.prevLane = 0;
            this.x = 0; this.y = 0; this.vy = 0; this.grounded = true;
            this.slideTimer = 0; this.slashTimer = 0; this.slashCooldown = 0;
            this.invuln = 0; this.thunderTimer = 0; this.feverTimer = 0;
            this.shields = 3; this.maxShields = 3; this.coins = 0; this.crystalsBroken = 0;
            this.graceTimer = 3.0; this.hitFlash = 0;
            this.baseSpeed = 24.0; this.speed = 24.0; this.distance = 0; this.score = 0;
            this.orbStreak = 0; this.mult = 1; this.trackOffset = 0;
            this.spawnDistAccum = 0; this.nextWaveGap = 24.0; this.waveIndex = 0;
            this.zoneIdx = 0; this.stageText = 'ด่าน 1 • มหานครแสงตะวัน'; this.entities = [];
          }
        }
      };

      const Runner = Match.runner;

      /* Stationary starfield & calm low ambient fireflies */
      const STARS = [];
      for (let i = 0; i < 120; i++) STARS.push({ nx: Math.random(), ny: Math.random() * 0.54, r: 0.7 + Math.random() * 1.4, a: 0.35 + Math.random() * 0.6 });
      const FIREFLIES = [];
      for (let i = 0; i < 18; i++) FIREFLIES.push({ x: (Math.random() - 0.5) * 16, y: 0.2 + Math.random() * 1.4, phase: Math.random() * Math.PI * 2 });

      function project2D(wx, wy, wz) {
        const w = Math.max(curW || 1280, 320), h = Math.max(curH || 720, 240);
        const depth = Math.max(4.5, 14.5 + safeNum(wz, 0));
        const scale = (Math.min(w, h) * 0.96) / depth;
        return { sx: w * 0.5 + safeNum(wx, 0) * scale, sy: h * 0.72 - safeNum(wy, 0) * scale + safeNum(wz, 0) * scale * 0.24, scale: Math.max(0.1, scale) };
      }

      function showBanner(msg) {
        const wrap = document.getElementById('banner-layer'), txt = document.getElementById('banner-text');
        if (!wrap || !txt) return;
        txt.textContent = msg; wrap.classList.remove('hidden');
        txt.classList.remove('animate-banner'); void txt.offsetWidth; txt.classList.add('animate-banner');
        clearTimeout(wrap._t); wrap._t = setTimeout(function () { wrap.classList.add('hidden'); }, 1180);
      }

      function spawnDamageText(wx, wz, text, color) {
        const layer = document.getElementById('floating-damage-layer'); if (!layer) return;
        const pt = project2D(wx, 2.08, wz);
        const el = document.createElement('div'); el.className = 'dmg-popup';
        el.style.left = Math.max(44, Math.min(curW - 44, pt.sx)) + 'px';
        el.style.top = Math.max(70, Math.min(curH - 70, pt.sy)) + 'px';
        el.style.color = color || '#00e5ff'; el.textContent = text;
        layer.appendChild(el);
        setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 920);
      }

      function maxParticles() { return window.GameState.quality === 'low' ? 18 : window.GameState.quality === 'medium' ? 32 : 52; }
      function spawnSparks(wx, wy, wz, color, count) {
        const n = Math.min(count || 12, maxParticles());
        for (let i = 0; i < n; i++) {
          const ang = Math.random() * Math.PI * 2, spd = 3.2 + Math.random() * 8.8;
          Match.particles.push({ active:true, x:wx, y:wy, z:wz, vx:Math.cos(ang)*spd, vy:1.6+Math.random()*6.4, vz:Math.sin(ang)*spd, color:color||'#00e5ff', life:0.28+Math.random()*0.2, maxLife:0.48 });
        }
      }
      function spawnDust(wx, wy, wz, count) {
        for (let i = 0; i < (count || 4); i++) {
          const ang = Math.random() * Math.PI * 2, spd = 1.0 + Math.random() * 2.6;
          Match.dust.push({ active:true, x:wx, y:Math.max(0.05,wy), z:wz, vx:Math.cos(ang)*spd, vy:0.35+Math.random()*1.0, vz:Math.sin(ang)*spd, size:0.18+Math.random()*0.2, life:0.36+Math.random()*0.18, maxLife:0.54 });
        }
      }
      function spawnFlare(wx, wy, wz, color, scale) { Match.flares.push({ active:true, x:wx, y:wy, z:wz, color:color||'#fef08a', scale:scale||1.4, life:0.24, maxLife:0.24 }); }
      function spawnShockwave(wx, wy, wz, color) { Match.shockwaves.push({ active:true, x:wx, y:wy, z:wz, radius:0.4, color:color||'#00e5ff', life:0.38, maxLife:0.38 }); }
      function triggerFloorPulse(color) { Match.floorPulse = { active: true, color: color, timer: 0.45 }; }
      function spawnAfterimage(f, pre) {
        if (!f || !pre) return;
        Match.afterimages.push({ active:true, x:f.x, y:f.y, z:f.z, facing:f.facing, hipY:f.pose ? f.pose.hipY : 0.96, color:pre.energy, life:0.28, maxLife:0.28 });
      }

      /* Style Rank Helper */
      function getStyleRank(pts) {
        if (pts >= 130) return { label:'SSS', bg:'#f43f5e', fg:'#ffffff' };
        if (pts >= 98)  return { label:'SS',  bg:'#fb923c', fg:'#020617' };
        if (pts >= 72)  return { label:'S',   bg:'#fde047', fg:'#020617' };
        if (pts >= 50)  return { label:'A',   bg:'#00e676', fg:'#020617' };
        if (pts >= 32)  return { label:'B',   bg:'#38bdf8', fg:'#020617' };
        if (pts >= 16)  return { label:'C',   bg:'#818cf8', fg:'#ffffff' };
        return { label:'D', bg:'#64748b', fg:'#ffffff' };
      }

      /* ==================== PAINTERLY 2.5D HD RENDERER ==================== */
      function drawArenaBackground(ctx, w, h, st, nowSec) {
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, st.skyTop); g.addColorStop(0.54, st.skyMid); g.addColorStop(1, st.skyBot);
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

        // Stationary starfield
        for (let i = 0; i < STARS.length; i++) {
          const s = STARS[i];
          ctx.fillStyle = 'rgba(226,232,240,' + s.a + ')';
          ctx.beginPath(); ctx.arc(s.nx * w, s.ny * h, safeRad(s.r), 0, Math.PI * 2); ctx.fill();
        }

        // Giant Moon / Eclipse (100% stationary)
        const mx = w * 0.5, my = h * 0.24, mr = safeRad(Math.min(w, h) * 0.115);
        const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 2.7);
        halo.addColorStop(0, st.moonHalo); halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, mr * 2.7, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = st.moon; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
        if (st.eclipse) {
          ctx.fillStyle = st.skyTop;
          ctx.beginPath(); ctx.arc(mx + mr * 0.18, my - mr * 0.08, mr * 0.86, 0, Math.PI * 2); ctx.fill();
        }

        // Distant stationary mountains silhouette
        ctx.fillStyle = 'rgba(4, 8, 18, 0.52)';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.62);
        ctx.lineTo(w * 0.16, h * 0.44); ctx.lineTo(w * 0.31, h * 0.56);
        ctx.lineTo(w * 0.5, h * 0.51); ctx.lineTo(w * 0.69, h * 0.57);
        ctx.lineTo(w * 0.84, h * 0.42); ctx.lineTo(w, h * 0.62);
        ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();

        // Stationary bamboo silhouettes for Jade Grove
        if (st.bamboo) {
          ctx.fillStyle = 'rgba(6, 42, 34, 0.58)';
          [0.06, 0.11, 0.15, 0.85, 0.89, 0.94].forEach(nx => {
            ctx.fillRect(nx * w - 5, h * 0.05, 10, h * 0.68);
          });
        }

        // Stationary side temple pillars with warm lantern glow
        [-7.8, -4.3, 4.3, 7.8].forEach(px => {
          const pb = project2D(px, 0, -5.8), pt = project2D(px, 4.8, -5.8);
          const pw = safeRad(pb.scale * 0.52);
          ctx.fillStyle = st.pillar;
          ctx.fillRect(pt.sx - pw * 0.5, pt.sy, pw, Math.max(10, pb.sy - pt.sy));
          ctx.fillStyle = 'rgba(255,255,255,0.08)';
          ctx.fillRect(pt.sx - pw * 0.5, pt.sy, pw * 0.22, Math.max(10, pb.sy - pt.sy));
          ctx.fillStyle = st.pillar;
          ctx.fillRect(pt.sx - pw * 0.78, pt.sy - pw * 0.22, pw * 1.56, pw * 0.26);
          const ly = pt.sy + (pb.sy - pt.sy) * 0.64;
          const lg = ctx.createRadialGradient(pt.sx, ly, 2, pt.sx, ly, safeRad(pw * 1.65));
          lg.addColorStop(0, st.lantern); lg.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(pt.sx, ly, safeRad(pw * 1.65), 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = st.lantern;
          ctx.fillRect(pt.sx - pw * 0.16, ly - pw * 0.22, pw * 0.32, pw * 0.44);
        });

        // Subtle calm ground-level fireflies (confined low, never overhead)
        for (let i = 0; i < FIREFLIES.length; i++) {
          const ff = FIREFLIES[i];
          const fp = project2D(ff.x, ff.y + Math.sin(nowSec * 1.2 + ff.phase) * 0.12, -2.5);
          ctx.fillStyle = st.rune;
          ctx.globalAlpha = 0.22 + 0.25 * Math.sin(nowSec * 2.2 + ff.phase);
          ctx.beginPath(); ctx.arc(fp.sx, fp.sy, safeRad(2.2), 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      function drawArenaFloor(ctx, w, h, st) {
        const c = project2D(0, 0, 0), edge = project2D(8.3, 0, 0);
        const rx = safeRad(Math.abs(edge.sx - c.sx)), ry = safeRad(rx * 0.34);

        ctx.fillStyle = '#030610';
        ctx.beginPath(); ctx.ellipse(c.sx, c.sy + ry * 0.15, rx * 1.02, ry * 1.02, 0, 0, Math.PI * 2); ctx.fill();

        const fg = ctx.createRadialGradient(c.sx, c.sy - ry * 0.2, rx * 0.08, c.sx, c.sy, rx);
        fg.addColorStop(0, st.floor); fg.addColorStop(1, '#040812');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(c.sx, c.sy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();

        // Subtle horizontal wet-stone sheen lines (stationary)
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = 1.5;
        for (let s = -2; s <= 2; s++) {
          const yy = c.sy + s * ry * 0.28;
          ctx.beginPath(); ctx.moveTo(c.sx - rx * 0.72, yy); ctx.lineTo(c.sx + rx * 0.72, yy); ctx.stroke();
        }
        ctx.restore();

        // Rune circles reacting dynamically to heavy clashes/parries/ults
        const runeCol = (Match.floorPulse && Match.floorPulse.active) ? Match.floorPulse.color : st.rune;
        ctx.save(); ctx.strokeStyle = runeCol;
        ctx.lineWidth = (Match.floorPulse && Match.floorPulse.active) ? 4.8 : 3.2;
        ctx.globalAlpha = (Match.floorPulse && Match.floorPulse.active) ? 0.92 : 0.68;
        ctx.beginPath(); ctx.ellipse(c.sx, c.sy, rx * 0.96, ry * 0.96, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.lineWidth = 2; ctx.globalAlpha = 0.42;
        ctx.beginPath(); ctx.ellipse(c.sx, c.sy, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(c.sx, c.sy, rx * 0.34, ry * 0.34, 0, 0, Math.PI * 2); ctx.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4;
          ctx.beginPath();
          ctx.moveTo(c.sx + Math.cos(a) * rx * 0.34, c.sy + Math.sin(a) * ry * 0.34);
          ctx.lineTo(c.sx + Math.cos(a) * rx * 0.96, c.sy + Math.sin(a) * ry * 0.96);
          ctx.stroke();
        }
        ctx.restore();
      }

      /* Unique Kabuto Maedate Crests per Armor Style */
      function drawCrest(ctx, pre, bob, s) {
        ctx.strokeStyle = pre.trim; ctx.fillStyle = pre.trim;
        ctx.lineWidth = Math.max(1.6, 2.8 * s);
        const cy = (-95 + bob) * s;
        if (pre.crest === 'crescent') {
          ctx.beginPath(); ctx.arc(0, cy - 10 * s, safeRad(11 * s), Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
        } else if (pre.crest === 'horns') {
          ctx.beginPath(); ctx.moveTo(-4*s, cy); ctx.lineTo(-16*s, cy-16*s); ctx.moveTo(4*s, cy); ctx.lineTo(16*s, cy-16*s); ctx.stroke();
        } else if (pre.crest === 'antlers') {
          ctx.beginPath();
          ctx.moveTo(-5*s, cy); ctx.lineTo(-15*s, cy-15*s); ctx.moveTo(-11*s, cy-10*s); ctx.lineTo(-18*s, cy-7*s);
          ctx.moveTo(5*s, cy); ctx.lineTo(15*s, cy-15*s); ctx.moveTo(11*s, cy-10*s); ctx.lineTo(18*s, cy-7*s);
          ctx.stroke();
        } else if (pre.crest === 'star') {
          ctx.fillStyle = pre.energy;
          ctx.beginPath(); ctx.moveTo(0, cy-18*s); ctx.lineTo(5*s, cy-10*s); ctx.lineTo(0, cy-2*s); ctx.lineTo(-5*s, cy-10*s); ctx.closePath(); ctx.fill();
        } else if (pre.crest === 'sunfan') {
          for (let a = -2; a <= 2; a++) {
            ctx.beginPath(); ctx.moveTo(0, cy-2*s); ctx.lineTo(a * 6 * s, cy - (16 - Math.abs(a)*2) * s); ctx.stroke();
          }
        } else {
          ctx.beginPath();
          ctx.moveTo(-10*s, cy); ctx.lineTo(-14*s, cy-14*s); ctx.lineTo(-5*s, cy-6*s);
          ctx.lineTo(0, cy-18*s); ctx.lineTo(5*s, cy-6*s); ctx.lineTo(14*s, cy-14*s); ctx.lineTo(10*s, cy);
          ctx.stroke();
        }
      }

      /* Full Samurai Painter (also reused vertically flipped for wet-floor mirror reflection!) */
      function drawSamuraiBody(ctx, f, pre, nowSec, isReflection) {
        if (!f || !pre) return;
        const jx = (!isReflection && f.jitter > 0) ? Math.sin(nowSec * 96) * 0.068 : 0;
        const bp = project2D(f.x + jx, isReflection ? 0 : f.y, f.z);
        const s = safeRad(bp.scale * 0.031);
        const dir = f.facing >= 0 ? 1 : -1;
        const bob = ((f.pose ? f.pose.hipY : 0.96) - 0.96) * 72 * s;

        ctx.save();
        ctx.translate(bp.sx, bp.sy);
        if (isReflection) {
          ctx.scale(1, -0.58);
          ctx.globalAlpha = window.GameState.quality === 'high' ? 0.28 : 0.16;
        }
        if (f.state === 'KO') { ctx.rotate((-Math.PI / 2) * dir); ctx.translate(0, -10 * s); }

        // 5-segment physics-driven scarf/cape
        ctx.save();
        ctx.strokeStyle = pre.energy; ctx.lineWidth = Math.max(2, 6 * s); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-6 * dir * s, (-66 + bob) * s);
        for (let i = 1; i <= 5; i++) {
          const wave = Math.sin(nowSec * 9.5 - i * 0.8) * (4 + i * 0.8) * s;
          ctx.lineTo((-6 - dir * (i * 10)) * s, (-62 + bob + i * 3.2 + wave) * s);
        }
        ctx.stroke(); ctx.restore();

        // Saya (slanted scabbard at hip)
        ctx.strokeStyle = '#0a0f1d'; ctx.lineWidth = Math.max(2, 4.5 * s);
        ctx.beginPath(); ctx.moveTo(-8 * dir * s, (-34 + bob) * s); ctx.lineTo(-36 * dir * s, (-15 + bob) * s); ctx.stroke();

        // Hakama legs & greaves
        const stride = f.pose ? (f.pose.lHipX || 0) : 0;
        ctx.fillStyle = (!isReflection && f.hitFlash > 0) ? '#ffffff' : pre.dark;
        ctx.strokeStyle = pre.trim; ctx.lineWidth = Math.max(1.2, 1.8 * s);
        roundedRectPath(ctx, (-12 + stride * 14) * s, (-34 + bob) * s, 10 * s, 34 * s, 4 * s); ctx.fill(); ctx.stroke();
        roundedRectPath(ctx, (2 - stride * 14) * s, (-34 + bob) * s, 10 * s, 34 * s, 4 * s); ctx.fill(); ctx.stroke();

        // Waist tassets
        ctx.fillStyle = (!isReflection && f.hitFlash > 0) ? '#ffffff' : pre.armor;
        roundedRectPath(ctx, -18 * s, (-42 + bob) * s, 36 * s, 14 * s, 4 * s); ctx.fill(); ctx.stroke();

        // Armored torso
        const tg = ctx.createLinearGradient(-16 * s, -74 * s, 16 * s, -38 * s);
        tg.addColorStop(0, (!isReflection && f.hitFlash > 0) ? '#ffffff' : pre.armor);
        tg.addColorStop(1, (!isReflection && f.hitFlash > 0) ? '#ffffff' : pre.dark);
        ctx.fillStyle = tg;
        roundedRectPath(ctx, -17 * s, (-74 + bob) * s, 34 * s, 36 * s, 7 * s); ctx.fill(); ctx.stroke();

        // Layered Sode shoulder plates
        roundedRectPath(ctx, -23 * s, (-75 + bob) * s, 12 * s, 18 * s, 4 * s); ctx.fill(); ctx.stroke();
        roundedRectPath(ctx, 11 * s, (-75 + bob) * s, 12 * s, 18 * s, 4 * s); ctx.fill(); ctx.stroke();

        // Glowing chest rune core
        ctx.fillStyle = pre.energy;
        if (!isReflection) { ctx.shadowColor = pre.energy; ctx.shadowBlur = 12; }
        ctx.beginPath();
        ctx.moveTo(0, (-64 + bob) * s); ctx.lineTo(6 * s, (-56 + bob) * s); ctx.lineTo(0, (-48 + bob) * s); ctx.lineTo(-6 * s, (-56 + bob) * s);
        ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;

        // Kabuto helmet + unique maedate crest
        ctx.fillStyle = (!isReflection && f.hitFlash > 0) ? '#ffffff' : pre.armor;
        ctx.beginPath(); ctx.arc(0, (-87 + bob) * s, safeRad(13.5 * s), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        drawCrest(ctx, pre, bob, s);

        // Glowing visor eyes
        ctx.fillStyle = pre.energy;
        ctx.fillRect(dir > 0 ? 1 * s : -9 * s, (-89 + bob) * s, 8 * s, 3.4 * s);

        // Katana choreography
        const isSlash = Boolean(f.slash && f.slash.active);
        const isGuard = Boolean(f.shield && f.shield.active);
        let hx = (isGuard ? 18 : 13) * dir * s, hy = (-55 + bob) * s;
        let bx = (isGuard ? 28 : 56) * dir * s, by = (isGuard ? -106 : -94 + bob) * s;

        if (f.state === 'ATTACK') {
          if (f.phase === 'STARTUP') {
            hx = -14 * dir * s; hy = (-68 + bob) * s;
            bx = -52 * dir * s; by = (-122 + bob) * s;
          } else {
            hx = 28 * dir * s; hy = (-52 + bob) * s;
            if (f.attackKey === 'SLASH_3') { bx = 76 * dir * s; by = (-128 + bob) * s; }
            else if (f.attackKey === 'CLEAVE_1') { bx = 88 * dir * s; by = (-12 + bob) * s; }
            else if (f.attackKey === 'IAI_LUNGE') { bx = 114 * dir * s; by = (-56 + bob) * s; }
            else if (f.attackKey === 'ULTIMATE') { bx = 122 * dir * s; by = (-56 + bob) * s; }
            else { bx = 96 * dir * s; by = (-64 + bob) * s; }
          }
        }

        // Tapered glowing ribbon trail arc during slash
        if (isSlash) {
          ctx.save();
          ctx.strokeStyle = pre.energy; ctx.globalAlpha = 0.58; ctx.lineWidth = Math.max(4, 18 * s); ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(10 * dir * s, (-58 + bob) * s, safeRad(70 * s), dir > 0 ? -1.4 : Math.PI - 0.3, dir > 0 ? 0.3 : Math.PI + 1.4); ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = 0.85; ctx.lineWidth = Math.max(2, 5 * s); ctx.stroke();
          ctx.restore();
        }
        if (isSlash && (f.attackKey === 'CLEAVE_2' || f.attackKey === 'ULTIMATE')) {
          ctx.save(); ctx.strokeStyle = pre.energy; ctx.lineWidth = Math.max(2.5, 6 * s); ctx.globalAlpha = 0.78;
          ctx.beginPath(); ctx.ellipse(0, (-52 + bob) * s, safeRad(98 * s), safeRad(24 * s), 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }

        // Weapon silhouette
        ctx.save();
        const weaponStats = f === Match.p1 && window.WEAPON_PRESETS ? window.WEAPON_PRESETS[window.GameState.p1Weapon] : null;
        if (weaponStats) {
          bx = hx + (bx - hx) * weaponStats.range;
          by = hy + (by - hy) * weaponStats.range;
        }
        const weaponColor = weaponStats ? weaponStats.color : pre.energy;
        ctx.strokeStyle = weaponColor;
        ctx.fillStyle = weaponColor;
        ctx.lineCap = 'round';

        ctx.shadowColor = weaponColor;
        ctx.shadowBlur = isSlash ? 18 * s : 8 * s;
        if (weaponStats && (weaponStats.shape === 'naginata' || weaponStats.shape === 'yari')) {
          ctx.strokeStyle = '#dce7f2'; ctx.lineWidth = Math.max(3, 5.5 * s);
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(bx, by); ctx.stroke();
          ctx.strokeStyle = weaponColor; ctx.lineWidth = Math.max(4, 10 * s);
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + (bx - hx) * 0.72, hy + (by - hy) * 0.72); ctx.stroke();
          ctx.fillStyle = weaponColor;
          ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx - dir * 13 * s, by - 7 * s); ctx.lineTo(bx - dir * 5 * s, by + 11 * s); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1, 2 * s); ctx.stroke();
        } else if (weaponStats && weaponStats.shape === 'kanabo') {
          ctx.strokeStyle = '#8a6f4d'; ctx.lineWidth = Math.max(5, 9 * s);
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(bx * 0.72 + hx * 0.28, by * 0.72 + hy * 0.28); ctx.stroke();
          ctx.fillStyle = '#3f2d20';
          ctx.beginPath(); ctx.ellipse(bx, by, safeRad(15 * s), safeRad(23 * s), dir * 0.8, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = weaponColor;
          ctx.beginPath(); ctx.ellipse(bx - dir * 3 * s, by - 2 * s, safeRad(10 * s), safeRad(17 * s), dir * 0.8, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#fde68a'; ctx.lineWidth = Math.max(1.5, 3 * s); ctx.stroke();
        } else if (weaponStats && weaponStats.shape === 'kusarigama') {
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = Math.max(2.5, 4.5 * s);
          ctx.setLineDash([5 * s, 4 * s]);
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + bx) * 0.55, by - 20 * s, bx, by); ctx.stroke();
          ctx.setLineDash([]); ctx.strokeStyle = weaponColor; ctx.lineWidth = Math.max(3.5, 7 * s);
          ctx.beginPath(); ctx.arc(bx + dir * 12 * s, by, safeRad(17 * s), dir > 0 ? -1.3 : 0.2, dir > 0 ? 1.7 : 3.2); ctx.stroke();
        } else {
          const mx = (hx + bx) * 0.5, my = (hy + by) * 0.5;
          ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = Math.max(6, 10 * s);
          ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(mx, my); ctx.stroke();
          ctx.strokeStyle = weaponColor; ctx.lineWidth = Math.max(4, (isSlash ? 11 : 7) * s);
          ctx.beginPath();
          if (weaponStats && (weaponStats.shape === 'curvedSword' || weaponStats.shape === 'tachi' || weaponStats.shape === 'moonSword')) {
            ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + bx) * 0.42, by - 16 * s, bx, by);
          } else { ctx.moveTo(hx, hy); ctx.lineTo(bx, by); }
          ctx.stroke();
          ctx.strokeStyle = '#ffffff'; ctx.lineWidth = Math.max(1.2, 2.8 * s);
          ctx.beginPath(); ctx.moveTo(hx + dir * 2 * s, hy); ctx.lineTo(mx + dir * 2 * s, my); ctx.stroke();
          ctx.strokeStyle = pre.trim; ctx.lineWidth = Math.max(3, 5 * s);
          ctx.beginPath(); ctx.moveTo(hx - dir * 8 * s, hy + 1 * s); ctx.lineTo(hx + dir * 8 * s, hy - 1 * s); ctx.stroke();
        }
        ctx.fillStyle = pre.trim; ctx.beginPath(); ctx.arc(hx, hy, safeRad(4.5 * s), 0, Math.PI * 2); ctx.fill();
        ctx.restore();

        // Colored Telegraph 4-point Glint
        if (!isReflection && f.glint && f.glint.active) {
          const gl = safeRad(24 * s);
          ctx.save(); ctx.translate((hx + bx) * 0.5, (hy + by) * 0.5);
          ctx.strokeStyle = f.glint.color || '#ffffff'; ctx.lineWidth = Math.max(2, 3.2 * s);
          ctx.beginPath(); ctx.moveTo(-gl, 0); ctx.lineTo(gl, 0); ctx.moveTo(0, -gl); ctx.lineTo(0, gl); ctx.stroke(); ctx.restore();
        }

        // Hexagonal Guard Shield
        if (!isReflection && isGuard) {
          ctx.save(); ctx.translate(28 * dir * s, (-58 + bob) * s);
          ctx.strokeStyle = pre.energy; ctx.fillStyle = pre.energy; ctx.lineWidth = Math.max(2, 3 * s);
          ctx.globalAlpha = 0.25; ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3, px = Math.cos(a) * 28 * s, py = Math.sin(a) * 34 * s;
            if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath(); ctx.fill(); ctx.globalAlpha = 0.9; ctx.stroke(); ctx.restore();
        }

        ctx.restore();
      }

      function drawParticles2D(ctx) {
        for (let i = 0; i < Match.shockwaves.length; i++) {
          const sw = Match.shockwaves[i]; if (!sw || !sw.active) continue;
          const p = project2D(sw.x, sw.y, sw.z), rx = safeRad(sw.radius * p.scale);
          ctx.save(); ctx.globalAlpha = Math.max(0, sw.life / sw.maxLife);
          ctx.strokeStyle = sw.color; ctx.lineWidth = Math.max(2, p.scale * 0.08);
          ctx.beginPath(); ctx.ellipse(p.sx, p.sy, rx, rx * 0.34, 0, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        for (let i = 0; i < Match.dust.length; i++) {
          const d = Match.dust[i]; if (!d || !d.active) continue;
          const p = project2D(d.x, d.y, d.z);
          ctx.save(); ctx.globalAlpha = Math.max(0, (d.life / d.maxLife) * 0.42);
          ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.arc(p.sx, p.sy, safeRad(d.size * p.scale * 0.9), 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        for (let i = 0; i < Match.particles.length; i++) {
          const sk = Match.particles[i]; if (!sk || !sk.active) continue;
          const p1 = project2D(sk.x, sk.y, sk.z);
          const p2 = project2D(sk.x - sk.vx * 0.032, sk.y - sk.vy * 0.032, sk.z - sk.vz * 0.032);
          ctx.save(); ctx.globalAlpha = Math.max(0, sk.life / sk.maxLife);
          ctx.strokeStyle = sk.color; ctx.lineWidth = Math.max(2, p1.scale * 0.055);
          ctx.beginPath(); ctx.moveTo(p2.sx, p2.sy); ctx.lineTo(p1.sx, p1.sy); ctx.stroke(); ctx.restore();
        }
        for (let i = 0; i < Match.flares.length; i++) {
          const fl = Match.flares[i]; if (!fl || !fl.active) continue;
          const fp = project2D(fl.x, fl.y, fl.z), len = safeRad(fp.scale * fl.scale);
          ctx.save(); ctx.translate(fp.sx, fp.sy); ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
          ctx.strokeStyle = fl.color; ctx.lineWidth = Math.max(2.5, len * 0.09);
          ctx.beginPath(); ctx.moveTo(-len, 0); ctx.lineTo(len, 0); ctx.moveTo(0, -len); ctx.lineTo(0, len); ctx.stroke(); ctx.restore();
        }
      }

      /* Sumi-e Ink Flash Cut-In Overlay during Ultimate (Zero camera shake!) */
      function drawUltCutIn(ctx, w, h) {
        if (!Match.ultCutIn || !Match.ultCutIn.active) return;
        ctx.save();
        ctx.fillStyle = 'rgba(3, 6, 18, 0.72)';
        ctx.fillRect(0, 0, w, h);
        // Dramatic diagonal ink band
        ctx.fillStyle = Match.ultCutIn.color || '#00e5ff';
        ctx.globalAlpha = 0.25;
        ctx.beginPath(); ctx.moveTo(0, h * 0.42); ctx.lineTo(w, h * 0.28); ctx.lineTo(w, h * 0.62); ctx.lineTo(0, h * 0.72); ctx.closePath(); ctx.fill();
        ctx.globalAlpha = 0.96;
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 ' + Math.round(Math.min(w * 0.09, 64)) + 'px Kanit, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = Match.ultCutIn.color || '#00e5ff'; ctx.shadowBlur = 24;
        ctx.fillText('ผ่าจันทร์ทมิฬ!', w * 0.5, h * 0.48);
        ctx.restore();
      }

      function drawRunnerScene2DLegacy(ctx, w, h, st) {
        const groundY = h * 0.78;
        const skyTop = h * 0.08;
        const sky = ctx.createLinearGradient(0, 0, 0, groundY);
        sky.addColorStop(0, '#72d4ff'); sky.addColorStop(0.62, '#9ee7f6'); sky.addColorStop(1, '#f4c96b');
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, groundY);
        ctx.fillStyle = st.floor || '#1a5570'; ctx.fillRect(0, groundY, w, h - groundY);

        const offset = Runner.trackOffset % 220;
        ctx.strokeStyle = 'rgba(125,211,252,0.35)'; ctx.lineWidth = 2;
        for (let i = 0; i < 7; i++) {
          const mx = ((i * 180 - Runner.trackOffset * 0.42) % (w + 180)) - 90;
          ctx.save(); ctx.globalAlpha = 0.92; ctx.fillStyle = ['#ef5da8','#54a0ff','#f6c94c','#57c7a4'][i%4];
          ctx.beginPath(); ctx.moveTo(mx - 48, groundY); ctx.lineTo(mx - 32, skyTop + h * 0.22); ctx.lineTo(mx + 48, skyTop + h * 0.22); ctx.lineTo(mx + 64, groundY); ctx.closePath(); ctx.fill();
          ctx.fillStyle='#fff5c2'; for(let wy=skyTop+h*0.28;wy<groundY-30;wy+=24){ ctx.fillRect(mx-20+(i%2)*12,wy,7,10); ctx.fillRect(mx+(i%3)*8,wy,7,10); }
          ctx.restore();
        }
        for (let x = -220 + offset; x < w + 220; x += 220) {
          ctx.beginPath(); ctx.moveTo(x, groundY); ctx.lineTo(x - 58, h); ctx.stroke();
        }

        const hy = h * 0.14, by = groundY, topW = w * 0.035, botW = Math.min(w * 0.25, 240);
        for (let i = 0; i < 5; i++) {
          const bx = ((i * 260 - Runner.trackOffset * 0.22) % (w + 260));
          ctx.save(); ctx.globalAlpha = 0.72; ctx.fillStyle = Runner.zoneIdx === 2 ? '#4c1d27' : '#0f172a';
          ctx.fillRect(bx - 22, groundY - 110 - (i % 2) * 35, 44, 110 + (i % 2) * 35);
          ctx.fillStyle = Runner.zoneIdx === 3 ? '#e879f9' : '#67e8f9'; ctx.fillRect(bx - 8, groundY - 78 - (i % 2) * 35, 16, 24); ctx.restore();
        }
        ctx.fillStyle = '#ef5d59';
        ctx.beginPath();
        ctx.moveTo(w*0.5-topW, hy); ctx.lineTo(w*0.5+topW, hy); ctx.lineTo(w*0.5+botW, by); ctx.lineTo(w*0.5-botW, by);
        ctx.closePath(); ctx.fill();

        const pTrack = (wx, wy, wz) => {
          const t = Math.max(0.05, Math.min(1.2, 1 + wz / 54)), p = Math.pow(t, 1.28);
          const hw = topW + (botW - topW) * p;
          return { sx: w * 0.5 + (wx / (LANE_WIDTH * 1.5)) * hw, sy: hy + (by - hy) * p - wy * (62 * p), sc: p };
        };

        // Bright 3-lane railway tracks.
        ctx.strokeStyle = Runner.feverTimer > 0 ? '#fbbf24' : '#7dd3fc'; ctx.lineWidth = 5;
        [-1/3, 1/3].forEach(f => { ctx.beginPath(); ctx.moveTo(w*0.5+topW*f, hy); ctx.lineTo(w*0.5+botW*f, by); ctx.stroke(); });
        ctx.strokeStyle = '#334155'; ctx.lineWidth = 3;
        for (let i = 0; i < 15; i++) {
          const z = i * 42 - (Runner.trackOffset % 42);
          const p = Math.max(0.12, 1 - z / h);
          const y = hy + (by-hy) * p;
          ctx.beginPath(); ctx.moveTo(w*0.5-botW*p, y); ctx.lineTo(w*0.5+botW*p, y); ctx.stroke();
        }

        ctx.globalAlpha = 0.24;
        for (let i = 0; i < 12; i++) {
          const z = -((i * 4.5 + (Runner.trackOffset % 4.5))), t = Math.max(0, Math.min(1, 1 + z / 54));
          const p = Math.pow(t, 1.55), y = hy + (by - hy) * p, hw = topW + (botW - topW) * p;
          ctx.beginPath(); ctx.moveTo(w*0.5-hw, y); ctx.lineTo(w*0.5+hw, y); ctx.stroke();
        }
        ctx.globalAlpha = 1;

        // Hazard lane floor warning stripes
        for (let i = 0; i < Runner.entities.length; i++) {
          const ent = Runner.entities[i];
          if (!ent || ent.broken || ent.z > -2 || ent.z < -42) continue;
          if (ent.type === 'ORB' || ent.type === 'SHIELD_ORB' || ent.type === 'THUNDER_ORB') continue;
          const col = ent.type === 'LOW' || ent.type === 'FIRE' ? 'rgba(249,115,22,0.28)' : ent.type === 'HIGH' ? 'rgba(14,165,233,0.28)' : ent.type === 'CRYSTAL' || ent.type === 'KNIGHT' ? 'rgba(217,70,239,0.28)' : 'rgba(148,163,184,0.22)';
          const p1 = pTrack(ent.lane * LANE_WIDTH, 0, Math.max(-52, ent.z - 2));
          const p2 = pTrack(ent.lane * LANE_WIDTH, 0, Math.min(-0.5, ent.z + 5));
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(p1.sx - 28 * p1.sc, p1.sy); ctx.lineTo(p1.sx + 28 * p1.sc, p1.sy);
          ctx.lineTo(p2.sx + 32 * p2.sc, p2.sy); ctx.lineTo(p2.sx - 32 * p2.sc, p2.sy);
          ctx.closePath(); ctx.fill();
        }

        const sorted = Runner.entities.slice().sort((a, b) => b.z - a.z);
        for (let i = 0; i < sorted.length; i++) {
          const ent = sorted[i]; if (!ent || ent.broken) continue;
          const progress = Math.max(0, Math.min(1, (ent.z - RUNNER_CFG.Z_FAR) / -RUNNER_CFG.Z_FAR));
          const screenX = w - progress * (w * 0.78);
          const sc = Math.max(0.90, Math.min(1.18, w / 1000));
          const pt = { sx:screenX, sy:groundY, sc:sc };
          if (ent.type === 'ORB' || ent.type === 'SHIELD_ORB' || ent.type === 'THUNDER_ORB') {
            ctx.save(); ctx.translate(pt.sx, pt.sy - 38 * sc);
            ctx.fillStyle = ent.type === 'SHIELD_ORB' ? '#00e676' : ent.type === 'THUNDER_ORB' ? '#fde047' : '#ffd84d';
            ctx.strokeStyle = ent.type === 'ORB' ? '#fff3a6' : '#ffffff'; ctx.lineWidth = 3*sc;
            ctx.beginPath(); ctx.arc(0, 0, safeRad(15*sc), 0, Math.PI*2); ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#a16207'; ctx.font = '900 ' + Math.round(16*sc) + 'px Kanit, sans-serif'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(ent.type === 'ORB' ? '★' : '◆', 0, 1); ctx.restore();
          } else if (ent.type === 'LOW') {
            ctx.save(); ctx.strokeStyle = ent.z < -18 ? '#facc15' : '#450a0a'; ctx.lineWidth = ent.z < -18 ? 3 : 7;
            ctx.setLineDash(ent.z < -18 ? [8, 8] : []); ctx.strokeRect(pt.sx - 54*sc, pt.sy - 48*sc, 108*sc, 48*sc); ctx.setLineDash([]); ctx.restore();
            ctx.fillStyle = '#7f1d1d'; ctx.fillRect(pt.sx - 44*sc, pt.sy - 36*sc, 88*sc, 36*sc);
            ctx.fillStyle = '#facc15'; ctx.fillRect(pt.sx - 40*sc, pt.sy - 46*sc, 80*sc, 10*sc);
            ctx.fillStyle = '#fff7c2'; ctx.font = '800 ' + Math.max(9, 16*sc) + 'px Kanit, sans-serif';
            ctx.textAlign = 'center'; ctx.fillText('กระโดด', pt.sx, pt.sy - 54*sc);
          } else if (ent.type === 'HIGH') {
            ctx.save(); ctx.strokeStyle = ent.z < -18 ? '#67e8f9' : '#fde047'; ctx.lineWidth = ent.z < -18 ? 3 : 7;
            ctx.setLineDash(ent.z < -18 ? [8, 8] : []); ctx.strokeRect(pt.sx - 58*sc, pt.sy - 92*sc, 116*sc, 92*sc); ctx.setLineDash([]); ctx.restore();
            ctx.fillStyle = '#0284c7'; ctx.fillRect(pt.sx - 46*sc, pt.sy - 72*sc, 92*sc, 18*sc);
            ctx.fillStyle = '#1e293b'; ctx.fillRect(pt.sx - 44*sc, pt.sy - 72*sc, 7*sc, 72*sc); ctx.fillRect(pt.sx + 37*sc, pt.sy - 72*sc, 7*sc, 72*sc);
            ctx.fillStyle = '#dbeafe'; ctx.font = '800 ' + Math.max(9, 16*sc) + 'px Kanit, sans-serif';
            ctx.textAlign = 'center'; ctx.fillText('สไลด์', pt.sx, pt.sy - 82*sc);
          } else if (ent.type === 'PILLAR') {
            const trainColors=['#7f1d1d','#991b1b','#450a0a'];
            ctx.save(); ctx.translate(pt.sx, pt.sy);
            ctx.fillStyle=trainColors[Math.floor(Math.abs(ent.z))%trainColors.length]; roundedRectPath(ctx,-42*sc,-106*sc,84*sc,106*sc,10*sc); ctx.fill();
            ctx.fillStyle='#dbeafe'; roundedRectPath(ctx,-32*sc,-94*sc,64*sc,34*sc,7*sc); ctx.fill();
            ctx.fillStyle='#0f172a'; ctx.fillRect(-26*sc,-88*sc,52*sc,12*sc);
            ctx.fillStyle='#ffffff'; ctx.beginPath(); ctx.arc(-24*sc,-36*sc,8*sc,0,Math.PI*2); ctx.fill(); ctx.beginPath(); ctx.arc(24*sc,-36*sc,8*sc,0,Math.PI*2); ctx.fill();
            ctx.restore();
            ctx.fillStyle = '#991b1b'; ctx.fillRect(pt.sx - 34*sc, pt.sy - 118*sc, 16*sc, 118*sc);
          } else if (ent.type === 'CRYSTAL') {
            ctx.fillStyle = '#d946ef';
            ctx.beginPath(); ctx.moveTo(pt.sx, pt.sy - 96*sc); ctx.lineTo(pt.sx + 28*sc, pt.sy - 44*sc);
            ctx.lineTo(pt.sx, pt.sy); ctx.lineTo(pt.sx - 28*sc, pt.sy - 44*sc); ctx.closePath(); ctx.fill();
          } else if (ent.type === 'KNIGHT') {
            ctx.fillStyle = '#f43f5e'; roundedRectPath(ctx, pt.sx - 24*sc, pt.sy - 96*sc, 48*sc, 96*sc, 8*sc); ctx.fill();
          } else if (ent.type === 'AXE') {
            ctx.fillStyle = '#94a3b8'; ctx.fillRect(pt.sx - 38*sc, pt.sy - 50*sc, 76*sc, 20*sc);
          } else if (ent.type === 'FIRE') {
            ctx.fillStyle = '#f97316'; ctx.fillRect(pt.sx - 22*sc, pt.sy - 104*sc, 44*sc, 104*sc);
          } else if (ent.type === 'RIFT') {
            ctx.fillStyle = '#312e81'; ctx.fillRect(pt.sx - 44*sc, pt.sy - 10*sc, 88*sc, 14*sc);
          }
        }

        const pre = window.ARMOR_PRESETS[window.GameState.p1Color] || window.ARMOR_PRESETS.azure;
        const weapon = window.WEAPON_PRESETS ? window.WEAPON_PRESETS[window.GameState.p1Weapon] : null;
        const runPhase = performance.now() * 0.012;
        const pPt = { sx:Math.max(116, w * 0.17), sy:groundY - Runner.y * 42, sc:1 };
        const hs = (Runner.slideTimer > 0 ? 1.12 : 1.72) * pPt.sc;
        ctx.save(); ctx.translate(pPt.sx, pPt.sy);
        ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = '#020617'; ctx.beginPath(); ctx.ellipse(0, 12 * pPt.sc, 72 * pPt.sc, 18 * pPt.sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        if (Runner.grounded) {
          ctx.save(); ctx.globalAlpha = 0.28; ctx.strokeStyle = weapon ? weapon.color : pre.energy; ctx.lineWidth = Math.max(2, 3 * pPt.sc);
          for (let streak = 0; streak < 4; streak++) {
            const y = -46 * pPt.sc - streak * 18 * pPt.sc;
            ctx.beginPath(); ctx.moveTo(-85 * pPt.sc - streak * 8, y); ctx.lineTo(-28 * pPt.sc, y - streak * 3); ctx.stroke();
          }
          ctx.restore();
        }
        if (Runner.invuln > 0 && Math.floor(performance.now() * 0.016) % 2 === 0) ctx.globalAlpha = 0.45;

        // Contact shadow keeps the runner visually grounded.
        ctx.save(); ctx.scale(1, 0.32); ctx.fillStyle = 'rgba(1,8,24,0.78)'; ctx.beginPath(); ctx.ellipse(0, 8, 48 * hs / pPt.sc, 20 * hs / pPt.sc, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();

        const stride = Runner.grounded && Runner.slideTimer <= 0 ? Math.sin(runPhase) : 0;
        const bodyLean = Runner.slideTimer > 0 ? 0.28 : (Runner.y > 0 ? -0.12 : 0.12);
        ctx.rotate(bodyLean);

        // Flame/cape tail behind the runner.
        ctx.save(); ctx.fillStyle = pre.cloth; ctx.globalAlpha = 0.92;
        ctx.beginPath(); ctx.moveTo(-18 * hs, -78 * hs);
        ctx.quadraticCurveTo(-58 * hs - stride * 10, -72 * hs, -82 * hs - stride * 14, -44 * hs);
        ctx.quadraticCurveTo(-52 * hs, -52 * hs, -16 * hs, -52 * hs); ctx.closePath(); ctx.fill(); ctx.restore();

        // Hair/crest and helmet silhouette.
        ctx.fillStyle = pre.armor; ctx.strokeStyle = pre.trim; ctx.lineWidth = Math.max(1.5, 2.2 * hs);
        ctx.beginPath(); ctx.arc(0, -112 * hs, 17 * hs, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = pre.cloth; ctx.beginPath(); ctx.moveTo(-14 * hs, -112 * hs); ctx.lineTo(-28 * hs, -94 * hs); ctx.lineTo(-8 * hs, -104 * hs); ctx.closePath(); ctx.fill();
        ctx.fillStyle = pre.energy; ctx.shadowColor = pre.energy; ctx.shadowBlur = 7 * hs;
        ctx.fillRect(-9 * hs, -115 * hs, 18 * hs, 3 * hs); ctx.shadowBlur = 0;
        ctx.strokeStyle = pre.trim; ctx.beginPath(); ctx.moveTo(0, -128 * hs); ctx.lineTo(-11 * hs, -141 * hs); ctx.moveTo(0, -128 * hs); ctx.lineTo(11 * hs, -141 * hs); ctx.stroke();

        // Armored torso, shoulder plates and waist.
        ctx.fillStyle = pre.armor; ctx.strokeStyle = pre.trim; ctx.lineWidth = Math.max(1.5, 2.2 * hs);
        ctx.beginPath(); ctx.moveTo(-22 * hs, -98 * hs); ctx.lineTo(22 * hs, -98 * hs); ctx.lineTo(18 * hs, -48 * hs); ctx.lineTo(-18 * hs, -48 * hs); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = pre.cloth; roundedRectPath(ctx, -17 * hs, -52 * hs, 34 * hs, 24 * hs, 5 * hs); ctx.fill();
        ctx.fillStyle = pre.trim; ctx.beginPath(); ctx.ellipse(-25 * hs, -94 * hs, 10 * hs, 7 * hs, -0.18, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(25 * hs, -94 * hs, 10 * hs, 7 * hs, 0.18, 0, Math.PI * 2); ctx.fill();

        // Opposed arm swing: far arm first, visible hand/forearm second.
        ctx.lineCap = 'round';
        ctx.strokeStyle = pre.dark; ctx.lineWidth = 8 * hs;
        ctx.beginPath(); ctx.moveTo(-19 * hs, -86 * hs); ctx.lineTo((-34 - stride * 17) * hs, -54 * hs); ctx.lineTo((-28 - stride * 24) * hs, -30 * hs); ctx.stroke();
        ctx.strokeStyle = pre.armor; ctx.lineWidth = 9 * hs;
        ctx.beginPath(); ctx.moveTo(19 * hs, -86 * hs); ctx.lineTo((34 + stride * 17) * hs, -52 * hs); ctx.lineTo((28 + stride * 24) * hs, -28 * hs); ctx.stroke();

        // Legs use strong, separate thigh/shin/boot shapes instead of a box body.
        if (Runner.slideTimer > 0) {
          ctx.strokeStyle = pre.armor; ctx.lineWidth = 13 * hs;
          ctx.beginPath(); ctx.moveTo(-10 * hs, -31 * hs); ctx.lineTo(-38 * hs, -14 * hs); ctx.lineTo(-62 * hs, 2 * hs); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(10 * hs, -31 * hs); ctx.lineTo(28 * hs, -18 * hs); ctx.lineTo(44 * hs, -2 * hs); ctx.stroke();
          ctx.fillStyle = pre.trim; ctx.fillRect(-70 * hs, -3 * hs, 22 * hs, 8 * hs); ctx.fillRect(39 * hs, -7 * hs, 20 * hs, 8 * hs);
        } else if (!Runner.grounded) {
          ctx.strokeStyle = pre.armor; ctx.lineWidth = 13 * hs;
          ctx.beginPath(); ctx.moveTo(-9 * hs, -28 * hs); ctx.lineTo(-30 * hs, -48 * hs); ctx.lineTo(-43 * hs, -38 * hs); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(9 * hs, -28 * hs); ctx.lineTo(31 * hs, -18 * hs); ctx.lineTo(46 * hs, 3 * hs); ctx.stroke();
          ctx.fillStyle = pre.trim; ctx.beginPath(); ctx.ellipse(-46 * hs, -35 * hs, 12 * hs, 5 * hs, -0.2, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.ellipse(48 * hs, 4 * hs, 12 * hs, 5 * hs, 0.1, 0, Math.PI * 2); ctx.fill();
        } else {
          const leftKneeX = (-20 - stride * 10) * hs;
          const rightKneeX = (20 + stride * 10) * hs;
          const leftFootY = stride > 0 ? -6 * hs : -2 * hs;
          const rightFootY = stride < 0 ? -6 * hs : -2 * hs;
          ctx.strokeStyle = pre.armor; ctx.lineWidth = 14 * hs;
          ctx.beginPath(); ctx.moveTo(-9 * hs, -30 * hs); ctx.lineTo(leftKneeX, -58 * hs); ctx.lineTo((-11 - stride * 11) * hs, leftFootY); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(9 * hs, -30 * hs); ctx.lineTo(rightKneeX, -58 * hs); ctx.lineTo((11 + stride * 11) * hs, rightFootY); ctx.stroke();
          ctx.fillStyle = pre.trim;
          ctx.beginPath(); ctx.ellipse((-18 - stride * 11) * hs, leftFootY + 2 * hs, 14 * hs, 5 * hs, 0.05, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse((18 + stride * 11) * hs, rightFootY + 2 * hs, 14 * hs, 5 * hs, -0.05, 0, Math.PI * 2); ctx.fill();
        }

        // Chest crest and weapon.
        ctx.fillStyle = pre.energy; ctx.shadowColor = pre.energy; ctx.shadowBlur = 9 * hs;
        ctx.beginPath(); ctx.moveTo(0, -86 * hs); ctx.lineTo(7 * hs, -74 * hs); ctx.lineTo(0, -64 * hs); ctx.lineTo(-7 * hs, -74 * hs); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;

        const weaponColor = weapon ? weapon.color : pre.energy;
        ctx.strokeStyle = weaponColor; ctx.lineWidth = Math.max(3, 5 * hs); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(24 * hs, -48 * hs);
        ctx.lineTo(Runner.slashTimer > 0 ? 74 * hs : 48 * hs, Runner.slashTimer > 0 ? -122 * hs : -112 * hs); ctx.stroke();
        ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = Math.max(1, 1.5 * hs);
        ctx.beginPath(); ctx.moveTo(24 * hs, -48 * hs); ctx.lineTo(Runner.slashTimer > 0 ? 74 * hs : 48 * hs, Runner.slashTimer > 0 ? -122 * hs : -112 * hs); ctx.stroke();
        ctx.restore();
      }

      function runnerRoundRect(ctx, x, y, w, h, r) {
        if (typeof roundedRectPath === 'function') { roundedRectPath(ctx, x, y, w, h, r); return; }
        const radius = Math.min(r, w * 0.5, h * 0.5);
        ctx.beginPath(); ctx.moveTo(x + radius, y); ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius); ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius); ctx.closePath();
      }

      function createRunnerProjector(w, h) {
        const portrait = h > w, centerX = w * 0.5;
        const horizonY = h * (portrait ? 0.25 : 0.23);
        const hitY = h * (portrait ? 0.76 : 0.80);
        const halfTrackW = portrait ? Math.min(w * 0.45, 220) : Math.min(w * 0.34, 300);
        const laneW = halfTrackW / RUNNER_CFG.LANE_HALF_RATIO;
        const unitH = Math.min(h * 0.145, laneW * 0.95);
        const perspectiveAt = z => RUNNER_CFG.Z_CAM / Math.max(2.6, RUNNER_CFG.Z_CAM - z);
        const project = (lanePos, worldY, z) => {
          const perspective = perspectiveAt(z);
          return {
            x: centerX + lanePos * laneW * perspective,
            y: horizonY + (hitY - horizonY) * perspective - worldY * unitH * perspective,
            p: perspective,
            lw: laneW * perspective,
            uh: unitH * perspective
          };
        };
        return { centerX, horizonY, hitY, halfTrackW, laneW, unitH, perspectiveAt, project };
      }

      function drawRunnerBrightBg(ctx, w, h, projector, zone) {
        const { centerX, horizonY, project } = projector;
        const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 12);
        sky.addColorStop(0, zone.skyTop); sky.addColorStop(0.58, zone.skyMid); sky.addColorStop(1, zone.skyBot);
        ctx.fillStyle = sky; ctx.fillRect(0, 0, w, horizonY + 12);

        const sunX = w * 0.78, sunY = horizonY * 0.42, sunRadius = Math.min(w, h) * 0.055;
        ctx.fillStyle = 'rgba(255,255,224,0.28)'; ctx.beginPath(); ctx.arc(sunX, sunY, sunRadius * 1.8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.arc(sunX, sunY, sunRadius, 0, Math.PI * 2); ctx.fill();

        ctx.fillStyle = 'rgba(255,255,255,0.78)';
        [[0.16,0.34,1],[0.46,0.25,0.85],[0.68,0.50,0.72],[0.88,0.30,0.9]].forEach(([fx, fy, scale]) => {
          const x = w * fx, y = horizonY * fy, radius = Math.max(12, w * 0.028 * scale);
          ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.arc(x + radius * 0.9, y - radius * 0.25, radius * 0.85, 0, Math.PI * 2); ctx.arc(x + radius * 1.75, y + radius * 0.05, radius * 0.75, 0, Math.PI * 2); ctx.fill();
        });

        const farBuildings = [[0,.24],[.07,.36],[.14,.26],[.22,.42],[.30,.22],[.39,.32],[.58,.30],[.67,.40],[.76,.25],[.85,.38],[.93,.28]];
        ctx.fillStyle = zone.cityFar;
        farBuildings.forEach(([fx, fh]) => { const bw = w * 0.085, bh = horizonY * fh; ctx.fillRect(w * fx, horizonY - bh + 2, bw, bh); });
        ctx.fillStyle = zone.city;
        [[.02,.06,.48],[.10,.05,.32],[.18,.06,.26],[.75,.06,.30],[.83,.06,.44],[.91,.07,.34]].forEach(([fx, fw, fh]) => {
          ctx.fillRect(w * fx, horizonY - horizonY * fh + 4, w * fw, horizonY * fh);
        });

        ctx.fillStyle = zone.grass; ctx.fillRect(0, horizonY, w, h - horizonY);
        const farLeft = project(-1.62, 0, RUNNER_CFG.Z_FAR), farRight = project(1.62, 0, RUNNER_CFG.Z_FAR);
        const nearLeft = project(-1.62, 0, 12), nearRight = project(1.62, 0, 12);
        ctx.fillStyle = zone.bedEdge; ctx.beginPath(); ctx.moveTo(farLeft.x,farLeft.y); ctx.lineTo(farRight.x,farRight.y); ctx.lineTo(nearRight.x,nearRight.y); ctx.lineTo(nearLeft.x,nearLeft.y); ctx.closePath(); ctx.fill();

        const bedFarLeft = project(-1.5,0,RUNNER_CFG.Z_FAR), bedFarRight = project(1.5,0,RUNNER_CFG.Z_FAR);
        const bedNearLeft = project(-1.5,0,12), bedNearRight = project(1.5,0,12);
        ctx.fillStyle = zone.bed; ctx.beginPath(); ctx.moveTo(bedFarLeft.x,bedFarLeft.y); ctx.lineTo(bedFarRight.x,bedFarRight.y); ctx.lineTo(bedNearRight.x,bedNearRight.y); ctx.lineTo(bedNearLeft.x,bedNearLeft.y); ctx.closePath(); ctx.fill();

        const highlightLeftFar = project(Runner.lane - 0.48,0,RUNNER_CFG.Z_FAR), highlightRightFar = project(Runner.lane + 0.48,0,RUNNER_CFG.Z_FAR);
        const highlightLeftNear = project(Runner.lane - 0.48,0,10), highlightRightNear = project(Runner.lane + 0.48,0,10);
        ctx.fillStyle = Runner.feverTimer > 0 ? 'rgba(250,204,21,0.24)' : 'rgba(14,165,233,0.16)';
        ctx.beginPath(); ctx.moveTo(highlightLeftFar.x,highlightLeftFar.y); ctx.lineTo(highlightRightFar.x,highlightRightFar.y); ctx.lineTo(highlightRightNear.x,highlightRightNear.y); ctx.lineTo(highlightLeftNear.x,highlightLeftNear.y); ctx.closePath(); ctx.fill();

        const sleeperSpacing = 4, sleeperOffset = runnerPosMod(Runner.trackOffset, sleeperSpacing);
        for (let z = RUNNER_CFG.Z_FAR + sleeperOffset; z < 11; z += sleeperSpacing) {
          for (const lane of [-1,0,1]) {
            const left = project(lane - 0.38,0,z), right = project(lane + 0.38,0,z);
            ctx.strokeStyle = zone.sleeper; ctx.lineWidth = Math.max(1,3.2 * left.p); ctx.beginPath(); ctx.moveTo(left.x,left.y); ctx.lineTo(right.x,right.y); ctx.stroke();
          }
        }

        [-1,0,1].forEach(lane => [-0.28,0.28].forEach(offset => {
          const far = project(lane + offset,0,RUNNER_CFG.Z_FAR), near = project(lane + offset,0,12);
          ctx.strokeStyle = '#334155'; ctx.lineWidth = 4.2; ctx.beginPath(); ctx.moveTo(far.x,far.y); ctx.lineTo(near.x,near.y); ctx.stroke();
          ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(far.x,far.y); ctx.lineTo(near.x,near.y); ctx.stroke();
        }));
        [-0.5,0.5].forEach(divider => { const far=project(divider,0,RUNNER_CFG.Z_FAR),near=project(divider,0,12);ctx.strokeStyle='rgba(255,255,255,0.55)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(far.x,far.y);ctx.lineTo(near.x,near.y);ctx.stroke(); });

        const propSpacing=18, propSpan=114, propOffset=runnerPosMod(Runner.trackOffset,propSpacing);
        for(let distance=0;distance<propSpan;distance+=propSpacing){
          const z=RUNNER_CFG.Z_FAR+runnerPosMod(distance+propOffset,propSpan);if(z>10)continue;
          [-2.05,2.05].forEach(side=>{const base=project(side,0,z),top=project(side,2.25,z);ctx.fillStyle=zone.grassEdge;ctx.beginPath();ctx.arc(base.x,base.y-base.uh*.28,Math.max(2,base.lw*.26),0,Math.PI*2);ctx.fill();ctx.strokeStyle='#475569';ctx.lineWidth=Math.max(1.2,4.5*base.p);ctx.beginPath();ctx.moveTo(base.x,base.y);ctx.lineTo(top.x,top.y);ctx.stroke();ctx.fillStyle='#fef08a';ctx.beginPath();ctx.arc(top.x,top.y,Math.max(1.5,6*base.p),0,Math.PI*2);ctx.fill();});
        }
        const fog=ctx.createLinearGradient(0,horizonY-2,0,horizonY+(projector.hitY-horizonY)*.24);fog.addColorStop(0,zone.skyBot);fog.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=fog;ctx.fillRect(0,horizonY-2,w,(projector.hitY-horizonY)*.24+2);
      }

      function drawRunnerEntity3D(ctx, ent, projector) {
        const project=projector.project, spec=RUNNER_CFG.OBS[ent.type];if(!spec)return;
        if(ent.type==='ORB'||ent.type==='SHIELD_ORB'||ent.type==='THUNDER_ORB'){
          if(ent.z<RUNNER_CFG.Z_FAR||ent.z>8)return;
          const y=typeof ent.y==='number'?ent.y:spec.y, ground=project(ent.lane,0,ent.z), center=project(ent.lane,y,ent.z), radius=Math.max(2,spec.r*center.lw*1.45);
          ctx.fillStyle='rgba(15,23,42,.22)';ctx.beginPath();ctx.ellipse(ground.x,ground.y,radius*.9,Math.max(1.2,radius*.3),0,0,Math.PI*2);ctx.fill();
          const spin=.72+Math.abs(Math.cos(performance.now()*.005+ent.z*.2))*.28;ctx.save();ctx.translate(center.x,center.y);ctx.scale(ent.type==='ORB'?spin:1,1);
          ctx.fillStyle=ent.type==='SHIELD_ORB'?'#10b981':ent.type==='THUNDER_ORB'?'#38bdf8':'#facc15';ctx.strokeStyle=ent.type==='ORB'?'#fef9c3':'#fff';ctx.lineWidth=Math.max(1.2,3*center.p);ctx.beginPath();ctx.arc(0,0,safeRad(radius),0,Math.PI*2);ctx.fill();ctx.stroke();
          if(radius>=6){ctx.fillStyle=ent.type==='ORB'?'#b45309':'#fff';ctx.font='900 '+Math.round(radius*1.05)+'px Kanit,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(ent.type==='SHIELD_ORB'?'🛡':ent.type==='THUNDER_ORB'?'⚡':'★',0,1);}ctx.restore();return;
        }
        if(ent.type==='PILLAR'){
          const zBack=Math.max(RUNNER_CFG.Z_FAR,ent.z-(ent.len||spec.len)),zFront=Math.min(RUNNER_CFG.Z_CAM-3.2,ent.z);if(zFront<=RUNNER_CFG.Z_FAR||zBack>=RUNNER_CFG.Z_CAM-3.2)return;
          const colors=RUNNER_CFG.TRAIN_COLORS[(ent.colorIdx||0)%RUNNER_CFG.TRAIN_COLORS.length],half=spec.w*.5,height=spec.h;
          const fBL=project(ent.lane-half,0,zFront),fBR=project(ent.lane+half,0,zFront),fTL=project(ent.lane-half,height,zFront),fTR=project(ent.lane+half,height,zFront);
          const bBL=project(ent.lane-half,0,zBack),bBR=project(ent.lane+half,0,zBack),bTL=project(ent.lane-half,height,zBack),bTR=project(ent.lane+half,height,zBack);
          if(ent.lane<0){ctx.fillStyle=colors.side;ctx.beginPath();ctx.moveTo(bBR.x,bBR.y);ctx.lineTo(fBR.x,fBR.y);ctx.lineTo(fTR.x,fTR.y);ctx.lineTo(bTR.x,bTR.y);ctx.closePath();ctx.fill();}
          else if(ent.lane>0){ctx.fillStyle=colors.side;ctx.beginPath();ctx.moveTo(bBL.x,bBL.y);ctx.lineTo(fBL.x,fBL.y);ctx.lineTo(fTL.x,fTL.y);ctx.lineTo(bTL.x,bTL.y);ctx.closePath();ctx.fill();}
          ctx.fillStyle=colors.roof;ctx.beginPath();ctx.moveTo(bTL.x,bTL.y);ctx.lineTo(bTR.x,bTR.y);ctx.lineTo(fTR.x,fTR.y);ctx.lineTo(fTL.x,fTL.y);ctx.closePath();ctx.fill();
          if(ent.z<=RUNNER_CFG.Z_CAM-3.2){const fw=fBR.x-fBL.x,fh=fBL.y-fTL.y;ctx.fillStyle=colors.body;runnerRoundRect(ctx,fTL.x,fTL.y,fw,fh,Math.max(2,fw*.08));ctx.fill();ctx.strokeStyle='#0f172a';ctx.lineWidth=Math.max(1,2*fTL.p);ctx.stroke();ctx.fillStyle='#0f172a';runnerRoundRect(ctx,fTL.x+fw*.12,fTL.y+fh*.14,fw*.76,fh*.28,Math.max(1,fw*.05));ctx.fill();ctx.fillStyle='#bae6fd';ctx.fillRect(fTL.x+fw*.16,fTL.y+fh*.18,fw*.24,fh*.08);ctx.fillStyle=colors.stripe;ctx.fillRect(fTL.x+fw*.04,fTL.y+fh*.56,fw*.92,fh*.10);ctx.fillStyle=ent.extraSpeed>0?'#fef08a':'#f8fafc';const light=Math.max(1.5,fw*.09);ctx.beginPath();ctx.arc(fTL.x+fw*.22,fTL.y+fh*.78,light,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.arc(fTL.x+fw*.78,fTL.y+fh*.78,light,0,Math.PI*2);ctx.fill();}return;
        }
        if(ent.z<RUNNER_CFG.Z_FAR||ent.z>8)return;
        const half=spec.w*.5,baseLeft=project(ent.lane-half,0,ent.z),baseRight=project(ent.lane+half,0,ent.z),topLeft=project(ent.lane-half,spec.h,ent.z),width=baseRight.x-baseLeft.x,height=baseLeft.y-topLeft.y;
        if(ent.type==='LOW'||ent.type==='AXE'||ent.type==='RIFT'){
          ctx.fillStyle=ent.type==='RIFT'?'#312e81':ent.type==='LOW'?'#7f1d1d':'#ef4444';ctx.fillRect(baseLeft.x,baseLeft.y-height*.62,width,height*.62);if(ent.type==='LOW'){ctx.strokeStyle='#450a0a';ctx.lineWidth=Math.max(1,2*baseLeft.p);ctx.strokeRect(baseLeft.x,baseLeft.y-height*.62,width,height*.62);}ctx.fillStyle='#facc15';ctx.fillRect(baseLeft.x,baseLeft.y-height*.62,width,height*.14);
          if(width>38){ctx.fillStyle='#fff';ctx.font='900 '+Math.max(10,Math.round(width*.18))+'px Kanit,sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillText('▲ กระโดด',baseLeft.x+width*.5,topLeft.y-3);}return;
        }
        if(ent.type==='HIGH'){
          const bottom=project(ent.lane-half,spec.bottomY,ent.z),top=project(ent.lane-half,spec.bottomY+spec.h,ent.z),postW=Math.max(3,width*.11);
          ctx.fillStyle='#1e293b';ctx.fillRect(baseLeft.x,top.y,postW,baseLeft.y-top.y);ctx.fillRect(baseRight.x-postW,top.y,postW,baseRight.y-top.y);
          ctx.fillStyle='#0284c7';runnerRoundRect(ctx,top.x,top.y,width,bottom.y-top.y,Math.max(2,width*.05));ctx.fill();ctx.fillStyle='#facc15';ctx.fillRect(top.x,bottom.y-(bottom.y-top.y)*.18,width,(bottom.y-top.y)*.18);
          if(width>38){ctx.fillStyle='#fff';ctx.font='900 '+Math.max(10,Math.round(width*.19))+'px Kanit,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('▼ สไลด์',top.x+width*.5,top.y+(bottom.y-top.y)*.44);}return;
        }
        const bottom=project(ent.lane,0,ent.z),top=project(ent.lane,spec.h,ent.z),objW=Math.max(4,spec.w*bottom.lw),objH=Math.max(8,bottom.y-top.y);
        if(ent.type==='CRYSTAL'){ctx.fillStyle='#c026d3';ctx.strokeStyle='#f5d0fe';ctx.lineWidth=Math.max(1,2.5*bottom.p);ctx.beginPath();ctx.moveTo(bottom.x,top.y);ctx.lineTo(bottom.x+objW*.5,top.y+objH*.45);ctx.lineTo(bottom.x,bottom.y);ctx.lineTo(bottom.x-objW*.5,top.y+objH*.45);ctx.closePath();ctx.fill();ctx.stroke();}
        else{ctx.fillStyle=ent.type==='FIRE'?'#f97316':'#e11d48';runnerRoundRect(ctx,bottom.x-objW*.5,top.y,objW,objH,Math.max(2,objW*.15));ctx.fill();}
      }

      function drawRunnerCharacterBack(ctx, projector) {
        const armor=(window.ARMOR_PRESETS&&window.ARMOR_PRESETS[window.GameState.p1Color])||{armor:'#0284c7',dark:'#0c4a6e',energy:'#38bdf8',trim:'#f8fafc',cloth:'#082f49'};
        const weapon=window.WEAPON_PRESETS&&window.WEAPON_PRESETS[window.GameState.p1Weapon];
        const ground=projector.project(Runner.lanePos,0,0),player=projector.project(Runner.lanePos,Runner.y,0),sliding=Runner.slideTimer>0,unit=projector.unitH;
        const phase=performance.now()*(.011+(Runner.speed-Runner.baseSpeed)*.00025),stride=Runner.grounded&&!sliding?Math.sin(phase):0,bob=Runner.grounded&&!sliding?Math.abs(Math.cos(phase))*unit*.035:0,tilt=(Runner.lane-Runner.lanePos)*.20;
        const bodyH=unit*(sliding?.58:1.28),bodyW=unit*(sliding?.68:.48),shadow=Math.max(.45,1-Runner.y*.22);
        ctx.fillStyle='rgba(15,23,42,.34)';ctx.beginPath();ctx.ellipse(ground.x,ground.y+4,unit*.38*shadow,unit*.12*shadow,0,0,Math.PI*2);ctx.fill();
        ctx.save();ctx.translate(player.x,player.y-bob);ctx.rotate(tilt);if(Runner.invuln>0&&Math.floor(performance.now()*.018)%2===0)ctx.globalAlpha=.5;
        if(Runner.feverTimer>0||Runner.thunderTimer>0){ctx.strokeStyle=Runner.feverTimer>0?'#facc15':'#38bdf8';ctx.lineWidth=3;ctx.globalAlpha=.7;ctx.beginPath();ctx.ellipse(0,-bodyH*.5,bodyW*1.1,bodyH*.62,0,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
        const legW=unit*.16,legH=sliding?unit*.18:unit*.44;ctx.fillStyle='#1e293b';
        if(sliding){ctx.fillRect(-bodyW*.45,-legH*.38,bodyW*.56,legW);ctx.fillRect(bodyW*.02,-legH*.12,bodyW*.58,legW);}
        else{ctx.fillRect(-bodyW*.39,-legH+stride*unit*.045,legW,legH);ctx.fillRect(bodyW*.39-legW,-legH-stride*unit*.045,legW,legH);}
        ctx.fillStyle='#f8fafc';ctx.fillRect(-bodyW*.43,-unit*.09+stride*unit*.045,legW+4,unit*.09);ctx.fillRect(bodyW*.43-legW-4,-unit*.09-stride*unit*.045,legW+4,unit*.09);
        const torsoY=-legH-(sliding?unit*.27:unit*.50),torsoH=sliding?unit*.30:unit*.50;ctx.fillStyle=armor.armor;ctx.strokeStyle='#0f172a';ctx.lineWidth=2.2;
        runnerRoundRect(ctx,-bodyW*.5,torsoY,bodyW,torsoH,unit*.10);ctx.fill();ctx.stroke();
        ctx.fillStyle=weapon?weapon.color:armor.energy;runnerRoundRect(ctx,-bodyW*.23,torsoY+torsoH*.18,bodyW*.46,torsoH*.52,unit*.05);ctx.fill();
        if(!sliding){ctx.strokeStyle=armor.armor;ctx.lineWidth=unit*.13;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-bodyW*.45,torsoY+unit*.06);ctx.lineTo(-bodyW*.66,torsoY+unit*(.32+stride*.07));ctx.stroke();ctx.beginPath();ctx.moveTo(bodyW*.45,torsoY+unit*.06);ctx.lineTo(bodyW*.66,torsoY+unit*(.32-stride*.07));ctx.stroke();}
        const headR=unit*.20,headY=torsoY-headR*.78;ctx.fillStyle='#0f172a';ctx.beginPath();ctx.arc(0,headY,headR,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f8fafc';ctx.lineWidth=2;ctx.stroke();
        ctx.fillStyle=Runner.feverTimer>0?'#facc15':'#ef4444';ctx.fillRect(-headR*.85,headY-headR*.08,headR*1.7,headR*.25);
        ctx.strokeStyle=weapon?weapon.color:armor.energy;ctx.lineWidth=Math.max(3,unit*.05);ctx.lineCap='round';ctx.beginPath();ctx.moveTo(bodyW*.42,torsoY+torsoH*.36);ctx.lineTo(bodyW*.75,torsoY-unit*(sliding?.12:.68));ctx.stroke();
        if(Runner.slashTimer>0){ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(3,unit*.07);ctx.beginPath();ctx.arc(0,torsoY,unit*.64,Math.PI*1.15,Math.PI*1.85);ctx.stroke();}
        ctx.restore();
      }

      function drawRunnerScene2D(ctx,w,h){
        const projector=createRunnerProjector(w,h),zone=RUNNER_CFG.ZONES[Runner.zoneIdx%RUNNER_CFG.ZONES.length]||RUNNER_CFG.ZONES[0];
        drawRunnerBrightBg(ctx,w,h,projector,zone);
        for(const ent of Runner.entities){if(!ent||ent.broken||ent.type==='ORB'||ent.type==='SHIELD_ORB'||ent.type==='THUNDER_ORB'||ent.z<-78||ent.z>2)continue;const zBack=Math.max(RUNNER_CFG.Z_FAR,ent.z-(ent.len||1)),left=projector.project(ent.lane-.44,0,zBack),right=projector.project(ent.lane+.44,0,zBack),nearR=projector.project(ent.lane+.44,0,Math.min(2,ent.z+2.5)),nearL=projector.project(ent.lane-.44,0,Math.min(2,ent.z+2.5));ctx.fillStyle=ent.type==='PILLAR'?'rgba(239,68,68,.22)':ent.type==='HIGH'?'rgba(2,132,199,.22)':'rgba(245,158,11,.22)';ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.lineTo(right.x,right.y);ctx.lineTo(nearR.x,nearR.y);ctx.lineTo(nearL.x,nearL.y);ctx.closePath();ctx.fill();}
        const visible=Runner.entities.filter(ent=>ent&&!ent.broken).sort((a,b)=>a.z-b.z);
        for(const ent of visible)if(ent.z<=.25)drawRunnerEntity3D(ctx,ent,projector);
        drawRunnerCharacterBack(ctx,projector);
        for(const ent of visible)if(ent.z>.25)drawRunnerEntity3D(ctx,ent,projector);
        if(Runner.hitFlash>0){ctx.fillStyle='rgba(239,68,68,'+(Runner.hitFlash*.9).toFixed(2)+')';ctx.fillRect(0,0,w,h);}
      }

      function renderFallback2D(nowSec) {
        if (!fbCtx || !fbCanvas) return;
        const sz = ensureCanvasSize(), w = sz.w, h = sz.h, dpr = sz.dpr;
        fbCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const isRunner = (window.GameState.mode === 'runner' && window.GameState.active);
        const st = window.ARENA_PRESETS[isRunner ? ARENA_CYCLE[Runner.zoneIdx % 4] : window.GameState.arena] || window.ARENA_PRESETS.moonlit;

        try { drawArenaBackground(fbCtx, w, h, st, nowSec); } catch (e) {}
        if (isRunner) {
          try { drawRunnerScene2D(fbCtx, w, h, st); } catch (e) {}
          try { drawParticles2D(fbCtx); } catch (e) {}
          return;
        }
        try { drawArenaFloor(fbCtx, w, h, st); } catch (e) {}

        const p1Pre = window.ARMOR_PRESETS[window.GameState.p1Color] || window.ARMOR_PRESETS.azure;
        const p2Pre = window.ARMOR_PRESETS[window.GameState.p2Color] || window.ARMOR_PRESETS.crimson;
        const sorted = [{ f: Match.p1, pre: p1Pre }, { f: Match.p2, pre: p2Pre }].sort((a, b) => a.f.z - b.f.z);

        // Wet-obsidian crisp mirror reflections underneath fighters
        if (window.GameState.quality !== 'low') {
          for (let i = 0; i < sorted.length; i++) {
            try { drawSamuraiBody(fbCtx, sorted[i].f, sorted[i].pre, nowSec, true); } catch (e) {}
          }
        }
        // Contact shadows & foot aura rings
        for (let i = 0; i < sorted.length; i++) {
          try {
            const gp = project2D(sorted[i].f.x, 0, sorted[i].f.z), s = safeRad(gp.scale * 0.029);
            fbCtx.save(); fbCtx.translate(gp.sx, gp.sy);
            fbCtx.globalAlpha = 0.62; fbCtx.fillStyle = '#000'; fbCtx.beginPath(); fbCtx.ellipse(0, 0, 28*s, 9*s, 0, 0, Math.PI*2); fbCtx.fill();
            fbCtx.globalAlpha = 0.8; fbCtx.strokeStyle = sorted[i].pre.energy; fbCtx.lineWidth = Math.max(1.5, 2.4*s);
            fbCtx.beginPath(); fbCtx.ellipse(0, 0, 34*s, 11*s, 0, 0, Math.PI*2); fbCtx.stroke(); fbCtx.restore();
          } catch (e) {}
        }
        // Afterimages
        for (let i = 0; i < Match.afterimages.length; i++) {
          const ag = Match.afterimages[i]; if (!ag || !ag.active) continue;
          const ap = project2D(ag.x, ag.y, ag.z), as = safeRad(ap.scale * 0.03);
          fbCtx.save(); fbCtx.translate(ap.sx, ap.sy); fbCtx.globalAlpha = Math.max(0, (ag.life / ag.maxLife) * 0.36);
          fbCtx.fillStyle = ag.color; roundedRectPath(fbCtx, -16*as, -74*as, 32*as, 40*as, 6*as); fbCtx.fill(); fbCtx.restore();
        }
        // Main fighters
        for (let i = 0; i < sorted.length; i++) {
          try { drawSamuraiBody(fbCtx, sorted[i].f, sorted[i].pre, nowSec, false); } catch (e) {}
        }
        try { drawParticles2D(fbCtx); } catch (e) {}
        try { drawUltCutIn(fbCtx, w, h); } catch (e) {}
      }

      /* ==================== VERIFIED THREE.JS r128 ENGINE ==================== */
      const Engine3D = {
        ready: false, scene: null, camera: null, renderer: null,
        floorMesh: null, outerRing: null, moonMesh: null, p1Rig: null, p2Rig: null,
        runnerRoad: null, runnerLaneLines: [], runnerObjects: [], runnerScenery: [], runnerEffects: [], runnerTrail: null,
        init() {
          if (this.ready || typeof window.THREE === 'undefined' || !glCanvas) return false;
          try {
            const THREE = window.THREE;
            this.renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
            const gl = this.renderer.getContext();
            if (!gl || (gl.isContextLost && gl.isContextLost())) { this.ready = false; return false; }
            glCanvas.addEventListener('webglcontextlost', e => { e.preventDefault(); Engine3D.ready = false; setActiveCanvas('2d'); window.showToast('สลับกลับโหมด 2.5D HD อัตโนมัติ'); }, false);
            const sz = ensureCanvasSize();
            this.renderer.setPixelRatio(sz.dpr); this.renderer.setSize(sz.w, sz.h, false);
            if (THREE.sRGBEncoding) this.renderer.outputEncoding = THREE.sRGBEncoding;
            this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.15;

            this.scene = new THREE.Scene(); this.scene.background = new THREE.Color(0x081126); this.scene.fog = new THREE.FogExp2(0x081126, 0.018);
            this.camera = new THREE.PerspectiveCamera(44, sz.w / sz.h, 0.1, 180);
            this.camera.position.set(0, 4.1, 11.4); this.camera.lookAt(0, 1.55, 0);

            this.scene.add(new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 1.15));
            const key = new THREE.DirectionalLight(0xf1f5f9, 1.35); key.position.set(7, 16, 10); this.scene.add(key);

            this.moonMesh = new THREE.Mesh(new THREE.SphereGeometry(2.8, 24, 24), new THREE.MeshBasicMaterial({ color: 0xe0f2fe }));
            this.moonMesh.position.set(0, 15.2, -38); this.scene.add(this.moonMesh);

            this.floorMesh = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.0, 0.6, 64), new THREE.MeshStandardMaterial({ color: 0x0e1b33, roughness: 0.34, metalness: 0.56 }));
            this.floorMesh.position.y = -0.3; this.scene.add(this.floorMesh);

            this.outerRing = new THREE.Mesh(new THREE.RingGeometry(8.1, 8.48, 64), new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
            this.outerRing.rotation.x = -Math.PI / 2; this.outerRing.position.y = 0.015; this.scene.add(this.outerRing);

            this.p1Rig = this.createWarrior(THREE, window.ARMOR_PRESETS[window.GameState.p1Color]);
            this.p2Rig = this.createWarrior(THREE, window.ARMOR_PRESETS[window.GameState.p2Color]);
            const selectedWeapon = window.WEAPON_PRESETS ? window.WEAPON_PRESETS[window.GameState.p1Weapon] : null;
            if (selectedWeapon) this.applyWeaponVisual(this.p1Rig, selectedWeapon);
            this.scene.add(this.p1Rig.root); this.scene.add(this.p2Rig.root);

            this.renderer.render(this.scene, this.camera);
            this.ready = true;
            this.ensureRunnerScene();
            this.applyArena(window.GameState.arena);
            setActiveCanvas('3d');
            return true;
          } catch (e) {
            this.ready = false; setActiveCanvas('2d');
            window.showToast('WebGL ไม่พร้อม — ใช้โหมด 2.5D HD แทน');
            return false;
          }
        },
        createWarrior(THREE, pre) {
          const root = new THREE.Group();
          const aMat = new THREE.MeshStandardMaterial({ color: hexToInt(pre.armor), roughness: 0.28, metalness: 0.65 });
          const tMat = new THREE.MeshStandardMaterial({ color: hexToInt(pre.trim), roughness: 0.2, metalness: 0.85 });
          const gMat = new THREE.MeshStandardMaterial({ color: hexToInt(pre.energy), emissive: hexToInt(pre.energy), emissiveIntensity: 2.0 });
          const light = new THREE.PointLight(hexToInt(pre.energy), 2.4, 9, 1.5); light.position.set(0, 1.3, 0.5); root.add(light);
          const auraMat = new THREE.MeshBasicMaterial({ color: hexToInt(pre.energy), transparent: true, opacity: 0.6, side: THREE.DoubleSide });
          const aura = new THREE.Mesh(new THREE.RingGeometry(0.54, 0.66, 32), auraMat); aura.rotation.x = -Math.PI / 2; aura.position.y = 0.025; root.add(aura);
          const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 0.34), aMat); body.position.y = 1.25; root.add(body);
          const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 16), aMat); head.position.y = 1.78; root.add(head);

          const limbMat = aMat;
          const leftLegPivot = new THREE.Group(); leftLegPivot.position.set(-0.17, 0.86, 0); root.add(leftLegPivot);
          const leftThigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.38, 6, 10), limbMat); leftThigh.position.y = -0.26; leftLegPivot.add(leftThigh);
          const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.34), tMat); leftBoot.position.set(0, -0.57, 0.08); leftLegPivot.add(leftBoot);
          const rightLegPivot = new THREE.Group(); rightLegPivot.position.set(0.17, 0.86, 0); root.add(rightLegPivot);
          const rightThigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.38, 6, 10), limbMat); rightThigh.position.y = -0.26; rightLegPivot.add(rightThigh);
          const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.34), tMat); rightBoot.position.set(0, -0.57, 0.08); rightLegPivot.add(rightBoot);

          const leftArmPivot = new THREE.Group(); leftArmPivot.position.set(-0.36, 1.48, 0); root.add(leftArmPivot);
          const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 6, 10), limbMat); leftArm.position.y = -0.22; leftArmPivot.add(leftArm);
          const leftForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.30, 6, 10), tMat); leftForearm.position.set(0, -0.50, 0); leftArmPivot.add(leftForearm);
          const rightArmPivot = new THREE.Group(); rightArmPivot.position.set(0.36, 1.48, 0); root.add(rightArmPivot);
          const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.36, 6, 10), limbMat); rightArm.position.y = -0.22; rightArmPivot.add(rightArm);
          const rightForearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.30, 6, 10), tMat); rightForearm.position.set(0, -0.50, 0); rightArmPivot.add(rightForearm);

          const sashMat = new THREE.MeshStandardMaterial({ color:hexToInt(pre.cloth || pre.energy), roughness:0.38, metalness:0.18 });
          const sash = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 1.18, 1, 5), sashMat); sash.position.set(-0.34, 1.05, -0.20); sash.rotation.z = -0.20; sash.rotation.y = 0.18; root.add(sash);
          const sashTail = sash.clone(); sashTail.position.set(-0.62, 0.58, -0.18); sashTail.rotation.z = -0.58; sashTail.scale.set(0.7, 0.75, 1); root.add(sashTail);

          const katana = new THREE.Group(); katana.position.set(0.38, 1.25, 0.55); katana.rotation.x = Math.PI * 0.38; root.add(katana);
          const shield = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1), new THREE.MeshBasicMaterial({ color: hexToInt(pre.energy), transparent: true, opacity: 0.28, wireframe: true }));
          shield.position.set(0, 1.2, 0.45); shield.visible = false; root.add(shield);
          return { root, aMat, tMat, gMat, light, auraMat, katana, shield, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot };
        },
        applyWeaponVisual(rig, weapon) {
          if (!rig || !rig.katana || !weapon || typeof window.THREE === 'undefined') return;
          const THREE = window.THREE;
          while (rig.katana.children.length) rig.katana.remove(rig.katana.children[0]);
          const color = hexToInt(weapon.color);
          const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.8, roughness: 0.22, metalness: 0.82 });
          const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.35 });

          if (weapon.shape === 'kanabo') {
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 1.28, 12), darkMat); handle.position.y = -0.50; rig.katana.add(handle);
            for (let i = 0; i < 5; i++) {
              const band = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.012, 6, 12), mat); band.position.y = -0.82 + i * 0.16; band.rotation.x = Math.PI / 2; rig.katana.add(band);
            }
            const head = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.23, 1.18, 14), mat); head.rotation.z = Math.PI / 2; head.position.y = 0.42; rig.katana.add(head);
          } else if (weapon.shape === 'naginata' || weapon.shape === 'yari') {
            const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 1.72, 10), darkMat); shaft.position.y = -0.38; rig.katana.add(shaft);
            for (let i = 0; i < 3; i++) {
              const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.057, 0.008, 5, 10), mat); wrap.position.y = -0.78 + i * 0.22; wrap.rotation.x = Math.PI / 2; rig.katana.add(wrap);
            }
            const blade = new THREE.Mesh(new THREE.ConeGeometry(weapon.shape === 'yari' ? 0.18 : 0.24, weapon.shape === 'yari' ? 0.68 : 0.88, 8), mat); blade.position.y = 0.88; rig.katana.add(blade);
          } else if (weapon.shape === 'kusarigama') {
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.1, 8), darkMat); handle.position.y = -0.34; rig.katana.add(handle);
            for (let i = 0; i < 5; i++) { const link = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.018, 6, 10), mat); link.position.set(0.10, 0.24 + i * 0.15, 0); link.rotation.z = i % 2 ? Math.PI / 2 : 0; rig.katana.add(link); }
            const sickle = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.055, 8, 18, Math.PI * 1.35), mat); sickle.position.set(0.38, 1.02, 0); rig.katana.add(sickle);
          } else {
            const length = weapon.shape === 'shortSword' ? 1.05 : weapon.shape === 'longSword' || weapon.shape === 'moonSword' ? 1.78 : 1.45;
            const bladeShape = new THREE.Shape();
            const width = weapon.shape === 'moonSword' ? 0.14 : weapon.shape === 'shortSword' ? 0.082 : 0.10;
            bladeShape.moveTo(-width * 0.55, -length * 0.48);
            bladeShape.lineTo(width * 0.55, -length * 0.48);
            bladeShape.lineTo(width * 0.42, length * 0.40);
            bladeShape.lineTo(width * 0.10, length * 0.50);
            bladeShape.lineTo(-width * 0.10, length * 0.50);
            bladeShape.lineTo(-width * 0.42, length * 0.40);
            bladeShape.closePath();
            const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(bladeShape, { depth:0.055, bevelEnabled:true, bevelSize:0.012, bevelThickness:0.012, bevelSegments:2 }), mat);
            blade.position.set(0, 0.24, -0.0275);
            if (weapon.shape === 'curvedSword' || weapon.shape === 'tachi') blade.rotation.z = -0.12;
            if (weapon.shape === 'raiden') blade.rotation.z = 0.10;
            if (weapon.shape === 'moonSword') blade.rotation.z = 0.16;
            rig.katana.add(blade);

            const fuller = new THREE.Mesh(new THREE.BoxGeometry(0.018, length * 0.78, 0.014), new THREE.MeshBasicMaterial({ color:0xffffff, transparent:true, opacity:0.72 })); fuller.position.set(0, length * 0.12, 0.058); rig.katana.add(fuller);
            const guard = new THREE.Mesh(new THREE.BoxGeometry(weapon.shape === 'moonSword' ? 0.42 : 0.30, 0.065, 0.16), darkMat); guard.position.y = -length * 0.50 + 0.42; rig.katana.add(guard);
            const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.46, 10), darkMat); handle.position.y = -length * 0.50 + 0.12; rig.katana.add(handle);
          }
          rig.katana.scale.y = weapon.range;
        },
        applyPreset(rig, pre) {
          if (!rig || !pre) return;
          const he = hexToInt(pre.energy);
          rig.aMat.color.setHex(hexToInt(pre.armor)); rig.tMat.color.setHex(hexToInt(pre.trim));
          rig.gMat.color.setHex(he); rig.gMat.emissive.setHex(he);
          rig.light.color.setHex(he); rig.auraMat.color.setHex(he);
        },
        applyArena(key) {
          if (!this.ready) return;
          if (window.GameState.mode === 'runner') return;
          const st = window.ARENA_PRESETS[key] || window.ARENA_PRESETS.moonlit;
          this.scene.background.setHex(hexToInt(st.fog)); this.scene.fog.color.setHex(hexToInt(st.fog));
          this.floorMesh.material.color.setHex(hexToInt(st.floor));
          this.outerRing.material.color.setHex(hexToInt(st.rune));
          this.moonMesh.material.color.setHex(hexToInt(st.moon));
        },
        ensureRunnerScene() {
          if (!this.ready || this.runnerRoad) return;
          const THREE = window.THREE;
          const st = window.ARENA_PRESETS[window.GameState.arena] || window.ARENA_PRESETS.moonlit;
          this.runnerRoad = new THREE.Mesh(
            new THREE.PlaneGeometry(8.4, 86),
            new THREE.MeshStandardMaterial({ color: hexToInt(st.floor), roughness: 0.42, metalness: 0.18 })
          );
          this.runnerRoad.rotation.x = -Math.PI / 2;
          this.runnerRoad.position.set(0, -0.02, -31);
          this.scene.add(this.runnerRoad);

          for (const laneX of [-LANE_WIDTH, LANE_WIDTH]) {
            const line = new THREE.Mesh(
              new THREE.BoxGeometry(0.035, 0.018, 86),
              new THREE.MeshBasicMaterial({ color: hexToInt(st.rune), transparent: true, opacity: 0.62 })
            );
            line.position.set(laneX, 0.01, -31);
            this.scene.add(line);
            this.runnerLaneLines.push(line);
          }

          this.runnerTrail = new THREE.Group();
          for (let i = 0; i < 22; i++) {
            const spark = new THREE.Mesh(
              new THREE.SphereGeometry(0.035 + (i % 4) * 0.012, 6, 6),
              new THREE.MeshBasicMaterial({ color:[0x22d3ee,0xfacc15,0xf472b6,0x34d399][i % 4], transparent:true, opacity:0.72 })
            );
            spark.position.set((Math.random() - 0.5) * 8.2, 0.25 + Math.random() * 2.5, -6 - i * 4);
            spark.userData.baseZ = spark.position.z;
            spark.userData.phase = Math.random() * Math.PI * 2;
            this.runnerTrail.add(spark);
          }
          this.scene.add(this.runnerTrail);

          for (let i = 0; i < 12; i++) {
            const side = i % 2 === 0 ? -1 : 1;
            const x = side * (5.8 + (i % 3) * 0.42);
            const z = -5 - i * 7.5;
            const gate = new THREE.Group();
            const stone = new THREE.MeshStandardMaterial({ color: 0x263b5a, roughness: 0.5, metalness: 0.32 });
            const glow = new THREE.MeshBasicMaterial({ color: hexToInt(st.rune), transparent: true, opacity: 0.78 });
            const leftPost = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 3.8, 8), stone); leftPost.position.set(-1.25, 1.9, 0);
            const rightPost = leftPost.clone(); rightPost.position.x = 1.25;
            const beam = new THREE.Mesh(new THREE.BoxGeometry(3.25, 0.18, 0.22), stone); beam.position.y = 3.65;
            const roof = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.12, 0.45), stone); roof.position.y = 3.95;
            const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), glow); lantern.position.set(side * 0.18, 3.18, 0.16);
            gate.add(leftPost, rightPost, beam, roof, lantern);
            gate.position.set(x, 0, z);
            gate.userData.baseZ = z;
            gate.userData.phase = i * 0.7;
            this.scene.add(gate);
            this.runnerScenery.push(gate);
          }
        },
        makeTextSprite(text, color) {
          const canvas = document.createElement('canvas'); canvas.width = 256; canvas.height = 64;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = 'rgba(3,7,18,0.88)'; ctx.fillRect(0, 0, 256, 64);
          ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.strokeRect(3, 3, 250, 58);
          ctx.fillStyle = '#ffffff'; ctx.font = '800 28px Kanit, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(text, 128, 34);
          const THREE = window.THREE;
          const texture = new THREE.CanvasTexture(canvas);
          const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: true }));
          sprite.scale.set(2.0, 0.5, 1);
          return sprite;
        },
        createRunnerObject(ent) {
          const THREE = window.THREE;
          const group = new THREE.Group();
          let material;
          const addMesh = (geometry, color, emissive = 0x000000, emissiveIntensity = 0) => {
            material = new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity, roughness: 0.28, metalness: 0.5 });
            const mesh = new THREE.Mesh(geometry, material); group.add(mesh); return mesh;
          };

          if (ent.type === 'ORB') {
            const m = addMesh(new THREE.SphereGeometry(0.34, 18, 18), 0x00e5ff, 0x00e5ff, 2.2); m.position.y = 0.72;
          } else if (ent.type === 'SHIELD_ORB') {
            const m = addMesh(new THREE.SphereGeometry(0.38, 18, 18), 0x00e676, 0x00e676, 2.2); m.position.y = 0.72;
          } else if (ent.type === 'THUNDER_ORB') {
            const m = addMesh(new THREE.SphereGeometry(0.38, 18, 18), 0xfacc15, 0xfacc15, 2.4); m.position.y = 0.72;
          } else if (ent.type === 'LOW' || ent.type === 'AXE' || ent.type === 'RIFT') {
            const isLow = ent.type === 'LOW';
            const color = isLow ? 0x7f1d1d : ent.type === 'AXE' ? 0x94a3b8 : 0x312e81;
            const height = ent.type === 'RIFT' ? 0.14 : isLow ? RUNNER_CFG.OBS.LOW.h * 0.62 : 0.48;
            const m = addMesh(new THREE.BoxGeometry(1.55, height, 0.42), color, isLow ? 0x000000 : color, isLow ? 0 : 0.8); m.position.y = ent.type === 'RIFT' ? 0.12 : height * 0.5;
            if (isLow) { material.transparent = false; material.opacity = 1; material.roughness = 0.82; material.metalness = 0.08; }
            if (ent.type === 'LOW') {
              const label = this.makeTextSprite('กระโดด', '#facc15'); label.position.set(0, 1.05, 0); group.add(label);
              const warning = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.025, 6, 24), new THREE.MeshBasicMaterial({ color:0xfacc15, transparent:true, opacity:0.72 }));
              warning.rotation.x = Math.PI / 2; warning.position.y = 0.04; warning.name = 'warning-ring'; group.add(warning);
            }
          } else if (ent.type === 'HIGH') {
            const beam = addMesh(new THREE.BoxGeometry(1.85, 0.28, 0.34), 0x0284c7, 0x0284c7, 1.2); beam.position.y = 1.22;
            const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
            const left = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), postMat); left.position.set(-0.78, 0.6, 0);
            const right = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 0.16), postMat); right.position.set(0.78, 0.6, 0);
            group.add(left, right); const label = this.makeTextSprite('สไลด์', '#dbeafe'); label.position.set(0, 1.72, 0); group.add(label);
            const warning = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.025, 6, 24), new THREE.MeshBasicMaterial({ color:0x67e8f9, transparent:true, opacity:0.72 }));
            warning.rotation.x = Math.PI / 2; warning.position.y = 0.04; warning.name = 'warning-ring'; group.add(warning);
          } else if (ent.type === 'PILLAR') {
            const m = addMesh(new THREE.BoxGeometry(1.35, 2.8, 1.35), 0x7f1d1d, 0x1f0a0a, 0.08); m.position.y = 1.4;
            material.transparent = false; material.opacity = 1; material.roughness = 0.72; material.metalness = 0.12;
          } else if (ent.type === 'CRYSTAL') {
            const m = addMesh(new THREE.OctahedronGeometry(0.58, 0), 0xd946ef, 0xd946ef, 1.8); m.position.y = 0.75;
          } else if (ent.type === 'KNIGHT') {
            const m = addMesh(new THREE.BoxGeometry(1.0, 1.75, 0.55), 0xf43f5e, 0xf43f5e, 0.55); m.position.y = 0.88;
          } else if (ent.type === 'FIRE') {
            const m = addMesh(new THREE.ConeGeometry(0.48, 2.0, 8), 0xf97316, 0xf97316, 1.4); m.position.y = 1.0;
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 18), new THREE.MeshBasicMaterial({ color:0xfde047, transparent:true, opacity:0.82 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.12; group.add(ring);
          }
          ent._mesh = group;
          this.scene.add(group);
          return group;
        },
        renderRunner(nowSec) {
          this.ensureRunnerScene();
          const THREE = window.THREE;
          const st = window.ARENA_PRESETS[window.GameState.arena] || window.ARENA_PRESETS.moonlit;
          const runnerStageColors = [0x4d75a1, 0x355fa7, 0x7b2f45, 0x3d2d68];
          const runnerStageFogs = [0x4d75a1, 0x1d5a88, 0x8f3a45, 0x5a3d82];
          const zoneColor = runnerStageColors[Runner.zoneIdx % runnerStageColors.length];
          const zoneFog = runnerStageFogs[Runner.zoneIdx % runnerStageFogs.length];
          this.scene.background.setHex(zoneColor); this.scene.fog = new THREE.FogExp2(zoneFog, 0.011 + Runner.zoneIdx * 0.002);
          this.renderer.setClearColor(zoneColor, 1);
          this.renderer.toneMappingExposure = 1.8;
          this.floorMesh.visible = false;
          this.outerRing.visible = false;
          this.runnerRoad.visible = true;
          const roadColors = [0x1a5570, 0x31548a, 0x6a3845, 0x4e3b72];
          this.runnerRoad.material = new THREE.MeshStandardMaterial({ color:roadColors[Runner.zoneIdx % roadColors.length], roughness:0.38, metalness:0.22 });
          this.runnerLaneLines.forEach((line, index) => {
            line.visible = true;
            line.material.color.setHex([0x22d3ee,0xf472b6][index % 2]);
            line.material.transparent = true;
            line.material.opacity = 0.82;
          });
          if (this.runnerTrail) {
            this.runnerTrail.visible = true;
            for (const spark of this.runnerTrail.children) {
              spark.position.z = spark.userData.baseZ + ((Runner.trackOffset + 4) % 88);
              if (spark.position.z > 12) spark.position.z -= 88;
              spark.position.y += Math.sin(nowSec * 2.8 + spark.userData.phase) * 0.0018;
              spark.scale.setScalar(0.75 + (Math.sin(nowSec * 5 + spark.userData.phase) + 1) * 0.28);
            }
          }
          this.p2Rig.root.visible = false;

          this.p1Rig.root.visible = true;
          const runPhase = nowSec * (8.8 + Runner.speed * 0.035);
          const runBob = Runner.grounded ? Math.abs(Math.sin(runPhase)) * 0.065 : 0;
          this.p1Rig.root.position.set(Runner.x, Runner.y + 0.12 + runBob, 3.2);
          this.p1Rig.root.rotation.x = Runner.slideTimer > 0 ? -0.12 : (Runner.y > 0 ? -0.04 : 0);
          for (let i = 0; i < this.runnerScenery.length; i++) {
            const gate = this.runnerScenery[i];
            const lantern = gate.children.find(function (child) { return child.geometry && child.geometry.type === 'SphereGeometry'; });
            if (lantern) lantern.scale.setScalar(0.88 + (Math.sin(nowSec * 4 + i * 0.6) + 1) * 0.12);
            gate.position.z = gate.userData.baseZ + ((Runner.trackOffset + 4) % 90);
            if (gate.position.z > 18) gate.position.z -= 90;
            gate.rotation.y = Math.sin(nowSec * 0.55 + gate.userData.phase) * 0.018;
          }
          this.p1Rig.root.rotation.y = 0;
          this.p1Rig.root.rotation.z = Runner.grounded ? Math.sin(runPhase) * 0.018 : 0;
          if (Runner.grounded && Runner.slideTimer <= 0) {
            const stride = Math.sin(runPhase) * 0.48;
            this.p1Rig.leftLegPivot.rotation.x = stride;
            this.p1Rig.rightLegPivot.rotation.x = -stride;
            this.p1Rig.leftLegPivot.rotation.z = 0.02;
            this.p1Rig.rightLegPivot.rotation.z = -0.02;
            this.p1Rig.leftArmPivot.rotation.x = -stride * 0.58 - 0.10;
            this.p1Rig.rightArmPivot.rotation.x = stride * 0.58 - 0.10;
            this.p1Rig.leftArmPivot.rotation.z = 0.08;
            this.p1Rig.rightArmPivot.rotation.z = -0.08;
          } else if (Runner.slideTimer > 0) {
            this.p1Rig.leftLegPivot.rotation.x = 0.92;
            this.p1Rig.rightLegPivot.rotation.x = -0.38;
            this.p1Rig.leftLegPivot.rotation.z = 0.18;
            this.p1Rig.rightLegPivot.rotation.z = -0.10;
            this.p1Rig.leftArmPivot.rotation.x = -0.75;
            this.p1Rig.rightArmPivot.rotation.x = -0.75;
            this.p1Rig.leftArmPivot.rotation.z = 0.08;
            this.p1Rig.rightArmPivot.rotation.z = -0.08;
          } else {
            this.p1Rig.leftLegPivot.rotation.x = -0.72;
            this.p1Rig.rightLegPivot.rotation.x = 0.48;
            this.p1Rig.leftLegPivot.rotation.z = -0.12;
            this.p1Rig.rightLegPivot.rotation.z = 0.12;
            this.p1Rig.leftArmPivot.rotation.x = -0.42;
            this.p1Rig.rightArmPivot.rotation.x = -0.18;
            this.p1Rig.leftArmPivot.rotation.z = -0.14;
            this.p1Rig.rightArmPivot.rotation.z = 0.14;
          }
          this.p1Rig.root.scale.setScalar(Runner.slideTimer > 0 ? 1.28 : 1.35);
          this.p1Rig.katana.rotation.x = Runner.slashTimer > 0
            ? -1.10 + Math.sin((0.25 - Runner.slashTimer) * 18) * 0.42
            : 0.38;
          this.p1Rig.katana.rotation.z = Runner.slashTimer > 0 ? -0.16 : Math.sin(runPhase) * 0.025;
          for (const gate of this.runnerScenery) {
            const zoneColors = [0x00e5ff, 0x60a5fa, 0xff6b81, 0xd946ef];
            gate.traverse(function (child) {
              if (child.material && child.material.isMeshBasicMaterial) child.material.color.setHex(zoneColors[Runner.zoneIdx % zoneColors.length]);
            });
          }
          this.p1Rig.auraMat.opacity = Runner.feverTimer > 0 ? 0.9 : 0.48;

          const live = new Set();
          for (const ent of Runner.entities) {
            if (!ent || ent.broken) continue;
            live.add(ent);
            let group = ent._mesh;
            if (!group) group = this.createRunnerObject(ent);
            group.visible = ent.z > -58 && ent.z < 13;
            const fixedVisualScale = ent.type === 'PILLAR' ? 1.08 : ent.type === 'HIGH' ? 1.12 : ent.type === 'LOW' ? 1.15 : ent.type === 'CRYSTAL' ? 1.05 : 1;
            group.scale.setScalar(fixedVisualScale);
            group.position.set(ent.lane * LANE_WIDTH, 0, ent.z);
            if (ent.type === 'ORB' || ent.type === 'SHIELD_ORB' || ent.type === 'THUNDER_ORB') {
              group.rotation.y = nowSec * 2.2;
              group.position.y = Math.sin(nowSec * 5 + ent.lane) * 0.08;
            } else {
              group.rotation.y = 0;
              group.scale.setScalar(1);
            }
          }
          for (const ent of Runner.entities) {
            if (ent && ent.broken && ent._mesh) {
              this.scene.remove(ent._mesh);
              ent._mesh = null;
            }
          }
          for (let i = this.runnerObjects.length - 1; i >= 0; i--) {
            const objEnt = this.runnerObjects[i];
            if (!live.has(objEnt)) {
              if (objEnt._mesh) this.scene.remove(objEnt._mesh);
              objEnt._mesh = null;
              this.runnerObjects.splice(i, 1);
            }
          }
          this.runnerObjects = Array.from(live);

          const cameraBob = Runner.grounded ? Math.sin(nowSec * 9) * 0.018 : 0;
          const cameraZoom = Runner.speed > 30 ? 12.2 : 12.8;
          this.camera.position.set(Runner.x * 0.12, Runner.slideTimer > 0 ? 4.75 + cameraBob : 5.15 + cameraBob, cameraZoom);
          this.camera.lookAt(Runner.x * 0.12, 1.25, -10);
          this.renderer.render(this.scene, this.camera);
        },
        render(nowSec) {
          if (!this.ready) { renderFallback2D(nowSec); return; }
          if (window.GameState.mode === 'runner') { this.renderRunner(nowSec); return; }
          try {
            const sync = (rig, f) => {
              rig.root.position.set(f.x, f.y, f.z); rig.root.rotation.y = f.yaw + f.spinAngle;
              rig.aMat.emissive.setHex(f.hitFlash > 0 ? 0xffffff : 0x000000);
              rig.shield.visible = Boolean(f.shield && f.shield.active);
              rig.katana.rotation.x = (f.state === 'ATTACK' && f.phase === 'ACTIVE') ? Math.PI * 0.72 : (f.state === 'ATTACK' ? Math.PI * 0.12 : Math.PI * 0.38);
            };
            sync(this.p1Rig, Match.p1); sync(this.p2Rig, Match.p2);
            this.camera.position.set(0, 4.1, 11.4); this.camera.lookAt(0, 1.55, 0);
            this.renderer.render(this.scene, this.camera);
          } catch (e) { setActiveCanvas('2d'); }
        }
      };

      function loadThreeAsync() {
        if (typeof window.THREE !== 'undefined') { Engine3D.init(); return; }
        const urls = [
          'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js',
          'https://cdn.jsdelivr.net/npm/three@0.128.0/three.min.js',
          'https://unpkg.com/three@0.128.0/three.min.js'
        ];
        let idx = 0;
        function next() {
          if (idx >= urls.length) { window.showToast('ออฟไลน์ — ใช้โหมด 2.5D HD'); return; }
          const s = document.createElement('script'); s.src = urls[idx++]; s.async = true;
          s.onload = () => Engine3D.init(); s.onerror = next; document.head.appendChild(s);
        }
        next();
      }

      /* Combat Actions & Controls */
      const keys = {}, btnInput = { left: false, right: false, guard: false };
      function getMove(isP2) {
        let mx = 0, mz = 0; const twoP = window.GameState.mode === 'versus2p';
        if (!isP2) {
          if (keys['KeyA'] || btnInput.left || (!twoP && keys['ArrowLeft'])) mx -= 1;
          if (keys['KeyD'] || btnInput.right || (!twoP && keys['ArrowRight'])) mx += 1;
          if (keys['KeyW'] || (!twoP && keys['ArrowUp'])) mz -= 1;
          if (keys['KeyS'] || (!twoP && keys['ArrowDown'])) mz += 1;
        } else {
          if (keys['ArrowLeft']) mx -= 1; if (keys['ArrowRight']) mx += 1;
          if (keys['ArrowUp']) mz -= 1; if (keys['ArrowDown']) mz += 1;
        }
        const len = Math.hypot(mx, mz); return len > 0 ? { x: mx / len, z: mz / len } : { x: 0, z: 0 };
      }

      function startAttack(f, atkKey) {
        const d = ATTACK_DATA[atkKey]; if (!f || !d) return false;
        const pre = window.ARMOR_PRESETS[f === Match.p1 ? window.GameState.p1Color : window.GameState.p2Color] || window.ARMOR_PRESETS.azure;
        if (atkKey === 'ULTIMATE') {
          if (f.spirit < 100) return false;
          f.spirit = 0; f.ults++;
          if (f === Match.p1) { window.GameState.career.ults = (window.GameState.career.ults || 0) + 1; window.saveCareer(); window.unlockAchievement('eclipse_fin'); }
          Match.ultCutIn = { active: true, timer: 0.55, owner: f, color: pre.energy };
          triggerFloorPulse(pre.energy); SoundFX.ultimate();
        } else SoundFX.swing({ SLASH_1:0, SLASH_2:1, SLASH_3:2, CLEAVE_1:3, CLEAVE_2:4, IAI_LUNGE:5 }[atkKey] || 0);
        f.state = 'ATTACK'; f.attackKey = atkKey; f.phase = 'STARTUP';
        f.phaseTimer = d.startup; f.phaseDuration = d.startup; f.hasHit = false; f.bufferAction = null; f.spinAngle = 0;
        if (f.glint) { f.glint.active = true; f.glint.color = d.glint || '#ffffff'; f.glint.timer = d.startup; }
        return true;
      }

      function executeDash(f, move) {
        if (!f || f.guard < 16) return false;
        f.guard = Math.max(0, f.guard - 16); f.state = 'DASH'; f.attackKey = null; f.stateTimer = 0.2; f.invuln = 0.24; f.dashAttackWindow = 0.34;
        const dx = (move.x !== 0 || move.z !== 0) ? move.x : f.facing, dz = (move.x !== 0 || move.z !== 0) ? move.z : 0;
        f.vx = dx * 16.5; f.vz = dz * 16.5; SoundFX.dash(); spawnDust(f.x, 0.05, f.z, 5);
        spawnAfterimage(f, window.ARMOR_PRESETS[f === Match.p1 ? window.GameState.p1Color : window.GameState.p2Color]);
        return true;
      }

      function triggerAction(f, kind) {
        if (!f || !window.GameState.active || window.GameState.paused || Match.roundOver || Match.introTimer > 0) return;
        if (f.state === 'KO' || f.state === 'HITSTUN') return;
        const move = getMove(f === Match.p2);
        if (kind === 'ULTIMATE') { if (f.spirit >= 100) startAttack(f, 'ULTIMATE'); return; }
        if (kind === 'DASH') {
          if (f.state !== 'ATTACK' || f.phase === 'RECOVERY') executeDash(f, move);
          else { f.bufferAction = 'DASH'; f.bufferTimer = 0.22; }
          return;
        }
        // Dash-Attack -> Blazing Iai Lunge Pierce!
        if ((f.state === 'DASH' || f.dashAttackWindow > 0) && (kind === 'LIGHT' || kind === 'HEAVY')) {
          f.dashAttackWindow = 0; startAttack(f, 'IAI_LUNGE'); return;
        }
        if (f.state === 'ATTACK') { f.bufferAction = kind; f.bufferTimer = 0.22; }
        else startAttack(f, kind === 'LIGHT' ? 'SLASH_1' : 'CLEAVE_1');
      }

      function resolveHit(atk, def, data) {
        const pre = window.ARMOR_PRESETS[atk === Match.p1 ? window.GameState.p1Color : window.GameState.p2Color] || window.ARMOR_PRESETS.azure;
        const px = Math.sin(atk.yaw), pz = Math.cos(atk.yaw);

        if (def.state === 'GUARD' && def.guardHeldTime <= 0.2) {
          def.guard = Math.min(100, def.guard + 24); def.spirit = Math.min(100, def.spirit + 24); def.parries++; def.stylePts += 28;
          if (def === Match.p1) {
            window.GameState.career.parries = (window.GameState.career.parries || 0) + 1; window.saveCareer();
            if (window.GameState.career.parries >= 5) window.unlockAchievement('parry_master');
          }
          atk.state = 'HITSTUN'; atk.attackKey = null; atk.stateTimer = 0.38; atk.vx = -px * 5.8; atk.vz = -pz * 5.8; atk.jitter = 0.09;
          Match.hitstop = { active: true, timer: 0.08 }; triggerFloorPulse('#fde047');
          SoundFX.parry(); spawnFlare((atk.x+def.x)*0.5, 1.35, def.z, '#fde047', 1.6);
          spawnSparks((atk.x+def.x)*0.5, 1.35, def.z, '#fde047', 20); spawnShockwave(def.x, 0.1, def.z, '#fde047');
          spawnDamageText(def.x, def.z, 'ปัดดาบสมบูรณ์!', '#fde047'); return;
        }
        if (def.state === 'GUARD') {
          const weaponStats = atk === Match.p1 ? getP1WeaponStats() : { damage:1 };
          const chip = Math.max(2, Math.round(data.dmg * 0.2 * weaponStats.damage));
          def.hp = Math.max(0, def.hp - chip); def.guard = Math.max(0, def.guard - data.guard);
          if (def.guard <= 0) {
            def.state = 'HITSTUN'; def.stateTimer = 0.7; SoundFX.guardBreak(); triggerFloorPulse('#ff453a');
            spawnDamageText(def.x, def.z, 'เกราะแตก!', '#ff453a'); spawnShockwave(def.x, 0.08, def.z, '#ff453a');
          } else { SoundFX.block(); spawnSparks((atk.x+def.x)*0.5, 1.25, def.z, '#fbbf24', 8); spawnDamageText(def.x, def.z, 'กันได้ -' + chip, '#fbbf24'); }
        } else {
          const weaponStats = atk === Match.p1 ? getP1WeaponStats() : { damage:1 };
          const initialDmg = Math.max(1, Math.round((data.isUlt ? 18 : data.dmg) * weaponStats.damage));
          def.hp = Math.max(0, def.hp - initialDmg); def.hitFlash = 0.14; def.jitter = 0.085;
          def.state = 'HITSTUN'; def.attackKey = null; def.stateTimer = data.stun;
          def.vx = px * data.knockback; def.vz = pz * data.knockback;
          if (data.lift) def.vy = data.lift;
          if (data.bounce && def.y > 0.35) { def.vy = -12.0; spawnDamageText(def.x, def.z, '💥 เด้งพื้น!', '#fbbf24'); }
          atk.dmgDealt += initialDmg; atk.hits++; atk.comboCount++; atk.comboDmg += initialDmg;
          atk.stylePts += data.heavy ? 20 : 12;
          atk.spirit = Math.min(100, atk.spirit + data.spirit); def.spirit = Math.min(100, def.spirit + data.spirit * 0.4);
          def.comboCount = 0; def.comboDmg = 0; def.stylePts = Math.max(0, def.stylePts - 18);

          // Delayed popping cuts for Ultimate finisher feel!
          if (data.isUlt) {
            for (let k = 1; k <= 3; k++) {
              Match.delayedCuts.push({ timer: k * 0.16, target: def, dmg: 4, color: pre.energy });
            }
          }

          if (atk === Match.p1) {
            if (atk.comboCount > Match.maxCombo) Match.maxCombo = atk.comboCount;
            if (getStyleRank(atk.stylePts).label === 'SSS') window.unlockAchievement('style_sss');
            updateComboUI(atk.comboCount, atk.comboDmg, atk.stylePts);
          } else {
            updateComboUI(0, 0, 0);
            const v = document.getElementById('damage-vignette');
            if (v) { v.style.opacity = '1'; clearTimeout(v._t); v._t = setTimeout(() => { v.style.opacity = '0'; }, 160); }
          }
          Match.hitstop = { active: true, timer: data.hitstop };
          if (data.fin) triggerFloorPulse(pre.energy);
          SoundFX.hit(data.heavy, data.fin);
          spawnSparks((atk.x+def.x)*0.5, 1.3+def.y, def.z, pre.energy, data.fin ? 20 : 10);
          if (data.fin) spawnShockwave(def.x, 0.05, def.z, pre.energy);
          spawnDamageText(def.x, def.z, (data.isUlt ? '🌙 -' : (data.fin ? '💥 -' : '-')) + initialDmg, pre.energy);
        }
        if (def.hp <= 0 && window.GameState.mode !== 'training') onKnockout(atk, def);
      }

      function updateFighter(f, opp, dt, nowSec, move, wantGuard) {
        if (!f || !opp) return;
        if (f.hitFlash > 0) f.hitFlash -= dt; if (f.jitter > 0) f.jitter -= dt;
        if (f.invuln > 0) f.invuln -= dt; if (f.dashAttackWindow > 0) f.dashAttackWindow -= dt;
        if (f.glint && f.glint.active) { f.glint.timer -= dt; if (f.glint.timer <= 0) f.glint.active = false; }
        if (f.bufferTimer > 0) { f.bufferTimer -= dt; if (f.bufferTimer <= 0) f.bufferAction = null; }
        if (f.state !== 'GUARD') f.guard = Math.min(100, f.guard + 22 * dt);
        if (window.GameState.mode === 'training') {
          if (f.hp < f.maxHp && f.state !== 'HITSTUN') f.hp = Math.min(f.maxHp, f.hp + 28 * dt);
          if (f === Match.p1 && f.spirit < 100) f.spirit = Math.min(100, f.spirit + 16 * dt);
        }

        if (f.state !== 'KO' && f.state !== 'DASH') {
          f.facing = (opp.x >= f.x) ? 1 : -1;
          f.yaw = damp(f.yaw, Math.atan2(opp.x - f.x, opp.z - f.z), 18, dt);
        }
        f.vx = damp(f.vx, 0, f.state === 'DASH' ? 4 : 13, dt);
        f.vz = damp(f.vz, 0, f.state === 'DASH' ? 4 : 13, dt);
        if (f.y > 0 || f.vy !== 0) {
          f.y += f.vy * dt; f.vy -= 19.5 * dt;
          if (f.y <= 0) {
            if (f.vy < -10.5 && f.state === 'HITSTUN') { f.vy = 5.4; spawnShockwave(f.x, 0.05, f.z, '#fbbf24'); }
            else { f.y = 0; f.vy = 0; }
          }
        }
        if (f.slash) f.slash.active = (f.state === 'ATTACK' && f.phase === 'ACTIVE');
        if (f.shield) f.shield.active = (f.state === 'GUARD');

        if (f.state === 'ATTACK' && f.attackKey) {
          const data = ATTACK_DATA[f.attackKey];
          const weaponStats = f === Match.p1 ? getP1WeaponStats() : { speed:1, range:1 };
          f.phaseTimer -= dt * weaponStats.speed;
          if (f.attackKey === 'CLEAVE_2') f.spinAngle += dt * 16;
          if (f.phase === 'STARTUP') {
            if (f.phaseTimer <= 0) {
              f.phase = 'ACTIVE'; f.phaseTimer = data.active; f.phaseDuration = data.active;
              if (f.glint) f.glint.active = false;
              f.vx = Math.sin(f.yaw) * data.lunge; f.vz = Math.cos(f.yaw) * data.lunge;
              spawnDust(f.x, 0.05, f.z, 4);
              if (f.attackKey === 'SLASH_3') f.vy = 4.6;
            }
          } else if (f.phase === 'ACTIVE') {
            if (!f.hasHit) {
              const dist = Math.hypot(opp.x - f.x, opp.z - f.z);
              if (dist <= data.reach * weaponStats.range && opp.invuln <= 0 && opp.state !== 'KO') {
                if (opp.state === 'ATTACK' && opp.phase === 'ACTIVE' && !opp.hasHit) {
                  f.hasHit = true; opp.hasHit = true; f.clashes++; opp.clashes++; f.stylePts += 24;
                  window.GameState.career.clashes = (window.GameState.career.clashes || 0) + 1; window.saveCareer();
                  if (window.GameState.career.clashes >= 3) window.unlockAchievement('clash_war');
                  const cx = (f.x + opp.x) * 0.5, cz = (f.z + opp.z) * 0.5;
                  f.jitter = 0.09; opp.jitter = 0.09; Match.hitstop = { active: true, timer: 0.085 };
                  SoundFX.clash(); triggerFloorPulse('#fef08a');
                  spawnFlare(cx, 1.35, cz, '#fef08a', 1.65); spawnSparks(cx, 1.35, cz, '#fef08a', 22);
                  spawnDamageText(cx, cz, '⚔️ ปะทะ!', '#fef08a');
                } else { f.hasHit = true; resolveHit(f, opp, data); }
              }
            }
            if (f.phaseTimer <= 0) { f.phase = 'RECOVERY'; f.phaseTimer = data.recovery; f.phaseDuration = data.recovery; }
          } else {
            if (f.bufferAction === 'DASH') executeDash(f, move);
            else if (f.bufferAction === 'LIGHT' && data.nextL) startAttack(f, data.nextL);
            else if (f.bufferAction === 'HEAVY' && data.nextH) startAttack(f, data.nextH);
            else if (f.phaseTimer <= 0) { f.state = 'IDLE'; f.attackKey = null; f.spinAngle = 0; }
          }
        } else if (f.state === 'DASH' || f.state === 'HITSTUN') {
          f.stateTimer -= dt; if (f.stateTimer <= 0) f.state = 'IDLE';
        } else if (f.state !== 'KO') {
          if (wantGuard && f.guard > 5) {
            if (f.state !== 'GUARD') f.guardHeldTime = 0;
            f.guardHeldTime += dt; f.state = 'GUARD';
          } else {
            f.guardHeldTime = 0;
            if (move.x !== 0 || move.z !== 0) { f.state = 'MOVE'; f.vx = damp(f.vx, move.x * 6.4, 16, dt); f.vz = damp(f.vz, move.z * 6.4, 16, dt); }
            else f.state = 'IDLE';
          }
        }
        f.x += f.vx * dt; f.z += f.vz * dt;
        const r = Math.hypot(f.x, f.z);
        if (r > 7.6) {
          f.x = (f.x / r) * 7.6; f.z = (f.z / r) * 7.6;
          // Wall Bounce!
          if (f.state === 'HITSTUN' && Math.hypot(f.vx, f.vz) > 4.2) {
            f.vx = -f.vx * 0.72; f.vz = -f.vz * 0.72; f.vy = 5.2;
            SoundFX.clash(); spawnShockwave(f.x, 1.0, f.z, '#fde047');
            spawnDamageText(f.x, f.z, '💥 เด้งกำแพง!', '#fde047');
          }
        }
        f.pose.hipY = damp(f.pose.hipY, 0.96 + Math.sin(nowSec * 5 + (f === Match.p2 ? 1.6 : 0)) * 0.035, 16, dt);
        f.pose.lHipX = damp(f.pose.lHipX, Math.hypot(f.vx, f.vz) > 0.35 ? Math.sin(nowSec * 14) * 0.65 : 0, 16, dt);
      }

      /* Personality-Driven Fair AI */
      function updateAI(dt, nowSec) {
        const ai = Match.p2, tg = Match.p1;
        if (ai.state === 'KO' || ai.state === 'HITSTUN' || Match.introTimer > 0) { updateFighter(ai, tg, dt, nowSec, { x:0, z:0 }, false); return; }
        if (window.GameState.mode === 'training') {
          if (window.GameState.dummyMode === 'stand') { updateFighter(ai, tg, dt, nowSec, { x:0, z:0 }, false); return; }
          if (window.GameState.dummyMode === 'guard') { updateFighter(ai, tg, dt, nowSec, { x:0, z:0 }, true); return; }
        }
        const diffCfg = {
          easy:      { r: 0.78, a: 0.28, g: 0.14 },
          medium:    { r: 0.48, a: 0.48, g: 0.28 },
          hard:      { r: 0.28, a: 0.72, g: 0.48 },
          nightmare: { r: 0.16, a: 0.88, g: 0.68 }
        }[window.GameState.difficulty] || { r: 0.48, a: 0.48, g: 0.28 };
        const gent = (window.GameState.mode === 'training' && window.GameState.dummyMode === 'gentle') ? 0.4 : 1.0;

        ai.aiTimer -= dt;
        const dx = tg.x - ai.x, dz = tg.z - ai.z, dist = Math.hypot(dx, dz);
        if (ai.aiTimer <= 0) {
          ai.aiTimer = diffCfg.r / gent;
          if (ai.spirit >= 100 && dist < 3.6 && Math.random() < 0.42 * gent) { triggerAction(ai, 'ULTIMATE'); return; }
          if (tg.state === 'ATTACK' && dist < 2.6 && Math.random() < diffCfg.g) ai.aiChoice = 'GUARD';
          else if (dist > 2.2) ai.aiChoice = 'APPROACH';
          else if (Math.random() < diffCfg.a * gent) ai.aiChoice = Math.random() < 0.35 ? 'HEAVY' : 'LIGHT';
          else ai.aiChoice = 'STRAFE';
        }
        let move = { x:0, z:0 }, guard = false;
        if (ai.aiChoice === 'APPROACH' && dist > 1.8) { move.x = dx / dist; move.z = dz / dist; }
        else if (ai.aiChoice === 'STRAFE') { move.x = -dz / Math.max(0.1, dist); move.z = dx / Math.max(0.1, dist); }
        else if (ai.aiChoice === 'GUARD') guard = true;
        else if (ai.aiChoice === 'LIGHT') { triggerAction(ai, 'LIGHT'); ai.aiChoice = 'STRAFE'; }
        else if (ai.aiChoice === 'HEAVY') { triggerAction(ai, 'HEAVY'); ai.aiChoice = 'STRAFE'; }
        updateFighter(ai, tg, dt, nowSec, move, guard);
      }

      /* ===== Subway Surfers-Style Runner Mode ONLY (Isolated) ===== */
      const RUNNER_CFG = {
        Z_CAM:16, Z_FAR:-96, Z_CULL:22, LANE_HALF_RATIO:1.5,
        GRAVITY:46, JUMP_VY:15.5, FAST_FALL_VY:-32, SLIDE_DUR:0.54, LANE_SWITCH_SPEED:16,
        PLAYER_STAND_H:1.45, PLAYER_SLIDE_H:0.62,
        OBS:{
          TRAIN:{w:0.82,h:1.95,len:16.0,hitZ:0.58}, LOW:{w:0.84,h:1.15,len:1.1,hitZ:0.95,clearY:0.9},
          HIGH:{w:0.88,h:1.05,bottomY:0.90,len:1.0,hitZ:0.95}, AXE:{w:0.82,h:0.74,len:0.9,hitZ:0.95,clearY:0.66},
          RIFT:{w:0.86,h:0.16,len:2.2,hitZ:1.15,clearY:0.35}, FIRE:{w:0.66,h:1.55,len:1.1,hitZ:0.95},
          CRYSTAL:{w:0.64,h:1.38,len:1.2,hitZ:1.05}, KNIGHT:{w:0.66,h:1.55,len:1.4,hitZ:1.05},
          ORB:{r:0.25,y:0.52,hitZ:1.35}, SHIELD_ORB:{r:0.34,y:0.66,hitZ:1.45}, THUNDER_ORB:{r:0.34,y:0.66,hitZ:1.45}
        },
        ZONES:[
          {name:'ด่าน 1 • มหานครแสงตะวัน',skyTop:'#0ea5e9',skyMid:'#7dd3fc',skyBot:'#fef9c3',city:'#64748b',cityFar:'#94a3b8',grass:'#22c55e',grassEdge:'#16a34a',bed:'#cbd5e1',bedEdge:'#f8fafc',sleeper:'#64748b'},
          {name:'ด่าน 2 • สะพานอ่าวฟ้าใส',skyTop:'#0284c7',skyMid:'#67e8f9',skyBot:'#e0f2fe',city:'#475569',cityFar:'#7dd3fc',grass:'#0ea5e9',grassEdge:'#38bdf8',bed:'#e2e8f0',bedEdge:'#ffffff',sleeper:'#475569'},
          {name:'ด่าน 3 • ถนนสีทองยามเย็น',skyTop:'#2563eb',skyMid:'#fb923c',skyBot:'#fef08a',city:'#57534e',cityFar:'#9ca3af',grass:'#65a30d',grassEdge:'#4d7c0f',bed:'#d6d3d1',bedEdge:'#fef3c7',sleeper:'#57534e'},
          {name:'ด่าน 4 • เมืองชายทะเล',skyTop:'#06b6d4',skyMid:'#a5f3fc',skyBot:'#fffbeb',city:'#475569',cityFar:'#67e8f9',grass:'#10b981',grassEdge:'#059669',bed:'#e5e7eb',bedEdge:'#fef9c3',sleeper:'#64748b'}
        ],
        TRAIN_COLORS:[
          {body:'#7f1d1d',side:'#450a0a',roof:'#991b1b',stripe:'#fef08a'},
          {body:'#991b1b',side:'#450a0a',roof:'#7f1d1d',stripe:'#fde047'},
          {body:'#6b1111',side:'#450a0a',roof:'#7f1d1d',stripe:'#f8fafc'},
          {body:'#7f1d1d',side:'#450a0a',roof:'#991b1b',stripe:'#fde047'}
        ]
      };

      const runnerPosMod=(n,m)=>((n%m)+m)%m;
      const isRunnerActive=()=>window.GameState.mode==='runner'&&window.GameState.active&&!window.GameState.paused&&Runner.shields>0;

      function runnerLane(d){
        if(!isRunnerActive())return;
        const next=Math.max(-1,Math.min(1,Runner.lane+(d<0?-1:1)));
        if(next!==Runner.lane){Runner.prevLane=Runner.lane;Runner.lane=next;if(typeof SoundFX!=="undefined"&&SoundFX.slide)SoundFX.slide();}
      }
      function runnerJump(){
        if(!isRunnerActive())return;
        if(Runner.grounded){Runner.vy=RUNNER_CFG.JUMP_VY;Runner.grounded=false;Runner.slideTimer=0;if(typeof SoundFX!=="undefined"&&SoundFX.jump)SoundFX.jump();}
      }
      function runnerSlide(){
        if(!isRunnerActive())return;
        Runner.slideTimer=RUNNER_CFG.SLIDE_DUR;if(!Runner.grounded)Runner.vy=RUNNER_CFG.FAST_FALL_VY;if(typeof SoundFX!=="undefined"&&SoundFX.slide)SoundFX.slide();
      }
      function runnerSlash(){
        if(!isRunnerActive())return;
        if(Runner.slashCooldown<=0){Runner.slashTimer=0.25;Runner.slashCooldown=0.22;if(typeof SoundFX!=="undefined"&&SoundFX.swing)SoundFX.swing(2);}
      }

      function initRunnerTouchControls(targetCanvas){
        if(!targetCanvas||targetCanvas._runnerSwipeBound)return;
        targetCanvas._runnerSwipeBound=true;let sx=0,sy=0,tracking=false;
        targetCanvas.addEventListener('touchstart',(e)=>{if(!isRunnerActive()||!e.touches.length)return;tracking=true;sx=e.touches[0].clientX;sy=e.touches[0].clientY;},{passive:true});
        targetCanvas.addEventListener('touchmove',(e)=>{if(tracking&&isRunnerActive())e.preventDefault();},{passive:false});
        targetCanvas.addEventListener('touchend',(e)=>{if(!tracking||!isRunnerActive()||!e.changedTouches.length){tracking=false;return;}tracking=false;const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy,adx=Math.abs(dx),ady=Math.abs(dy);if(adx<24&&ady<24)return;if(adx>ady)runnerLane(dx<0?-1:1);else if(dy<0)runnerJump();else runnerSlide();},{passive:true});
      }
      initRunnerTouchControls(document);

      function spawnCoinLine(lane,startZ,count,spacing=3.2,y=RUNNER_CFG.OBS.ORB.y){for(let i=0;i<count;i++)Runner.entities.push({type:'ORB',lane,z:startZ-i*spacing,y,broken:false,isSet:true});}
      function spawnCoinArc(lane,centerZ,count=5,spacing=2.5,peakY=1.88){const half=(count-1)*0.5;for(let i=0;i<count;i++){const t=i/Math.max(1,count-1);const y=RUNNER_CFG.OBS.ORB.y+Math.sin(t*Math.PI)*(peakY-RUNNER_CFG.OBS.ORB.y);Runner.entities.push({type:'ORB',lane,z:centerZ+(i-half)*spacing,y,broken:false,isSet:true});}}
      function spawnTrain(lane,z,moving=false){const spec=RUNNER_CFG.OBS.TRAIN;Runner.entities.push({type:'PILLAR',lane,z,len:spec.len,colorIdx:Math.floor(Math.random()*RUNNER_CFG.TRAIN_COLORS.length),extraSpeed:moving?10:0,broken:false,hit:false,grazed:false});}

      function spawnRunnerWave() {
        const allLanes=[-1,0,1]; const wi=Runner.waveIndex++; const zStart=RUNNER_CFG.Z_FAR; const safeLane=allLanes[Math.floor(Math.random()*allLanes.length)];
        if(Runner.distance<120){spawnCoinLine(safeLane,zStart,5,3.2);if(wi%2===1)Runner.entities.push({type:'LOW',lane:safeLane,z:zStart-6,len:RUNNER_CFG.OBS.LOW.len,broken:false,hit:false,grazed:false});Runner.nextWaveGap=24;return;}
        const pat=wi%5;
        if(pat===0){for(const ln of allLanes){if(ln===safeLane)spawnCoinLine(ln,zStart+2,6,3.0);else spawnTrain(ln,zStart,false);}Runner.nextWaveGap=31;}
        else if(pat===1){const other=allLanes.filter(l=>l!==safeLane);Runner.entities.push({type:'LOW',lane:safeLane,z:zStart,len:RUNNER_CFG.OBS.LOW.len,broken:false,hit:false,grazed:false});spawnCoinArc(safeLane,zStart,5,2.4,1.9);Runner.entities.push({type:'HIGH',lane:other[0],z:zStart,len:RUNNER_CFG.OBS.HIGH.len,broken:false,hit:false,grazed:false});spawnCoinLine(other[0],zStart+3,4,2.8,0.42);if(Math.random()<0.7)spawnTrain(other[1],zStart,false);Runner.nextWaveGap=28;}
        else if(pat===2){const other=allLanes.filter(l=>l!==safeLane);spawnTrain(other[0],zStart,Runner.distance>=220);if(Math.random()<0.55)Runner.entities.push({type:'LOW',lane:other[1],z:zStart,len:RUNNER_CFG.OBS.LOW.len,broken:false,hit:false,grazed:false});else spawnTrain(other[1],zStart,false);const r=Math.random();if(r<0.16&&Runner.shields<Runner.maxShields)Runner.entities.push({type:'SHIELD_ORB',lane:safeLane,z:zStart-3,y:RUNNER_CFG.OBS.SHIELD_ORB.y,broken:false});else if(r<0.28)Runner.entities.push({type:'THUNDER_ORB',lane:safeLane,z:zStart-3,y:RUNNER_CFG.OBS.THUNDER_ORB.y,broken:false});spawnCoinLine(safeLane,zStart+4,5,3.1);Runner.nextWaveGap=32;}
        else if(pat===3){const other=allLanes.filter(l=>l!==safeLane);Runner.entities.push({type:'HIGH',lane:safeLane,z:zStart,len:RUNNER_CFG.OBS.HIGH.len,broken:false,hit:false,grazed:false});spawnCoinLine(safeLane,zStart+2,5,2.8,0.42);Runner.entities.push({type:'CRYSTAL',lane:other[0],z:zStart,len:RUNNER_CFG.OBS.CRYSTAL.len,broken:false,hit:false,grazed:false});spawnTrain(other[1],zStart,false);Runner.nextWaveGap=29;}
        else{const shuffled=allLanes.slice().sort(()=>Math.random()-0.5);Runner.entities.push({type:'LOW',lane:shuffled[0],z:zStart,len:RUNNER_CFG.OBS.LOW.len,broken:false,hit:false,grazed:false});Runner.entities.push({type:'HIGH',lane:shuffled[1],z:zStart,len:RUNNER_CFG.OBS.HIGH.len,broken:false,hit:false,grazed:false});spawnCoinLine(shuffled[2],zStart+2,6,3.0);Runner.nextWaveGap=25;}
      }

      function applyRunnerDamage(ent){
        if(Runner.invuln>0||Runner.graceTimer>0)return;
        ent.hit=true;Runner.shields=Math.max(0,Runner.shields-1);Runner.orbStreak=0;Runner.mult=1;Runner.invuln=1.45;Runner.hitFlash=0.28;
        if(typeof SoundFX!=="undefined"&&SoundFX.hit)SoundFX.hit(1);
        if(typeof spawnDamageText==='function')spawnDamageText(Runner.lanePos*0.6,0.8,'💥 ชน! -1 เกราะ','#ef4444');
        if(ent.type==='PILLAR'&&ent.z>0.6&&Runner.prevLane!==ent.lane)Runner.lane=Runner.prevLane;
        if(Runner.shields<=0){
          const fs=Math.floor(Runner.score),fd=Math.floor(Runner.distance);
          if(fs>window.GameState.career.bestRunnerScore)window.GameState.career.bestRunnerScore=fs;
          if(fd>window.GameState.career.bestRunnerDist)window.GameState.career.bestRunnerDist=fd;
          if(fd>=1000)window.unlockAchievement('runner_1000');
          window.saveCareer();if(typeof SoundFX!=="undefined"&&SoundFX.gong)SoundFX.gong();if(typeof showBanner==='function')showBanner('สิ้นสุดการวิ่ง!');
          setTimeout(()=>{if(window.GameState.active&&window.GameState.mode==='runner')openEndModal(true,fs>=window.GameState.career.bestRunnerScore);},1050);
        }
      }

      function updateRunnerHUD(){
        const sh=document.getElementById('runner-shields');if(sh)sh.textContent=Array.from({length:Runner.maxShields},(_,i)=>(i<Runner.shields?'♦':'◇')).join(' ');
        const dt=document.getElementById('runner-dist-text');if(dt)dt.textContent=Math.floor(Runner.distance)+' m';
        const mt=document.getElementById('runner-mult-text');if(mt)mt.textContent='x'+Runner.mult;
        const st=document.getElementById('runner-speed-text');if(st)st.textContent=(Runner.speed/Runner.baseSpeed).toFixed(1)+'x';
        const zt=document.getElementById('runner-zone-text');if(zt)zt.textContent=Runner.stageText;
        const sc=document.getElementById('runner-score-text');if(sc)sc.textContent=Math.floor(Runner.score).toLocaleString('en-US');
        const cn=document.getElementById('runner-coin-text');if(cn)cn.textContent='🪙 '+Runner.coins;
        const mCard=document.getElementById('runner-mission-card');
        if(mCard&&window.GameState.mode==='runner'){mCard.classList.remove('hidden');const goal=Math.max(500,Math.ceil((Runner.distance+1)/500)*500),pct=Math.min(100,Runner.distance/goal*100);const mName=document.getElementById('runner-mission-name'),mFill=document.getElementById('runner-mission-fill'),mCount=document.getElementById('runner-mission-count');if(mName)mName.textContent='ภารกิจวิ่ง '+goal+' ม.';if(mFill)mFill.style.width=pct.toFixed(1)+'%';if(mCount)mCount.textContent=Math.floor(Runner.distance)+' / '+goal;}
      }

      function updateRunner(dt){
        if(Runner.shields<=0)return;
        const safeDt=Math.min(0.05,Math.max(0.001,dt));
        if(Runner.graceTimer>0)Runner.graceTimer-=safeDt;if(Runner.hitFlash>0)Runner.hitFlash-=safeDt;
        Runner.speed=Math.min(40.0,Runner.baseSpeed+Runner.distance*0.009);const stepZ=Runner.speed*safeDt;
        Runner.distance+=stepZ*0.55;Runner.score+=stepZ*2.0*Runner.mult*(Runner.feverTimer>0?1.5:1);Runner.trackOffset+=stepZ;
        const nextZone=Math.floor(Runner.distance/600)%RUNNER_CFG.ZONES.length;if(nextZone!==Runner.zoneIdx){Runner.zoneIdx=nextZone;if(typeof showBanner==='function')showBanner(RUNNER_CFG.ZONES[nextZone].name);}Runner.stageText=RUNNER_CFG.ZONES[Runner.zoneIdx].name;
        if(Runner.invuln>0)Runner.invuln-=safeDt;if(Runner.thunderTimer>0)Runner.thunderTimer-=safeDt;if(Runner.feverTimer>0)Runner.feverTimer-=safeDt;if(Runner.slideTimer>0)Runner.slideTimer-=safeDt;if(Runner.slashTimer>0)Runner.slashTimer-=safeDt;if(Runner.slashCooldown>0)Runner.slashCooldown-=safeDt;
        const fv=document.getElementById('fever-vignette');if(fv)fv.style.opacity=Runner.feverTimer>0?'0.4':'0';const fb=document.getElementById('runner-fever-badge');if(fb)fb.classList.toggle('hidden',Runner.feverTimer<=0);
        Runner.lanePos=typeof damp==='function'?damp(Runner.lanePos,Runner.lane,RUNNER_CFG.LANE_SWITCH_SPEED,safeDt):Runner.lanePos+(Runner.lane-Runner.lanePos)*Math.min(1,safeDt*RUNNER_CFG.LANE_SWITCH_SPEED);const lw=(typeof LANE_WIDTH==='number'&&LANE_WIDTH>0)?LANE_WIDTH:2.6;Runner.x=Runner.lanePos*lw;
        if(!Runner.grounded||Runner.y>0){Runner.y+=Runner.vy*safeDt;Runner.vy-=RUNNER_CFG.GRAVITY*safeDt;if(Runner.y<=0){Runner.y=0;Runner.vy=0;Runner.grounded=true;}}
        Runner.spawnDistAccum+=stepZ;if(Runner.spawnDistAccum>=Runner.nextWaveGap){Runner.spawnDistAccum=0;spawnRunnerWave();}
        const isSliding=Runner.slideTimer>0;const playerTopY=Runner.y+(isSliding?RUNNER_CFG.PLAYER_SLIDE_H:RUNNER_CFG.PLAYER_STAND_H);
        for(let i=Runner.entities.length-1;i>=0;i--){const ent=Runner.entities[i];if(!ent)continue;ent.z+=stepZ+(ent.extraSpeed||0)*safeDt;if(ent.z-(ent.len||0)>RUNNER_CFG.Z_CULL){Runner.entities.splice(i,1);continue;}if(ent.broken)continue;
          const isPickup=ent.type==='ORB'||ent.type==='SHIELD_ORB'||ent.type==='THUNDER_ORB';
          if(Runner.feverTimer>0&&ent.type==='ORB'&&ent.z>-20&&ent.z<2.2)ent.lane+=(Runner.lanePos-ent.lane)*Math.min(1,safeDt*12);
          const laneDiff=Math.abs(Runner.lanePos-ent.lane);
          if(isPickup){const spec=RUNNER_CFG.OBS[ent.type];const ey=typeof ent.y==='number'?ent.y:spec.y;const yHit=ey>=Runner.y-0.55&&ey<=playerTopY+0.55;if(Math.abs(ent.z)<spec.hitZ&&laneDiff<0.58&&yHit){ent.broken=true;if(ent.type==='ORB'){Runner.coins+=1;Runner.orbStreak+=1;Runner.mult=Math.min(5,1+Math.floor(Runner.orbStreak/10));Runner.score+=15*Runner.mult;if(Runner.orbStreak>0&&Runner.orbStreak%25===0)Runner.feverTimer=6.0;if(typeof SoundFX!=="undefined"&&SoundFX.coin)SoundFX.coin();}else if(ent.type==='SHIELD_ORB'){Runner.shields=Math.min(Runner.maxShields,Runner.shields+1);Runner.score+=120;if(typeof spawnDamageText==='function')spawnDamageText(Runner.lanePos*0.6,0.9,'🛡 +1 เกราะ','#10b981');}else if(ent.type==='THUNDER_ORB'){Runner.thunderTimer=5.0;Runner.feverTimer=Math.max(Runner.feverTimer,4.0);Runner.score+=150;if(typeof spawnDamageText==='function')spawnDamageText(Runner.lanePos*0.6,0.9,'⚡ พลังดูดเหรียญ!','#f59e0b');}}continue;}
          const spec=RUNNER_CFG.OBS[ent.type]||RUNNER_CFG.OBS.LOW;const zBack=ent.z-(ent.len||spec.len||1);const zOverlap=ent.z>=-spec.hitZ&&zBack<=spec.hitZ;
          if(!ent.hit&&zOverlap&&laneDiff<0.48){if((ent.type==='CRYSTAL'||ent.type==='KNIGHT')&&(Runner.slashTimer>0||Runner.thunderTimer>0)){ent.broken=true;Runner.crystalsBroken+=1;Runner.score+=100*Runner.mult;if(typeof spawnDamageText==='function')spawnDamageText(Runner.lanePos*0.6,0.8,'⚔ ทำลาย +100','#0284c7');continue;}if(Runner.thunderTimer>0&&ent.type!=="PILLAR"){ent.broken=true;Runner.score+=60;continue;}const clearedLow=(ent.type==='LOW'||ent.type==='AXE'||ent.type==='RIFT')&&Runner.y>= (spec.clearY||0.72);const clearedHigh=ent.type==='HIGH'&&playerTopY<=spec.bottomY+0.06;if(!clearedLow&&!clearedHigh){applyRunnerDamage(ent);continue;}}
          if(!ent.grazed&&!ent.hit&&!ent.broken&&zBack>0.6&&zBack<4.0){const nearSide=laneDiff>=0.48&&laneDiff<1.25;if(nearSide||laneDiff<0.48){ent.grazed=true;Runner.score+=50;if(typeof SoundFX!=="undefined"&&SoundFX.graze)SoundFX.graze();}}
        }
        updateRunnerHUD();
      }

      function updateComboUI(cnt, dmg, stylePts) {
        const box = document.getElementById('combo-box'); if (!box) return;
        if (cnt >= 2) {
          box.style.opacity = '1';
          document.getElementById('combo-num').textContent = cnt;
          document.getElementById('combo-dmg-label').textContent = '• ' + dmg + ' DMG';
          const r = getStyleRank(stylePts || 0), badge = document.getElementById('style-rank-badge');
          if (badge) { badge.textContent = r.label; badge.style.background = r.bg; badge.style.color = r.fg; }
          const ml = document.getElementById('max-combo-label');
          if (ml) { ml.classList.toggle('hidden', window.GameState.mode !== 'training'); ml.textContent = '(สูงสุด: ' + Match.maxCombo + ')'; }
        } else box.style.opacity = '0';
      }

      function updateHudUI() {
        const p1P = Math.max(0, (Match.p1.hp / Match.p1.maxHp) * 100);
        const p2P = Math.max(0, (Match.p2.hp / Match.p2.maxHp) * 100);
        document.getElementById('p1-hp-bar').style.width = p1P + '%';
        document.getElementById('p1-hp-trail').style.width = 'calc(' + p1P + '% - 4px)';
        document.getElementById('p1-hp-text').textContent = Math.ceil(Match.p1.hp) + ' / ' + Match.p1.maxHp;
        document.getElementById('p1-guard-bar').style.width = Match.p1.guard + '%';
        document.getElementById('p1-spirit-bar').style.width = Match.p1.spirit + '%';
        document.getElementById('p1-spirit-label').textContent = Math.floor(Match.p1.spirit) + '%';
        document.getElementById('p1-spirit-wrap').classList.toggle('spirit-ready', Match.p1.spirit >= 100);

        document.getElementById('p2-hp-bar').style.width = p2P + '%';
        document.getElementById('p2-hp-trail').style.width = 'calc(' + p2P + '% - 4px)';
        document.getElementById('p2-hp-text').textContent = Math.ceil(Match.p2.hp) + ' / ' + Match.p2.maxHp;
        document.getElementById('p2-guard-bar').style.width = Match.p2.guard + '%';
        document.getElementById('p2-spirit-bar').style.width = Match.p2.spirit + '%';
        document.getElementById('p2-spirit-label').textContent = Math.floor(Match.p2.spirit) + '%';
        document.getElementById('p2-spirit-wrap').classList.toggle('spirit-ready', Match.p2.spirit >= 100);

        document.getElementById('hud-timer-text').textContent = Math.max(0, Math.ceil(Match.timer));
        const m = window.GameState.mode;
        document.getElementById('hud-round-label').textContent = m === 'timeattack' ? 'เวลาที่เหลือ' : m === 'survival' ? 'เวฟ ' + Match.wave : m === 'training' ? 'ฝึกซ้อม' : 'ยกที่ ' + Match.round;
        const d1 = document.getElementById('p1-round-dots').children, d2 = document.getElementById('p2-round-dots').children;
        for (let i = 0; i < 2; i++) {
          d1[i].style.backgroundColor = i < Match.p1Wins ? '#00e5ff' : '#1e293b';
          d2[i].style.backgroundColor = i < Match.p2Wins ? '#ff453a' : '#1e293b';
        }
      }

      function onKnockout(winner, loser) {
        loser.state = 'KO'; SoundFX.gong();
        const mode = window.GameState.mode;
        if (winner === Match.p1) { window.GameState.career.kos = (window.GameState.career.kos || 0) + 1; window.saveCareer(); }

        if (mode === 'survival' && loser === Match.p2) {
          Match.wave++;
          if (Match.wave - 1 > window.GameState.career.bestWave) { window.GameState.career.bestWave = Match.wave - 1; window.saveCareer(); }
          if (Match.wave - 1 >= 5) window.unlockAchievement('boss_slayer');
          document.getElementById('hud-extra-badge').textContent = 'เวฟที่ ' + Match.wave;
          Match.p1.hp = Math.min(Match.p1.maxHp, Match.p1.hp + 25);
          window.selectArmor('p2', COLOR_CYCLE[(Match.wave - 1) % COLOR_CYCLE.length]);
          Match.p2.maxHp = 100 + (Match.wave - 1) * 14; Match.p2.hp = Match.p2.maxHp; Match.p2.state = 'IDLE'; Match.p2.x = 4.4;
          showBanner('เวฟที่ ' + Match.wave + '! (+HP 25)'); return;
        }
        if (mode === 'timeattack' && loser === Match.p2) {
          Match.kills++;
          if (Match.kills > window.GameState.career.bestKills) { window.GameState.career.bestKills = Match.kills; window.saveCareer(); }
          if (Match.kills >= 5) window.unlockAchievement('time_hunter');
          Match.p1.spirit = Math.min(100, Match.p1.spirit + 25);
          document.getElementById('hud-extra-badge').textContent = 'กำจัดแล้ว: ' + Match.kills + ' ตัว';
          window.selectArmor('p2', COLOR_CYCLE[Match.kills % COLOR_CYCLE.length]);
          Match.p2.hp = 100; Match.p2.state = 'IDLE'; Match.p2.x = 4.6;
          showBanner('กำจัด ' + Match.kills + ' ตัว!'); return;
        }

        Match.roundOver = true; Match.slowmo = { active: true, timer: 1.0, scale: 0.35 };
        if (winner === Match.p1) Match.p1Wins++; else Match.p2Wins++;
        updateHudUI();
        const done = (mode === 'survival' && loser === Match.p1) || Match.p1Wins >= 2 || Match.p2Wins >= 2;
        showBanner('K.O.!');
        setTimeout(() => {
          if (!window.GameState.active) return;
          if (done) openEndModal(winner === Match.p1, false);
          else { Match.round++; resetFighters(); Match.roundOver = false; Match.introTimer = 1.4; SoundFX.shing(); showBanner('ยกที่ ' + Match.round + '... ชักดาบ!'); }
        }, 1400);
      }

      function computeGrade(p1Won, mode) {
        if (mode === 'runner') {
          if (Runner.score >= 8000) return 'S+'; if (Runner.score >= 4500) return 'S';
          if (Runner.score >= 2200) return 'A'; if (Runner.score >= 900) return 'B'; return 'C';
        }
        if (!p1Won && mode === 'duel') return 'C';
        const pts = Match.maxCombo * 8 + Match.p1.parries * 15 + (p1Won ? 45 : 0);
        if (pts >= 120) return 'S+'; if (pts >= 90) return 'S'; if (pts >= 65) return 'A'; if (pts >= 40) return 'B'; return 'C';
      }

      function openEndModal(p1Won, isNewBest) {
        window.GameState.active = false;
        const mode = window.GameState.mode, c = window.GameState.career, newly = [];
        let expResult = null;
        if (mode === 'runner') expResult = window.awardMatchExp({ won:p1Won, mode:'runner', score:Runner.score });
        else if (mode === 'duel') expResult = window.awardMatchExp({ won:p1Won, mode:'duel', score:0 });
        else if (mode === 'survival') expResult = window.awardMatchExp({ won:p1Won, mode:'survival', score:c.bestWave || 0 });
        else if (mode === 'timeattack') expResult = window.awardMatchExp({ won:p1Won, mode:'timeattack', score:Match.kills || 0 });
        if (p1Won && (mode === 'duel' || mode === 'survival')) {
          c.wins = (c.wins || 0) + 1; window.saveCareer();
          window.unlockAchievement('first_win', newly);
        }
        const setT = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        setT('end-grade', computeGrade(p1Won, mode));
        if (mode === 'runner') {
          setT('end-icon', '🏃'); setT('end-title', 'สรุปผลการวิ่งฝ่าดงอาถรรพ์'); setT('end-subtitle', 'ระยะทาง: ' + Math.floor(Runner.distance) + ' เมตร');
          setT('end-s1-lbl', 'คะแนนรวม'); setT('end-s1-val', Math.floor(Runner.score).toLocaleString());
          setT('end-s2-lbl', 'ผลึกที่ทำลาย'); setT('end-s2-val', Runner.crystalsBroken);
          setT('end-s3-lbl', 'ความเร็วสูงสุด'); setT('end-s3-val', (Runner.speed / Runner.baseSpeed).toFixed(1) + 'x');
          setT('end-s4-lbl', 'สถิติสูงสุด'); setT('end-s4-val', (c.bestRunnerScore || 0).toLocaleString());
        } else {
          setT('end-icon', p1Won ? '🏆' : '💀');
          setT('end-title', mode === 'versus2p' ? (p1Won ? 'ผู้เล่น 1 (P1) ชนะ!' : 'ผู้เล่น 2 (P2) ชนะ!') : (p1Won ? 'คุณชนะการประลอง!' : 'คุณพ่ายแพ้!'));
          setT('end-subtitle', p1Won ? 'เพลงดาบอันยอดเยี่ยม!' : 'ฝึกฝนและกลับมาแก้มืออีกครั้ง');
          setT('end-s1-lbl', 'ความเสียหายรวม'); setT('end-s1-val', Match.p1.dmgDealt);
          setT('end-s2-lbl', 'คอมโบสูงสุด'); setT('end-s2-val', Match.maxCombo + ' ฮิต');
          setT('end-s3-lbl', 'ปัดดาบสำเร็จ'); setT('end-s3-val', Match.p1.parries);
          setT('end-s4-lbl', 'ปะทะ / ไม้ตาย'); setT('end-s4-val', Match.p1.clashes + ' / ' + Match.p1.ults);
        }
        const rb = document.getElementById('end-record-badge'); if (rb) rb.classList.toggle('hidden', !isNewBest);
        const ae = document.getElementById('end-new-ach');
        if (ae) {
          const resultMessages = [];
          if (expResult) {
            resultMessages.push(expResult.levelsGained > 0
              ? '⬆️ Level Up! LV. ' + expResult.level + ' • ' + expResult.gained + ' EXP'
              : '✨ ได้รับ ' + expResult.gained + ' EXP');
          }
          if (newly.length > 0) resultMessages.push('🎉 ปลดล็อก: ' + newly.join(' • '));
          if (resultMessages.length > 0) { ae.classList.remove('hidden'); ae.textContent = resultMessages.join(' • '); }
          else ae.classList.add('hidden');
        }
        document.getElementById('end-modal').classList.remove('modal-hidden');
      }

      function resetFighters() {
        const d1 = Match.p1.dmgDealt, h1 = Match.p1.hits, p1 = Match.p1.parries, c1 = Match.p1.clashes, u1 = Match.p1.ults;
        Match.p1 = createFighter(-2.9, 1); Match.p2 = createFighter(2.9, -1);
        Match.p1.dmgDealt = d1; Match.p1.hits = h1; Match.p1.parries = p1; Match.p1.clashes = c1; Match.p1.ults = u1;
        Match.delayedCuts = [];
        if (window.GameState.mode === 'duel' || window.GameState.mode === 'versus2p') Match.timer = 99;
      }

      window.GameEngine = {
        updateColors() {
          if (Engine3D.ready) {
            Engine3D.applyPreset(Engine3D.p1Rig, window.ARMOR_PRESETS[window.GameState.p1Color]);
            Engine3D.applyPreset(Engine3D.p2Rig, window.ARMOR_PRESETS[window.GameState.p2Color]);
            const weapon = window.WEAPON_PRESETS ? window.WEAPON_PRESETS[window.GameState.p1Weapon] : null;
            if (weapon) {
              const color = hexToInt(weapon.color);
              Engine3D.p1Rig.gMat.color.setHex(color);
              Engine3D.p1Rig.gMat.emissive.setHex(color);
              Engine3D.applyWeaponVisual(Engine3D.p1Rig, weapon);
            }
          }
        },
        applyArena(key) { if (Engine3D.ready) Engine3D.applyArena(key); },
        applyQuality() { ensureCanvasSize(); },
        syncBgm() { SoundFX.syncBgm(); },
        toggleRenderer() {
          if (window.GameState.activeEngine === '3d') setActiveCanvas('2d');
          else if (Engine3D.ready) setActiveCanvas('3d');
          else loadThreeAsync();
        },
        resetTraining() {
          Match.p1.hp = 100; Match.p1.spirit = 100; Match.p1.guard = 100;
          Match.p2.hp = 100; Match.p2.spirit = 0; Match.p2.guard = 100; Match.maxCombo = 0;
          updateComboUI(0, 0, 0); updateHudUI();
        },
        startMatch(mode) {
          SoundFX.init(); SoundFX.syncBgm();
          Match.round = 1; Match.p1Wins = 0; Match.p2Wins = 0; Match.wave = 1; Match.kills = 0; Match.maxCombo = 0;
          Match.roundOver = false; Match.hitstop = { active: false, timer: 0 }; Match.slowmo = { active: false, timer: 0, scale: 1 };
          Match.ultCutIn = { active: false, timer: 0, owner: null, color: '#00e5ff' };
          resetFighters(); Match.p1.dmgDealt = 0; Match.p1.hits = 0; Match.p1.parries = 0; Match.p1.clashes = 0; Match.p1.ults = 0;

          const isRun = (mode === 'runner');
          document.getElementById('combat-hud-bars').classList.toggle('hidden', isRun);
          document.getElementById('runner-hud-bars').classList.toggle('hidden', !isRun);
          document.getElementById('combat-action-btns').classList.toggle('hidden', isRun);
          document.getElementById('runner-action-btns').classList.toggle('hidden', !isRun);
          const runnerMission = document.getElementById('runner-mission-card');
          if (runnerMission) runnerMission.classList.toggle('hidden', !isRun);

          const badge = document.getElementById('hud-mode-badge'), extra = document.getElementById('hud-extra-badge'), train = document.getElementById('training-controls');
          extra.classList.add('hidden'); train.classList.add('hidden');
          document.getElementById('p2-hud-name').textContent = mode === 'versus2p' ? 'นักรบเงา (P2)' : 'อสูรเงา (AI)';

          if (isRun) {
            Runner.reset(); Match.introTimer = 0; badge.textContent = '🏃 วิ่งฝ่าดงอาถรรพ์'; SoundFX.gong(); showBanner('ออกวิ่งฝ่าดงอาถรรพ์!');
            setActiveCanvas('2d');
          }
          else if (mode === 'duel') { setActiveCanvas('2d'); badge.textContent = '⚔️ ดวลเดี่ยว 1v1'; Match.timer = 99; Match.introTimer = 1.45; SoundFX.shing(); showBanner('ยกที่ 1... ชักดาบ!'); }
          else if (mode === 'survival') { badge.textContent = '🔥 เอาชีวิตรอด'; extra.classList.remove('hidden'); extra.textContent = 'เวฟที่ 1'; Match.timer = 99; Match.introTimer = 1.3; SoundFX.shing(); showBanner('เวฟที่ 1... ชักดาบ!'); }
          else if (mode === 'timeattack') { badge.textContent = '⏳ จับเวลา 60s'; extra.classList.remove('hidden'); extra.textContent = 'กำจัดแล้ว: 0 ตัว'; Match.timer = 60; Match.introTimer = 0; SoundFX.gong(); showBanner('ลุยเลย 60 วินาที!'); }
          else if (mode === 'versus2p') { badge.textContent = '👥 เล่น 2 คน (2P)'; Match.timer = 99; Match.introTimer = 1.45; SoundFX.shing(); showBanner('ยกที่ 1... ชักดาบ!'); }
          else if (mode === 'training') { badge.textContent = '🥋 โหมดฝึกซ้อม'; train.classList.remove('hidden'); Match.timer = 99; Match.introTimer = 0; SoundFX.gong(); showBanner('เริ่มฝึกซ้อม!'); }

          if (!isRun) setActiveCanvas('2d');
          this.updateColors(); updateHudUI();
        },
        resetToShowcase() {
          Match.roundOver = false; Match.introTimer = 0; Runner.reset(); resetFighters();
          setActiveCanvas('2d');
          if (Engine3D.ready) {
            Engine3D.floorMesh.visible = true;
            Engine3D.outerRing.visible = true;
            Engine3D.runnerRoad.visible = false;
            Engine3D.runnerLaneLines.forEach(function (line) { line.visible = false; });
            Engine3D.p1Rig.root.scale.setScalar(1);
            Engine3D.p1Rig.root.rotation.z = 0;
            if (Engine3D.p1Rig.leftLegPivot) { Engine3D.p1Rig.leftLegPivot.rotation.x = 0; Engine3D.p1Rig.rightLegPivot.rotation.x = 0; Engine3D.p1Rig.leftArmPivot.rotation.x = 0; Engine3D.p1Rig.rightArmPivot.rotation.x = 0; }
            if (Engine3D.runnerTrail) Engine3D.runnerTrail.visible = false;
            Engine3D.p2Rig.root.visible = true;
            Engine3D.scene.background.setHex(0x081126);
            Engine3D.scene.fog = new THREE.FogExp2(0x081126, 0.018);
            Engine3D.renderer.toneMappingExposure = 1.15;
          }
        }
      };

      /* Bind On-Screen & Keyboard Controls */
      function bindHold(id, prop) {
        const el = document.getElementById(id); if (!el) return;
        el.addEventListener('pointerdown', () => { btnInput[prop] = true; });
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => el.addEventListener(ev, () => { btnInput[prop] = false; }));
      }
      bindHold('ctrl-left', 'left'); bindHold('ctrl-right', 'right'); bindHold('ctrl-guard', 'guard');
      const tap = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('pointerdown', fn); };
      tap('ctrl-left', () => { if (window.GameState.mode === 'runner') runnerLane(-1); });
      tap('ctrl-right', () => { if (window.GameState.mode === 'runner') runnerLane(1); });
      tap('ctrl-light', () => triggerAction(Match.p1, 'LIGHT'));
      tap('ctrl-heavy', () => triggerAction(Match.p1, 'HEAVY'));
      tap('ctrl-ult', () => triggerAction(Match.p1, 'ULTIMATE'));
      tap('ctrl-dash', () => triggerAction(Match.p1, 'DASH'));
      tap('run-ctrl-jump', runnerJump); tap('run-ctrl-slide', runnerSlide); tap('run-ctrl-slash', runnerSlash);

      window.addEventListener('keydown', e => {
        keys[e.code] = true;
        if (e.code === 'Escape' && window.GameState.active) { window.togglePause(); return; }
        if (e.code === 'KeyR' && window.GameState.active) { window.restartMatch(); return; }
        if (!window.GameState.active || window.GameState.paused || Match.roundOver) return;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
        if (window.GameState.mode === 'runner') {
          if (e.repeat) return;
          if (e.code === 'KeyA' || e.code === 'ArrowLeft') runnerLane(-1);
          if (e.code === 'KeyD' || e.code === 'ArrowRight') runnerLane(1);
          if (e.code === 'KeyW' || e.code === 'ArrowUp' || e.code === 'Space') runnerJump();
          if (e.code === 'KeyS' || e.code === 'ArrowDown' || e.code === 'KeyC') runnerSlide();
          if (e.code === 'KeyJ' || e.code === 'KeyK' || e.code === 'KeyF') runnerSlash();
          return;
        }
        if (window.GameState.mode === 'versus2p') {
          if (e.code === 'KeyF') triggerAction(Match.p1, 'LIGHT'); if (e.code === 'KeyG') triggerAction(Match.p1, 'HEAVY');
          if (e.code === 'KeyE') triggerAction(Match.p1, 'ULTIMATE'); if (e.code === 'Space') triggerAction(Match.p1, 'DASH');
          if (e.code === 'KeyJ') triggerAction(Match.p2, 'LIGHT'); if (e.code === 'KeyK') triggerAction(Match.p2, 'HEAVY');
          if (e.code === 'KeyU') triggerAction(Match.p2, 'ULTIMATE'); if (e.code === 'Enter') triggerAction(Match.p2, 'DASH');
        } else {
          if (e.code === 'KeyJ' || e.code === 'KeyF') triggerAction(Match.p1, 'LIGHT');
          if (e.code === 'KeyK' || e.code === 'KeyG') triggerAction(Match.p1, 'HEAVY');
          if (e.code === 'KeyE' || e.code === 'KeyU') triggerAction(Match.p1, 'ULTIMATE');
          if (e.code === 'Space' || e.code === 'ShiftLeft') triggerAction(Match.p1, 'DASH');
        }
      });
      window.addEventListener('keyup', e => { keys[e.code] = false; });
      window.addEventListener('resize', ensureCanvasSize);

      /* Main 60fps Loop — Renders Frame 1 Immediately on 2.5D HD */
      setActiveCanvas('2d');
      ensureCanvasSize();
      let lastTime = performance.now();

      function loop(now) {
        requestAnimationFrame(loop);
        let dt = Math.min(0.05, (now - lastTime) / 1000); lastTime = now;
        const nowSec = now * 0.001;

        if (Match.slowmo && Match.slowmo.active) { Match.slowmo.timer -= dt; dt *= Match.slowmo.scale; if (Match.slowmo.timer <= 0) Match.slowmo.active = false; }
        if (Match.floorPulse && Match.floorPulse.active) { Match.floorPulse.timer -= dt; if (Match.floorPulse.timer <= 0) Match.floorPulse.active = false; }
        if (Match.ultCutIn && Match.ultCutIn.active) { Match.ultCutIn.timer -= dt; if (Match.ultCutIn.timer <= 0) Match.ultCutIn.active = false; }

        // Delayed popping cuts from Ultimate
        for (let i = Match.delayedCuts.length - 1; i >= 0; i--) {
          const dc = Match.delayedCuts[i]; dc.timer -= dt;
          if (dc.timer <= 0) {
            Match.delayedCuts.splice(i, 1);
            if (dc.target && dc.target.hp > 0) {
              dc.target.hp = Math.max(0, dc.target.hp - dc.dmg); dc.target.hitFlash = 0.08;
              SoundFX.hit(false, false); spawnSparks(dc.target.x, 1.3, dc.target.z, dc.color, 8);
              spawnDamageText(dc.target.x, dc.target.z, '✦ -' + dc.dmg, dc.color);
              if (dc.target.hp <= 0 && window.GameState.mode !== 'training') onKnockout(dc.target === Match.p2 ? Match.p1 : Match.p2, dc.target);
            }
          }
        }

        for (let i = Match.particles.length - 1; i >= 0; i--) { const s = Match.particles[i]; s.x += s.vx*dt; s.y += s.vy*dt; s.vy -= 10.5*dt; s.z += s.vz*dt; s.life -= dt; if (s.life <= 0) Match.particles.splice(i, 1); }
        for (let i = Match.dust.length - 1; i >= 0; i--) { const d = Match.dust[i]; d.x += d.vx*dt; d.y += d.vy*dt; d.z += d.vz*dt; d.life -= dt; if (d.life <= 0) Match.dust.splice(i, 1); }
        for (let i = Match.flares.length - 1; i >= 0; i--) { Match.flares[i].life -= dt; if (Match.flares[i].life <= 0) Match.flares.splice(i, 1); }
        for (let i = Match.afterimages.length - 1; i >= 0; i--) { Match.afterimages[i].life -= dt; if (Match.afterimages[i].life <= 0) Match.afterimages.splice(i, 1); }
        for (let i = Match.shockwaves.length - 1; i >= 0; i--) { Match.shockwaves[i].radius += dt * 7.2; Match.shockwaves[i].life -= dt; if (Match.shockwaves[i].life <= 0) Match.shockwaves.splice(i, 1); }

        if (!window.GameState.active) {
          Match.p1.pose.hipY = 0.96 + Math.sin(nowSec * 4.5) * 0.032;
          Match.p2.pose.hipY = 0.96 + Math.sin(nowSec * 4.5 + 1.7) * 0.032;
        } else if (!window.GameState.paused && !Match.roundOver) {
          if (Match.introTimer > 0) {
            Match.introTimer -= dt;
            if (Match.introTimer <= 0) { SoundFX.gong(); showBanner('ประลอง!'); }
          } else if (window.GameState.mode === 'runner') {
            updateRunner(dt);
          } else {
            if (Match.hitstop && Match.hitstop.active) {
              Match.hitstop.timer -= dt; if (Match.hitstop.timer <= 0) Match.hitstop.active = false;
            } else {
              if (window.GameState.mode !== 'training') {
                Match.timerAccum += dt;
                if (Match.timerAccum >= 1) {
                  Match.timerAccum -= 1; Match.timer -= 1;
                  if (Match.timer <= 0) {
                    Match.timer = 0;
                    if (window.GameState.mode === 'timeattack') openEndModal(true, Match.kills >= window.GameState.career.bestKills);
                    else onKnockout(Match.p1.hp >= Match.p2.hp ? Match.p1 : Match.p2, Match.p1.hp >= Match.p2.hp ? Match.p2 : Match.p1);
                  }
                }
              }
              const twoP = window.GameState.mode === 'versus2p';
              const g1 = btnInput.guard || (twoP ? !!keys['KeyH'] : (!!keys['KeyL'] || !!keys['KeyH'] || !!keys['KeyC']));
              updateFighter(Match.p1, Match.p2, dt, nowSec, getMove(false), g1);
              if (twoP) updateFighter(Match.p2, Match.p1, dt, nowSec, getMove(true), !!keys['KeyL']);
              else updateAI(dt, nowSec);

              const dist = Math.hypot(Match.p2.x - Match.p1.x, Match.p2.z - Match.p1.z);
              if (dist < 1.15 && dist > 0.001) {
                const push = (1.15 - dist) * 0.5, nx = (Match.p2.x - Match.p1.x) / dist, nz = (Match.p2.z - Match.p1.z) / dist;
                Match.p1.x -= nx * push; Match.p1.z -= nz * push; Match.p2.x += nx * push; Match.p2.z += nz * push;
              }
            }
            updateHudUI();
          }
        }

        if (window.GameState.mode === 'runner') renderFallback2D(nowSec);
        else if (window.GameState.activeEngine === '3d' && Engine3D.ready) Engine3D.render(nowSec);
        else renderFallback2D(nowSec);
      }

      requestAnimationFrame(loop);
    })();