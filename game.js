(() => {
  "use strict";

  const LOGICAL_WIDTH = 1024;
  const LOGICAL_HEIGHT = 620;

  const CELL_CENTER = { x: 512, y: 394 };
  const CELL_RADIUS = { rx: 494, ry: 212 };

  const STATES = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    LEVEL_COMPLETE: "LEVEL_COMPLETE",
    VICTORY: "VICTORY",
    GAME_OVER: "GAME_OVER",
  };

  // Core organelle definitions used for rendering, questions, and educational feedback
  const ORGANELLE_DEFS = [
    {
      id: "nucleus",
      name: "Nucleus",
      x: 512,
      y: 376,
      radius: 44,
      color: "#a855f7",
      glow: "rgba(168, 85, 247, 0.45)",
      shortRole: "Stores DNA & coordinates cell activities",
      prompt: "DNA blueprint corrupted! Move to the control center that stores genetic material and directs cell activity.",
      tutorialHint: "Look in the center for the large purple sphere containing the nucleolus.",
    },
    {
      id: "mitochondria",
      name: "Mitochondria",
      x: 190,
      y: 294,
      radius: 38,
      color: "#f97316",
      glow: "rgba(249, 115, 22, 0.45)",
      shortRole: "Generates ATP chemical energy",
      prompt: "Cellular ATP power is failing! Repair the organelle that converts nutrients into usable ATP energy.",
      tutorialHint: "Look upper-left for the glowing orange bean-shaped powerhouse with folded inner cristae.",
    },
    {
      id: "er",
      name: "Endoplasmic Reticulum",
      x: 245,
      y: 494,
      radius: 38,
      color: "#14b8a6",
      glow: "rgba(20, 184, 166, 0.45)",
      shortRole: "Folds proteins & synthesizes lipids",
      prompt: "Unfolded proteins are backing up! Repair the folded membrane network that folds proteins and builds lipids.",
      tutorialHint: "Look lower-left for the teal layered ribbon network.",
    },
    {
      id: "ribosome",
      name: "Ribosomes",
      x: 805,
      y: 290,
      radius: 36,
      color: "#38bdf8",
      glow: "rgba(56, 189, 248, 0.45)",
      shortRole: "Synthesizes proteins from mRNA",
      prompt: "Enzyme assembly halted! Locate the tiny paired structures that translate mRNA code into new proteins.",
      tutorialHint: "Look upper-right for the cyan twin-subunit protein builder cluster.",
    },
    {
      id: "golgi",
      name: "Golgi Apparatus",
      x: 825,
      y: 488,
      radius: 38,
      color: "#22c55e",
      glow: "rgba(34, 197, 94, 0.45)",
      shortRole: "Modifies, sorts & ships vesicles",
      prompt: "Cargo shipments stalled! Repair the stacked membrane sacs that sort, modify, and package proteins into vesicles.",
      tutorialHint: "Look lower-right for the emerald-green stacked pancake sacs with budding droplets.",
    },
    {
      id: "lysosome",
      name: "Lysosome",
      x: 512,
      y: 540,
      radius: 34,
      color: "#ec4899",
      glow: "rgba(236, 72, 153, 0.45)",
      shortRole: "Digests waste & damaged debris",
      prompt: "Cellular debris is piling up! Move to the enzyme-filled recycling sac that breaks down waste.",
      tutorialHint: "Look bottom-center for the bright magenta sphere filled with digestive granules.",
    },
  ];

  const LEVEL_CONFIGS = {
    1: {
      number: 1,
      title: "Level 1: Structured Tutorial",
      subtitle: "Learn organelle roles & stabilize core systems",
      duration: null,
      queue: ["mitochondria", "nucleus", "ribosome", "lysosome"],
      showLabels: true,
      hazardsEnabled: false,
      wrongPenalty: 10,
      repairHeal: 8,
    },
    2: {
      number: 2,
      title: "Level 2: Pathogen Surge",
      subtitle: "Adapt to viral pathogens & oxidative stress pulses",
      duration: 105,
      queue: null, // Dynamically shuffled across all 6 organelles
      showLabels: false,
      hazardsEnabled: true,
      wrongPenalty: 15,
      repairHeal: 6,
    },
  };

  // DOM references
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const btnRestart = document.getElementById("btn-restart");
  const btnMute = document.getElementById("btn-mute");
  const btnFieldGuide = document.getElementById("btn-field-guide");
  const btnCloseGuide = document.getElementById("btn-close-guide");
  const fieldGuidePanel = document.getElementById("field-guide-panel");

  // Synthesized Web Audio sound effects (zero external dependencies)
  const AudioFX = (() => {
    let audioCtx = null;
    let muted = false;

    function ensureContext() {
      if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        audioCtx = new Ctx();
      }
      if (audioCtx && audioCtx.state === "suspended") {
        audioCtx.resume().catch(() => {});
      }
    }

    function playTone(freq, duration, type = "sine", volume = 0.12, endFreq = null) {
      if (muted) return;
      ensureContext();
      if (!audioCtx) return;

      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    }

    return {
      isMuted: () => muted,
      toggleMute: () => {
        muted = !muted;
        return muted;
      },
      repair: () => {
        playTone(523.25, 0.12, "triangle", 0.14);
        setTimeout(() => playTone(659.25, 0.14, "triangle", 0.14), 70);
        setTimeout(() => playTone(783.99, 0.22, "sine", 0.16), 140);
      },
      damage: () => {
        playTone(190, 0.22, "sawtooth", 0.13, 85);
      },
      levelWin: () => {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          setTimeout(() => playTone(f, 0.2, "triangle", 0.14), idx * 95);
        });
      },
      gameOver: () => {
        [330, 277.18, 220, 164.81].forEach((f, idx) => {
          setTimeout(() => playTone(f, 0.24, "sawtooth", 0.1), idx * 120);
        });
      },
    };
  })();

  // Input state
  const keys = new Set();
  const pointer = {
    active: false,
    x: 0,
    y: 0,
  };

  // Interactive canvas overlay button bounds (updated during render)
  let activeOverlayButtons = [];

  // Game runtime state
  const state = {
    screen: STATES.MENU,
    level: 1,
    score: 0,
    streak: 0,
    bestStreak: 0,
    correctHits: 0,
    wrongHits: 0,
    integrity: 100,
    timeLeft: 90,
    elapsed: 0,
    shakeTime: 0,
    shakeMag: 0,
    redFlashTimer: 0,
    wrongAttemptsOnCurrent: 0,
    failureReason: "",
    repairQueue: [],
    repairIndex: 0,
    repairedIds: new Set(),
    revealedIds: new Set(),
    feedback: {
      text: "",
      color: "#38bdf8",
      timer: 0,
    },
    probe: {
      x: 106,
      y: 394,
      vx: 0,
      vy: 0,
      radius: 30,
      angle: 0,
      invulnTimer: 0,
      collisionCooldown: 0,
      trail: [],
    },
    organelles: [],
    pathogens: [],
    stressZones: [],
    particles: [],
    floatingTexts: [],
    ambientMotes: [],
  };

  function shuffleArray(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function initAmbientMotes() {
    state.ambientMotes = [];
    for (let i = 0; i < 42; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * 0.92;
      state.ambientMotes.push({
        x: CELL_CENTER.x + Math.cos(angle) * CELL_RADIUS.rx * dist,
        y: CELL_CENTER.y + Math.sin(angle) * CELL_RADIUS.ry * dist,
        r: 1.5 + Math.random() * 2.5,
        vx: (Math.random() - 0.5) * 14,
        vy: (Math.random() - 0.5) * 10,
        alpha: 0.12 + Math.random() * 0.25,
      });
    }
  }

  function buildOrganelles() {
    state.organelles = ORGANELLE_DEFS.map((def) => ({
      ...def,
      pulsePhase: Math.random() * Math.PI * 2,
      flashTimer: 0,
      flashColor: "#ef4444",
    }));
  }

  function buildLevel2Hazards() {
    state.pathogens = [
      {
        id: "p1",
        type: "sweeperH",
        baseY: 298,
        x: 340,
        y: 298,
        vx: 132,
        amp: 26,
        freq: 2.3,
        phase: 0,
        radius: 15,
        rot: 0,
      },
      {
        id: "p2",
        type: "sweeperH",
        baseY: 492,
        x: 680,
        y: 492,
        vx: -138,
        amp: 24,
        freq: 2.5,
        phase: Math.PI,
        radius: 15,
        rot: 0,
      },
      {
        id: "p3",
        type: "figure8",
        cx: 625,
        cy: 391,
        rx: 115,
        ry: 135,
        speed: 1.25,
        t: 0.4,
        x: 625,
        y: 391,
        radius: 14,
        rot: 0,
      },
      {
        id: "p4",
        type: "orbit",
        cx: 395,
        cy: 388,
        rx: 108,
        ry: 122,
        speed: -1.35,
        t: 2.1,
        x: 395,
        y: 388,
        radius: 14,
        rot: 0,
      },
    ];

    state.stressZones = [
      {
        x: 365,
        y: 341,
        radius: 56,
        cycleOffset: 0,
        idleDur: 3.2,
        warnDur: 1.6,
        activeDur: 2.3,
        phase: "IDLE",
        progress: 0,
      },
      {
        x: 655,
        y: 436,
        radius: 56,
        cycleOffset: 3.5,
        idleDur: 3.2,
        warnDur: 1.6,
        activeDur: 2.3,
        phase: "IDLE",
        progress: 0,
      },
    ];
  }

  function startLevel(levelNum, resetTotals = false) {
    const cfg = LEVEL_CONFIGS[levelNum];
    state.level = levelNum;
    state.screen = STATES.PLAYING;
    state.timeLeft = cfg.duration || 0;
    state.integrity = 100;
    state.repairIndex = 0;
    state.repairedIds.clear();
    state.revealedIds.clear();
    state.particles = [];
    state.floatingTexts = [];
    state.redFlashTimer = 0;
    state.wrongAttemptsOnCurrent = 0;
    state.failureReason = "";

    if (resetTotals) {
      state.score = 0;
      state.streak = 0;
      state.bestStreak = 0;
      state.correctHits = 0;
      state.wrongHits = 0;
    }

    state.repairQueue = cfg.queue
      ? cfg.queue.slice()
      : shuffleArray(ORGANELLE_DEFS.map((o) => o.id));

    state.probe.x = 106;
    state.probe.y = CELL_CENTER.y;
    state.probe.vx = 0;
    state.probe.vy = 0;
    state.probe.angle = 0;
    state.probe.invulnTimer = 1.2;
    state.probe.collisionCooldown = 0;
    state.probe.trail = [];

    buildOrganelles();
    if (cfg.hazardsEnabled) {
      buildLevel2Hazards();
    } else {
      state.pathogens = [];
      state.stressZones = [];
    }

    setFeedback(
      levelNum === 1
        ? "Tutorial Active: Pilot your probe to the organelle matching the question!"
        : "Pathogen Surge! Watch out for viral spores and pulsing acid stress zones.",
      "#38bdf8",
      4.0
    );
  }

  function setFeedback(text, color, duration = 2.8) {
    state.feedback.text = text;
    state.feedback.color = color;
    state.feedback.timer = duration;
  }

  function spawnParticles(x, y, color, count = 18, speed = 150) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (0.3 + Math.random() * 0.7) * speed;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
      });
    }
  }

  function spawnFloatingText(x, y, text, color) {
    state.floatingTexts.push({
      x,
      y,
      text,
      color,
      life: 1.15,
      maxLife: 1.15,
    });
  }

  function getCurrentTargetId() {
    return state.repairQueue[state.repairIndex] || null;
  }

  function getOrganelleById(id) {
    return state.organelles.find((o) => o.id === id) || null;
  }

  function applyDamage(amount, reasonText, knockX = 0, knockY = 0) {
    state.integrity = Math.max(0, state.integrity - amount);
    state.streak = 0;
    state.shakeTime = 0.25;
    state.shakeMag = 7;
    state.probe.invulnTimer = 1.05;
    state.probe.vx += knockX;
    state.probe.vy += knockY;
    AudioFX.damage();

    if (state.integrity <= 0) {
      state.integrity = 0;
      state.failureReason = reasonText || "Cell health dropped to 0%.";
      state.screen = STATES.GAME_OVER;
      AudioFX.gameOver();
    }
  }

  function handleOrganelleCollision(org) {
    const cfg = LEVEL_CONFIGS[state.level];
    const targetId = getCurrentTargetId();
    if (!targetId) return;

    // Push probe cleanly outside organelle radius
    const dx = state.probe.x - org.x;
    const dy = state.probe.y - org.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    const minDist = org.radius + state.probe.radius + 4;
    state.probe.x = org.x + nx * minDist;
    state.probe.y = org.y + ny * minDist;
    state.probe.collisionCooldown = 0.45;

    if (org.id === targetId) {
      // Correct organelle identified and repaired
      state.repairedIds.add(org.id);
      state.revealedIds.add(org.id);
      state.correctHits += 1;
      state.streak += 1;
      state.bestStreak = Math.max(state.bestStreak, state.streak);

      const points = 150 + (state.streak - 1) * 50 + (state.level === 2 ? 50 : 0);
      state.score += points;
      state.integrity = Math.min(100, state.integrity + cfg.repairHeal);

      org.flashColor = "#22c55e";
      org.flashTimer = 0.65;
      spawnParticles(org.x, org.y, "#22c55e", 26, 175);
      spawnFloatingText(org.x, org.y - org.radius - 8, `+${points} REPAIRED!`, "#4ade80");
      setFeedback(`${org.name} stabilized! (${org.shortRole})`, "#4ade80", 3.2);
      AudioFX.repair();

      state.repairIndex += 1;
      state.wrongAttemptsOnCurrent = 0;
      if (state.repairIndex >= state.repairQueue.length) {
        const timeBonus = cfg.duration !== null ? Math.round(state.timeLeft * 10) : 0;
        state.score += timeBonus;
        AudioFX.levelWin();
        if (state.level === 1) {
          state.screen = STATES.LEVEL_COMPLETE;
        } else {
          state.screen = STATES.VICTORY;
        }
      }
    } else {
      // Wrong organelle collision
      const targetOrg = getOrganelleById(targetId);
      const roleText = org.shortRole.charAt(0).toLowerCase() + org.shortRole.slice(1);
      state.wrongHits += 1;
      state.wrongAttemptsOnCurrent += 1;
      state.redFlashTimer = 0.45;
      state.revealedIds.add(org.id);
      org.flashColor = "#ef4444";
      org.flashTimer = 0.55;
      spawnParticles(org.x, org.y, "#ef4444", 16, 130);
      spawnFloatingText(org.x, org.y - org.radius - 8, `-${cfg.wrongPenalty}% WRONG`, "#f87171");
      setFeedback(
        `${org.name} — ${roleText}. Correct: ${targetOrg ? targetOrg.name : ""}.`,
        "#f87171",
        4.5
      );
      applyDamage(
        cfg.wrongPenalty,
        `Wrong match at the ${org.name} drained cell health.`,
        nx * 240,
        ny * 240
      );
    }
  }

  function updatePlaying(dt) {
    if (LEVEL_CONFIGS[state.level].duration !== null) {
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.failureReason = "Repair timer expired before cellular homeostasis was restored.";
        state.screen = STATES.GAME_OVER;
        AudioFX.gameOver();
        return;
      }
    }

    // Update probe movement (keyboard + optional pointer hold)
    let ax = 0;
    let ay = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) ax -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) ax += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) ay -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) ay += 1;

    if (ax === 0 && ay === 0 && pointer.active) {
      const pdx = pointer.x - state.probe.x;
      const pdy = pointer.y - state.probe.y;
      const pdist = Math.hypot(pdx, pdy);
      if (pdist > 8) {
        ax = pdx / pdist;
        ay = pdy / pdist;
      }
    }

    const inputLen = Math.hypot(ax, ay);
    if (inputLen > 0) {
      ax /= inputLen;
      ay /= inputLen;
    }

    const accel = 1350;
    const drag = 5.4;
    state.probe.vx += ax * accel * dt;
    state.probe.vy += ay * accel * dt;
    state.probe.vx -= state.probe.vx * drag * dt;
    state.probe.vy -= state.probe.vy * drag * dt;

    const maxSpeed = 305;
    const speed = Math.hypot(state.probe.vx, state.probe.vy);
    if (speed > maxSpeed) {
      state.probe.vx = (state.probe.vx / speed) * maxSpeed;
      state.probe.vy = (state.probe.vy / speed) * maxSpeed;
    }

    state.probe.x += state.probe.vx * dt;
    state.probe.y += state.probe.vy * dt;

    if (speed > 18) {
      state.probe.angle = Math.atan2(state.probe.vy, state.probe.vx);
    }

    // Clamp probe cleanly inside the elliptical plasma membrane
    const mx = (state.probe.x - CELL_CENTER.x) / (CELL_RADIUS.rx - state.probe.radius - 10);
    const my = (state.probe.y - CELL_CENTER.y) / (CELL_RADIUS.ry - state.probe.radius - 10);
    const mDist = Math.hypot(mx, my);
    if (mDist > 1) {
      const scale = 1 / mDist;
      state.probe.x = CELL_CENTER.x + mx * scale * (CELL_RADIUS.rx - state.probe.radius - 10);
      state.probe.y = CELL_CENTER.y + my * scale * (CELL_RADIUS.ry - state.probe.radius - 10);
      state.probe.vx *= 0.5;
      state.probe.vy *= 0.5;
    }

    // Probe trail
    state.probe.trail.push({ x: state.probe.x, y: state.probe.y, life: 0.42, maxLife: 0.42 });
    for (let i = state.probe.trail.length - 1; i >= 0; i--) {
      state.probe.trail[i].life -= dt;
      if (state.probe.trail[i].life <= 0) {
        state.probe.trail.splice(i, 1);
      }
    }

    if (state.probe.invulnTimer > 0) state.probe.invulnTimer -= dt;
    if (state.probe.collisionCooldown > 0) state.probe.collisionCooldown -= dt;

    // Organelle animations & probe-to-organelle sprite collision
    for (const org of state.organelles) {
      org.pulsePhase += dt * 2.5;
      if (org.flashTimer > 0) org.flashTimer -= dt;

      if (state.probe.collisionCooldown <= 0) {
        const dist = Math.hypot(state.probe.x - org.x, state.probe.y - org.y);
        if (dist <= org.radius + state.probe.radius) {
          handleOrganelleCollision(org);
          if (state.screen !== STATES.PLAYING) return;
        }
      }
    }

    // Level 2 competing hazard updates & collision
    if (LEVEL_CONFIGS[state.level].hazardsEnabled) {
      for (const p of state.pathogens) {
        p.rot += dt * 2.8;
        if (p.type === "sweeperH") {
          p.x += p.vx * dt;
          if (p.x < 170) {
            p.x = 170;
            p.vx = Math.abs(p.vx);
          } else if (p.x > 854) {
            p.x = 854;
            p.vx = -Math.abs(p.vx);
          }
          p.y = p.baseY + Math.sin(state.elapsed * p.freq + p.phase) * p.amp;
        } else if (p.type === "figure8") {
          p.t += p.speed * dt;
          p.x = p.cx + Math.sin(p.t) * p.rx;
          p.y = p.cy + Math.sin(p.t * 2) * (p.ry * 0.55);
        } else if (p.type === "orbit") {
          p.t += p.speed * dt;
          p.x = p.cx + Math.cos(p.t) * p.rx;
          p.y = p.cy + Math.sin(p.t) * p.ry;
        }

        if (state.probe.invulnTimer <= 0) {
          const dist = Math.hypot(state.probe.x - p.x, state.probe.y - p.y);
          if (dist < p.radius + state.probe.radius) {
            const nx = (state.probe.x - p.x) / (dist || 1);
            const ny = (state.probe.y - p.y) / (dist || 1);
            spawnParticles(state.probe.x, state.probe.y, "#ef4444", 18, 160);
            spawnFloatingText(state.probe.x, state.probe.y - 20, "-15% PATHOGEN", "#f87171");
            setFeedback("Pathogen collision! Steer around viral spores while answering.", "#f87171", 2.5);
            applyDamage(
              15,
              "Viral pathogens overwhelmed your probe and ruptured the cell.",
              nx * 290,
              ny * 290
            );
            if (state.screen !== STATES.PLAYING) return;
          }
        }
      }

      for (const z of state.stressZones) {
        const total = z.idleDur + z.warnDur + z.activeDur;
        const cycle = (state.elapsed + z.cycleOffset) % total;
        if (cycle < z.idleDur) {
          z.phase = "IDLE";
          z.progress = cycle / z.idleDur;
        } else if (cycle < z.idleDur + z.warnDur) {
          z.phase = "WARN";
          z.progress = (cycle - z.idleDur) / z.warnDur;
        } else {
          z.phase = "ACTIVE";
          z.progress = (cycle - z.idleDur - z.warnDur) / z.activeDur;
        }

        if (z.phase === "ACTIVE" && state.probe.invulnTimer <= 0) {
          const dist = Math.hypot(state.probe.x - z.x, state.probe.y - z.y);
          if (dist < z.radius + state.probe.radius - 4) {
            const nx = (state.probe.x - z.x) / (dist || 1);
            const ny = (state.probe.y - z.y) / (dist || 1);
            spawnParticles(state.probe.x, state.probe.y, "#fb923c", 16, 150);
            spawnFloatingText(state.probe.x, state.probe.y - 20, "-15% ACID SURGE", "#fb923c");
            setFeedback("Oxidative stress surge! Wait for warning rings to clear before crossing.", "#fb923c", 2.5);
            applyDamage(
              15,
              "Oxidative stress pulses dissolved the virtual cell membrane.",
              nx * 260,
              ny * 260
            );
            if (state.screen !== STATES.PLAYING) return;
          }
        }
      }
    }
  }

  function updateVisuals(dt) {
    state.elapsed += dt;
    if (state.feedback.timer > 0) state.feedback.timer -= dt;
    if (state.shakeTime > 0) state.shakeTime -= dt;
    if (state.redFlashTimer > 0) state.redFlashTimer = Math.max(0, state.redFlashTimer - dt);

    for (const m of state.ambientMotes) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      const dx = (m.x - CELL_CENTER.x) / (CELL_RADIUS.rx - 18);
      const dy = (m.y - CELL_CENTER.y) / (CELL_RADIUS.ry - 18);
      if (dx * dx + dy * dy > 1) {
        m.vx *= -1;
        m.vy *= -1;
      }
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const f = state.floatingTexts[i];
      f.y -= 32 * dt;
      f.life -= dt;
      if (f.life <= 0) state.floatingTexts.splice(i, 1);
    }
  }

  // --- Rendering Helpers ---

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCellArena() {
    // Deep microscope background grid
    ctx.fillStyle = "#040d15";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    ctx.strokeStyle = "rgba(56, 189, 248, 0.045)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx < LOGICAL_WIDTH; gx += 40) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, LOGICAL_HEIGHT);
      ctx.stroke();
    }
    for (let gy = 0; gy < LOGICAL_HEIGHT; gy += 40) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(LOGICAL_WIDTH, gy);
      ctx.stroke();
    }

    // Outer plasma membrane glow
    const grad = ctx.createRadialGradient(
      CELL_CENTER.x,
      CELL_CENTER.y,
      40,
      CELL_CENTER.x,
      CELL_CENTER.y,
      CELL_RADIUS.rx
    );
    grad.addColorStop(0, "rgba(14, 74, 98, 0.36)");
    grad.addColorStop(0.75, "rgba(10, 46, 66, 0.44)");
    grad.addColorStop(1, "rgba(14, 165, 233, 0.14)");

    // Organic wobble along membrane edge
    ctx.save();
    ctx.beginPath();
    const steps = 96;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wobble = Math.sin(a * 8 + state.elapsed * 1.4) * 3.5;
      const px = CELL_CENTER.x + Math.cos(a) * (CELL_RADIUS.rx + wobble);
      const py = CELL_CENTER.y + Math.sin(a) * (CELL_RADIUS.ry + wobble * 0.7);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Phospholipid bilayer outline
    ctx.lineWidth = 10;
    ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = state.integrity <= 30 ? "#ef4444" : "#38bdf8";
    ctx.stroke();
    ctx.restore();

    // Cytoplasm ambient motes
    for (const m of state.ambientMotes) {
      ctx.fillStyle = `rgba(125, 211, 252, ${m.alpha})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStressZones() {
    for (const z of state.stressZones) {
      if (z.phase === "IDLE") {
        ctx.save();
        ctx.strokeStyle = "rgba(148, 163, 184, 0.16)";
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (z.phase === "WARN") {
        ctx.save();
        ctx.fillStyle = `rgba(245, 158, 11, ${0.12 + Math.sin(state.elapsed * 18) * 0.06})`;
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Shrinking telegraph ring
        ctx.strokeStyle = "rgba(251, 191, 36, 0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius * (1 - z.progress * 0.7), 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = "#fde68a";
        ctx.font = "bold 14px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("SURGE SOON", z.x, z.y + 5);
        ctx.restore();
      } else {
        ctx.save();
        const g = ctx.createRadialGradient(z.x, z.y, 4, z.x, z.y, z.radius);
        g.addColorStop(0, "rgba(239, 68, 68, 0.55)");
        g.addColorStop(1, "rgba(249, 115, 22, 0.2)");
        ctx.fillStyle = g;
        ctx.strokeStyle = "#ef4444";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#fecaca";
        ctx.font = "bold 14px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("ACID SURGE!", z.x, z.y + 5);
        ctx.restore();
      }
    }
  }

  function drawOrganelleShape(org, scale = 1) {
    ctx.save();
    ctx.translate(org.x, org.y);
    if (scale !== 1) {
      ctx.scale(scale, scale);
    }

    if (org.id === "nucleus") {
      ctx.fillStyle = "rgba(168, 85, 247, 0.28)";
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, org.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nucleolus
      ctx.fillStyle = "#7e22ce";
      ctx.beginPath();
      ctx.arc(-6, -4, 15, 0, Math.PI * 2);
      ctx.fill();

      // Chromatin strands
      ctx.strokeStyle = "rgba(233, 213, 255, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(4, 6, 18, 0.3, 2.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-4, 2, 24, 3.4, 5.4);
      ctx.stroke();
    } else if (org.id === "mitochondria") {
      ctx.rotate(-0.32);
      ctx.fillStyle = "rgba(249, 115, 22, 0.28)";
      ctx.strokeStyle = "#fb923c";
      ctx.lineWidth = 3.2;
      drawRoundedRect(-34, -19, 68, 38, 19);
      ctx.fill();
      ctx.stroke();

      // Inner cristae folds
      ctx.strokeStyle = "#fed7aa";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-22, 0);
      ctx.lineTo(-14, -10);
      ctx.lineTo(-6, 10);
      ctx.lineTo(2, -10);
      ctx.lineTo(10, 10);
      ctx.lineTo(18, -10);
      ctx.lineTo(24, 0);
      ctx.stroke();
    } else if (org.id === "er") {
      ctx.fillStyle = "rgba(20, 184, 166, 0.22)";
      ctx.strokeStyle = "#2dd4bf";
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(0, i * 10, 32 - Math.abs(i) * 4, 6, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Studded ribosomes on rough ER
      ctx.fillStyle = "#99f6e4";
      [[-20, -10], [16, -10], [-14, 10], [22, 2], [0, -20]].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.4, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (org.id === "ribosome") {
      const clusters = [
        [-12, -8],
        [13, -4],
        [-2, 14],
      ];
      clusters.forEach(([cx, cy]) => {
        // Large subunit
        ctx.fillStyle = "#0284c7";
        ctx.strokeStyle = "#7dd3fc";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 3, 12, 8, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Small subunit
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.ellipse(cx, cy - 6, 9, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (org.id === "golgi") {
      ctx.strokeStyle = "#4ade80";
      ctx.fillStyle = "rgba(34, 197, 94, 0.24)";
      ctx.lineWidth = 3;
      [-15, -5, 5, 15].forEach((gy, idx) => {
        const w = 28 - Math.abs(idx - 1.5) * 3;
        ctx.beginPath();
        ctx.ellipse(0, gy, w, 5, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      // Budding transport vesicles
      ctx.fillStyle = "#86efac";
      [[-31, -8], [32, 4], [26, -18]].forEach(([vx, vy]) => {
        ctx.beginPath();
        ctx.arc(vx, vy, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (org.id === "lysosome") {
      ctx.fillStyle = "rgba(236, 72, 153, 0.28)";
      ctx.strokeStyle = "#f472b6";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, org.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Digestive enzyme granules
      ctx.fillStyle = "#fbcfe8";
      [[-11, -9], [10, -11], [-12, 10], [11, 9], [0, 0], [0, -16]].forEach(([ex, ey]) => {
        ctx.beginPath();
        ctx.arc(ex, ey, 3.6, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    ctx.restore();
  }

  function drawOrganelles() {
    const cfg = LEVEL_CONFIGS[state.level];
    const targetId = getCurrentTargetId();

    for (const org of state.organelles) {
      const isRepaired = state.repairedIds.has(org.id);
      const isTutorialFirstTarget =
        state.screen === STATES.PLAYING &&
        state.level === 1 &&
        state.repairIndex === 0 &&
        org.id === targetId;
      const isPulsingCorrect =
        state.screen === STATES.PLAYING &&
        state.wrongAttemptsOnCurrent >= 1 &&
        org.id === targetId;

      // Ambient glow
      ctx.save();
      const g = ctx.createRadialGradient(org.x, org.y, 4, org.x, org.y, org.radius + 16);
      g.addColorStop(0, org.glow);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(org.x, org.y, org.radius + 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Pulse highlight on correct organelle after a wrong answer
      if (isPulsingCorrect) {
        const wave = (state.elapsed * 1.6) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(74, 222, 128, ${0.95 * (1 - wave)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(org.x, org.y, org.radius + 6 + wave * 20, 0, Math.PI * 2);
        ctx.stroke();

        const glowPulse = 0.5 + 0.5 * Math.sin(state.elapsed * 6.5);
        ctx.strokeStyle = `rgba(250, 204, 21, ${0.45 + glowPulse * 0.45})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(org.x, org.y, org.radius + 7 + glowPulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (isTutorialFirstTarget) {
        // Tutorial step 1 gentle beacon ring
        const pulse = 1 + Math.sin(org.pulsePhase * 1.8) * 0.1;
        ctx.save();
        ctx.strokeStyle = "rgba(250, 204, 21, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(org.x, org.y, (org.radius + 12) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const shapeScale = isPulsingCorrect ? 1 + Math.sin(state.elapsed * 6.5) * 0.08 : 1;
      drawOrganelleShape(org, shapeScale);

      // Flash ring & tint on repair or wrong hit
      if (org.flashTimer > 0) {
        ctx.save();
        const alpha = Math.min(1, org.flashTimer * 2);
        if (org.flashColor === "#ef4444") {
          ctx.fillStyle = `rgba(239, 68, 68, ${0.35 * alpha})`;
          ctx.beginPath();
          ctx.arc(org.x, org.y, org.radius + 4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.strokeStyle = org.flashColor;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(org.x, org.y, org.radius + 10, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Repaired checkmark badge
      if (isRepaired) {
        ctx.save();
        ctx.fillStyle = "#22c55e";
        ctx.beginPath();
        ctx.arc(org.x + org.radius - 4, org.y - org.radius + 4, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#052e16";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(org.x + org.radius - 8, org.y - org.radius + 4);
        ctx.lineTo(org.x + org.radius - 5, org.y - org.radius + 7);
        ctx.lineTo(org.x + org.radius + 1, org.y - org.radius + 1);
        ctx.stroke();
        ctx.restore();
      }

      // Show organelle name in Level 1 (tutorial) or after discovery in Level 2
      if (cfg.showLabels || state.revealedIds.has(org.id)) {
        ctx.save();
        ctx.font = "600 14px Inter, sans-serif";
        const labelW = ctx.measureText(org.name).width + 18;
        const ly = org.y + org.radius + 16;
        ctx.fillStyle = "rgba(6, 18, 28, 0.88)";
        drawRoundedRect(org.x - labelW / 2, ly - 13, labelW, 22, 6);
        ctx.fill();
        ctx.fillStyle = isRepaired ? "#86efac" : "#e2f1ff";
        ctx.textAlign = "center";
        ctx.fillText(org.name, org.x, ly + 3);
        ctx.restore();
      }
    }
  }

  function drawPathogens() {
    for (const p of state.pathogens) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      // Danger aura
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, p.radius + 10);
      g.addColorStop(0, "rgba(239, 68, 68, 0.65)");
      g.addColorStop(1, "rgba(239, 68, 68, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius + 10, 0, Math.PI * 2);
      ctx.fill();

      // Viral spikes
      ctx.strokeStyle = "#fca5a5";
      ctx.lineWidth = 2.2;
      const spikes = 8;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (p.radius - 3), Math.sin(a) * (p.radius - 3));
        ctx.lineTo(Math.cos(a) * (p.radius + 5), Math.sin(a) * (p.radius + 5));
        ctx.stroke();
      }

      // Core body
      ctx.fillStyle = "#dc2626";
      ctx.strokeStyle = "#fecaca";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#7f1d1d";
      ctx.beginPath();
      ctx.arc(-3, -2, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawProbe() {
    const r = state.probe.radius;

    // Glowing motion trail
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const t of state.probe.trail) {
      const ratio = Math.max(0, t.life / (t.maxLife || 0.42));
      const glowRadius = r * (0.55 + ratio * 0.65);
      const grad = ctx.createRadialGradient(t.x, t.y, 1, t.x, t.y, glowRadius);
      grad.addColorStop(0, `rgba(125, 211, 252, ${ratio * 0.55})`);
      grad.addColorStop(0.5, `rgba(56, 189, 248, ${ratio * 0.3})`);
      grad.addColorStop(1, "rgba(16, 185, 129, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(t.x, t.y, glowRadius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const blinkSkip =
      state.probe.invulnTimer > 0 && Math.floor(state.elapsed * 16) % 2 === 0;

    ctx.save();
    ctx.translate(state.probe.x, state.probe.y);
    ctx.rotate(state.probe.angle);

    if (state.probe.invulnTimer > 0) {
      ctx.strokeStyle = "rgba(56, 189, 248, 0.75)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!blinkSkip) {
      ctx.shadowColor = "rgba(56, 189, 248, 0.75)";
      ctx.shadowBlur = 14;

      // Thruster flame
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(-r + 4, -10);
      ctx.lineTo(-r - 18 - Math.random() * 8, 0);
      ctx.lineTo(-r + 4, 10);
      ctx.closePath();
      ctx.fill();

      // Your probe chassis (2x scaled)
      ctx.fillStyle = "#e0f2fe";
      ctx.strokeStyle = "#0ea5e9";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(r + 4, 0);
      ctx.lineTo(-r + 6, -22);
      ctx.lineTo(-r + 14, 0);
      ctx.lineTo(-r + 6, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Core sensor eye
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#10b981";
      ctx.beginPath();
      ctx.arc(4, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawParticlesAndTexts() {
    for (const p of state.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (const f of state.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
      ctx.font = "bold 14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#031018";
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function drawWrappedText(text, x, y, maxWidth, lineHeight, maxLines = 2) {
    const words = text.split(" ");
    let line = "";
    let lineCount = 0;

    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, y + lineCount * lineHeight);
        lineCount += 1;
        line = words[i];
        if (lineCount >= maxLines - 1) {
          const rest = words.slice(i).join(" ");
          ctx.fillText(rest, x, y + lineCount * lineHeight);
          return;
        }
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, y + lineCount * lineHeight);
    }
  }

  function drawHUD() {
    const cfg = LEVEL_CONFIGS[state.level];

    // Top HUD Strip
    ctx.fillStyle = "rgba(8, 21, 33, 0.94)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, 58);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 58);
    ctx.lineTo(LOGICAL_WIDTH, 58);
    ctx.stroke();

    // Level pill
    ctx.fillStyle = state.level === 1 ? "rgba(56, 189, 248, 0.18)" : "rgba(249, 115, 22, 0.2)";
    drawRoundedRect(16, 11, 244, 36, 8);
    ctx.fill();
    ctx.fillStyle = state.level === 1 ? "#7dd3fc" : "#fdba74";
    ctx.font = "700 14px Inter, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(cfg.title, 28, 34);

    // Repairs progress
    const totalRepairs = state.repairQueue.length || (cfg.queue ? cfg.queue.length : ORGANELLE_DEFS.length);
    ctx.fillStyle = "#93b5cb";
    ctx.font = "700 14px Inter, sans-serif";
    ctx.fillText("REPAIRS", 278, 22);
    ctx.fillStyle = "#eaf6ff";
    ctx.font = "800 16px Inter, sans-serif";
    ctx.fillText(`${state.repairIndex} / ${totalRepairs}`, 278, 44);

    // Cell Health bar
    ctx.fillStyle = "#93b5cb";
    ctx.font = "700 14px Inter, sans-serif";
    ctx.fillText("CELL HEALTH", 376, 22);

    ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
    drawRoundedRect(376, 29, 175, 14, 7);
    ctx.fill();

    const pct = Math.max(0, Math.min(1, state.integrity / 100));
    ctx.fillStyle = pct > 0.55 ? "#22c55e" : pct > 0.28 ? "#f59e0b" : "#ef4444";
    if (pct > 0) {
      drawRoundedRect(376, 29, Math.max(10, 175 * pct), 14, 7);
      ctx.fill();
    }
    ctx.fillStyle = "#eaf6ff";
    ctx.font = "700 14px Inter, sans-serif";
    ctx.fillText(`${Math.round(state.integrity)}%`, 560, 42);

    // Timer (shown on timed levels such as Level 2; omitted on Level 1)
    if (cfg.duration !== null) {
      const mins = Math.floor(state.timeLeft / 60);
      const secs = Math.floor(state.timeLeft % 60);
      const timeStr = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      ctx.fillStyle = "#93b5cb";
      ctx.font = "700 14px Inter, sans-serif";
      ctx.fillText("TIMER", 632, 22);
      ctx.fillStyle = state.timeLeft <= 15 ? "#f87171" : "#eaf6ff";
      ctx.font = "800 16px Inter, sans-serif";
      ctx.fillText(timeStr, 632, 44);
    }

    // Score & Streak
    ctx.fillStyle = "#93b5cb";
    ctx.font = "700 14px Inter, sans-serif";
    ctx.fillText("SCORE", 738, 22);
    ctx.fillStyle = "#4ade80";
    ctx.font = "800 16px Inter, sans-serif";
    ctx.fillText(`${state.score}`, 738, 44);

    ctx.fillStyle = "#93b5cb";
    ctx.font = "700 14px Inter, sans-serif";
    ctx.fillText("STREAK", 852, 22);
    ctx.fillStyle = state.streak >= 2 ? "#fbbf24" : "#eaf6ff";
    ctx.font = "800 16px Inter, sans-serif";
    ctx.fillText(`x${state.streak}`, 852, 44);

    // Question Banner above the cell (with 20px gap before cell membrane at y=182)
    ctx.fillStyle = "rgba(8, 21, 33, 0.92)";
    ctx.fillRect(0, 58, LOGICAL_WIDTH, 104);
    ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
    ctx.beginPath();
    ctx.moveTo(0, 162);
    ctx.lineTo(LOGICAL_WIDTH, 162);
    ctx.stroke();

    const targetId = getCurrentTargetId();
    const targetOrg = targetId ? getOrganelleById(targetId) : null;

    if (targetOrg && state.screen === STATES.PLAYING) {
      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText("QUESTION", 20, 78);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "600 20px Inter, sans-serif";
      drawWrappedText(targetOrg.prompt, 20, 102, LOGICAL_WIDTH - 40, 24, 2);

      // Show tutorial hint for first 2 steps of Level 1, or live feedback toast
      if (state.feedback.timer > 0) {
        ctx.fillStyle = state.feedback.color;
        ctx.font = "600 14px Inter, sans-serif";
        ctx.fillText(state.feedback.text, 20, 151, LOGICAL_WIDTH - 40);
      } else if (state.level === 1 && state.repairIndex < 2) {
        ctx.fillStyle = "#fde047";
        ctx.font = "600 14px Inter, sans-serif";
        ctx.fillText(`Tutorial Hint: ${targetOrg.tutorialHint}`, 20, 151, LOGICAL_WIDTH - 40);
      } else {
        ctx.fillStyle = "#93b5cb";
        ctx.font = "500 14px Inter, sans-serif";
        ctx.fillText(
          state.level === 2
            ? "Labels hidden in Level 2 — rely on organelle shape & function (or open Field Guide)."
            : "Pilot your probe into the matching organelle to repair it.",
          20,
          151,
          LOGICAL_WIDTH - 40
        );
      }
    }
  }

  function drawOverlayButton(id, label, x, y, w, h, primary = true) {
    activeOverlayButtons.push({ id, x, y, w, h });
    ctx.save();
    ctx.fillStyle = primary ? "#22c55e" : "rgba(56, 189, 248, 0.16)";
    ctx.strokeStyle = primary ? "#4ade80" : "rgba(56, 189, 248, 0.5)";
    ctx.lineWidth = 2;
    drawRoundedRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = primary ? "#03150e" : "#eaf6ff";
    ctx.font = "700 15px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + w / 2, y + h / 2 + 5);
    ctx.restore();
  }

  function drawOverlays() {
    activeOverlayButtons = [];
    if (state.screen === STATES.PLAYING) return;

    ctx.save();
    ctx.fillStyle = "rgba(4, 12, 20, 0.78)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const cardW = 620;
    const cardH = 350;
    const cx = (LOGICAL_WIDTH - cardW) / 2;
    const cy = (LOGICAL_HEIGHT - cardH) / 2;

    ctx.fillStyle = "rgba(10, 26, 40, 0.96)";
    ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
    ctx.lineWidth = 2;
    drawRoundedRect(cx, cy, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";

    if (state.screen === STATES.MENU) {
      ctx.fillStyle = "#38bdf8";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText("LEVEL 1 — CELL REPAIR", LOGICAL_WIDTH / 2, cy + 52);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 32px Inter, sans-serif";
      ctx.fillText("G0390: Biology Cell", LOGICAL_WIDTH / 2, cy + 96);

      ctx.fillStyle = "#e2f1ff";
      ctx.font = "600 17px Inter, sans-serif";
      ctx.fillText("Steer your probe into the right part of the cell.", LOGICAL_WIDTH / 2, cy + 150);
      ctx.fillStyle = "#fbbf24";
      ctx.font = "600 16px Inter, sans-serif";
      ctx.fillText("Wrong picks hurt cell health.", LOGICAL_WIDTH / 2, cy + 182);

      ctx.fillStyle = "#93b5cb";
      ctx.font = "500 14px Inter, sans-serif";
      ctx.fillText("Move with WASD, Arrow Keys, or Click & Hold.", LOGICAL_WIDTH / 2, cy + 228);

      drawOverlayButton("start_game", "Start", LOGICAL_WIDTH / 2 - 95, cy + 266, 190, 46, true);
    } else if (state.screen === STATES.LEVEL_COMPLETE) {
      ctx.fillStyle = "#4ade80";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText("TUTORIAL COMPLETE", LOGICAL_WIDTH / 2, cy + 48);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 28px Inter, sans-serif";
      ctx.fillText("Level 1 Stabilized!", LOGICAL_WIDTH / 2, cy + 88);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "500 15px Inter, sans-serif";
      ctx.fillText(`Current Score: ${state.score}   |   Cell Health: ${Math.round(state.integrity)}%`, LOGICAL_WIDTH / 2, cy + 135);
      ctx.fillText("Next up: Level 2 — Pathogen Surge", LOGICAL_WIDTH / 2, cy + 174);
      ctx.fillStyle = "#fdba74";
      ctx.font = "500 14px Inter, sans-serif";
      ctx.fillText("Organelle labels are now hidden. Dodge viral spores and", LOGICAL_WIDTH / 2, cy + 206);
      ctx.fillText("time your route past oxidative acid surges!", LOGICAL_WIDTH / 2, cy + 228);

      drawOverlayButton("next_level", "Start Level 2 (Enter)", LOGICAL_WIDTH / 2 - 115, cy + 268, 230, 46, true);
    } else if (state.screen === STATES.VICTORY) {
      const totalHits = state.correctHits + state.wrongHits;
      const accuracy = totalHits > 0 ? Math.round((state.correctHits / totalHits) * 100) : 100;

      ctx.fillStyle = "#4ade80";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText("CELLULAR HOMEOSTASIS RESTORED", LOGICAL_WIDTH / 2, cy + 48);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 30px Inter, sans-serif";
      ctx.fillText("Virtual Cell Repaired!", LOGICAL_WIDTH / 2, cy + 90);

      ctx.fillStyle = "#e2f1ff";
      ctx.font = "600 16px Inter, sans-serif";
      ctx.fillText(`Final Score: ${state.score}`, LOGICAL_WIDTH / 2, cy + 142);
      ctx.fillText(`Accuracy: ${accuracy}%   |   Best Streak: x${state.bestStreak}`, LOGICAL_WIDTH / 2, cy + 174);
      ctx.fillText(`Remaining Cell Health: ${Math.round(state.integrity)}%`, LOGICAL_WIDTH / 2, cy + 206);

      drawOverlayButton("play_again", "Play Again (Enter)", LOGICAL_WIDTH / 2 - 115, cy + 262, 230, 46, true);
    } else if (state.screen === STATES.GAME_OVER) {
      ctx.fillStyle = "#f87171";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText("CELLULAR FAILURE", LOGICAL_WIDTH / 2, cy + 48);

      ctx.fillStyle = "#f8fafc";
      ctx.font = "800 30px Inter, sans-serif";
      ctx.fillText("Mission Failed", LOGICAL_WIDTH / 2, cy + 90);

      ctx.fillStyle = "#fecaca";
      ctx.font = "500 15px Inter, sans-serif";
      ctx.fillText(state.failureReason || "Cell health dropped to 0%.", LOGICAL_WIDTH / 2, cy + 142);

      ctx.fillStyle = "#cbd5e1";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.fillText(`Reached Level ${state.level}   |   Final Score: ${state.score}`, LOGICAL_WIDTH / 2, cy + 186);

      drawOverlayButton("retry_level", `Retry Level ${state.level}`, LOGICAL_WIDTH / 2 - 220, cy + 262, 200, 46, true);
      drawOverlayButton("play_again", "Restart from Level 1", LOGICAL_WIDTH / 2 + 20, cy + 262, 200, 46, false);
    }

    ctx.restore();
  }

  function render() {
    ctx.save();
    if (state.shakeTime > 0) {
      const sx = (Math.random() - 0.5) * state.shakeMag * 2;
      const sy = (Math.random() - 0.5) * state.shakeMag * 2;
      ctx.translate(sx, sy);
    }

    drawCellArena();
    if (LEVEL_CONFIGS[state.level].hazardsEnabled) {
      drawStressZones();
    }
    drawOrganelles();
    if (LEVEL_CONFIGS[state.level].hazardsEnabled) {
      drawPathogens();
    }
    drawProbe();
    drawParticlesAndTexts();
    ctx.restore();

    if (state.redFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(0.32, state.redFlashTimer * 0.72)})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }

    drawHUD();
    drawOverlays();
  }

  // --- Coordinate Mapping & Input Wiring ---

  function getCanvasCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = LOGICAL_WIDTH / rect.width;
    const scaleY = LOGICAL_HEIGHT / rect.height;
    return {
      x: (clientX - rect.left) * scaleX,
      y: (clientY - rect.top) * scaleY,
    };
  }

  function handleOverlayAction(id) {
    if (id === "start_game" || id === "play_again") {
      startLevel(1, true);
    } else if (id === "next_level") {
      startLevel(2, false);
    } else if (id === "retry_level") {
      startLevel(state.level, state.level === 1);
    }
  }

  canvas.addEventListener("pointerdown", (e) => {
    const pos = getCanvasCoords(e.clientX, e.clientY);
    if (state.screen !== STATES.PLAYING) {
      for (const btn of activeOverlayButtons) {
        if (pos.x >= btn.x && pos.x <= btn.x + btn.w && pos.y >= btn.y && pos.y <= btn.y + btn.h) {
          handleOverlayAction(btn.id);
          return;
        }
      }
      return;
    }
    pointer.active = true;
    pointer.x = pos.x;
    pointer.y = pos.y;
  });

  canvas.addEventListener("pointermove", (e) => {
    if (!pointer.active) return;
    const pos = getCanvasCoords(e.clientX, e.clientY);
    pointer.x = pos.x;
    pointer.y = pos.y;
  });

  window.addEventListener("pointerup", () => {
    pointer.active = false;
  });

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);

    if (e.code === "KeyR") {
      startLevel(1, true);
      return;
    }

    if ((e.code === "Enter" || e.code === "Space") && state.screen !== STATES.PLAYING) {
      if (state.screen === STATES.MENU || state.screen === STATES.VICTORY) {
        startLevel(1, true);
      } else if (state.screen === STATES.LEVEL_COMPLETE) {
        startLevel(2, false);
      } else if (state.screen === STATES.GAME_OVER) {
        startLevel(state.level, state.level === 1);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  btnRestart.addEventListener("click", () => {
    startLevel(1, true);
  });

  btnMute.addEventListener("click", () => {
    const muted = AudioFX.toggleMute();
    btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
  });

  btnFieldGuide.addEventListener("click", () => {
    const hidden = fieldGuidePanel.classList.toggle("hidden");
    fieldGuidePanel.setAttribute("aria-hidden", String(hidden));
  });

  btnCloseGuide.addEventListener("click", () => {
    fieldGuidePanel.classList.add("hidden");
    fieldGuidePanel.setAttribute("aria-hidden", "true");
  });

  // Main animation loop
  let lastTime = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.screen === STATES.PLAYING) {
      updatePlaying(dt);
    }
    updateVisuals(dt);
    render();
    requestAnimationFrame(frame);
  }

  // Initialize scene and start loop
  initAmbientMotes();
  buildOrganelles();
  requestAnimationFrame(frame);
})();
