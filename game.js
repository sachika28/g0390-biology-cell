(() => {
  "use strict";

  const LOGICAL_WIDTH = 1024;
  const LOGICAL_HEIGHT = 620;

  const CELL_CENTER = { x: 512, y: 310 };
  const CELL_RADIUS = { rx: 484, ry: 282 };

  const STATES = {
    MENU: "MENU",
    PLAYING: "PLAYING",
    PAUSED: "PAUSED",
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
      y: 290,
      radius: 46,
      color: "#8b6bb7",
      shortRole: "Stores DNA & coordinates cell activities",
      prompts: [
        "DNA blueprint corrupted! Move to the control center that stores genetic material and directs cell activity.",
        "Gene transcription has stalled! Reach the organelle holding chromosomes and coordinating cell growth.",
        "Cell division signals are missing! Dock with the double-membraned command center storing DNA.",
      ],
      tutorialHint: "Look in the center for the purple sphere containing the nucleolus.",
    },
    {
      id: "mitochondria",
      name: "Mitochondria",
      x: 200,
      y: 195,
      radius: 40,
      color: "#e67e36",
      shortRole: "Generates ATP chemical energy",
      prompts: [
        "Cellular ATP power is failing! Repair the organelle that converts nutrients into usable ATP energy.",
        "Aerobic respiration dropped! Reach the powerhouse organelle with folded inner membranes.",
        "Energy reserves are depleted! Find the organelle producing ATP fuel for active transport.",
      ],
      tutorialHint: "Look upper-left for the orange bean-shaped powerhouse with folded inner cristae.",
    },
    {
      id: "er",
      name: "Endoplasmic Reticulum",
      x: 235,
      y: 425,
      radius: 40,
      color: "#2a9d8f",
      shortRole: "Folds proteins & synthesizes lipids",
      prompts: [
        "Unfolded proteins are backing up! Repair the folded membrane network that folds proteins and builds lipids.",
        "Lipid synthesis slowed down! Reach the interconnected membrane sheets that process proteins and fats.",
        "Membrane building blocks are low! Find the folded network studded with ribosomes near the nucleus.",
      ],
      tutorialHint: "Look lower-left for the teal layered ribbon network.",
    },
    {
      id: "ribosome",
      name: "Ribosomes",
      x: 805,
      y: 195,
      radius: 38,
      color: "#3b82c4",
      shortRole: "Synthesizes proteins from mRNA",
      prompts: [
        "Enzyme assembly halted! Locate the tiny paired structures that translate mRNA code into new proteins.",
        "Amino acid chains stopped linking! Reach the two-part molecular builders reading mRNA instructions.",
        "Protein synthesis is offline! Find the small paired subunits that assemble polypeptides.",
      ],
      tutorialHint: "Look upper-right for the blue twin-subunit protein builder cluster.",
    },
    {
      id: "golgi",
      name: "Golgi Apparatus",
      x: 815,
      y: 420,
      radius: 40,
      color: "#4c9f5b",
      shortRole: "Modifies, sorts & ships vesicles",
      prompts: [
        "Cargo shipments stalled! Repair the stacked membrane sacs that sort, modify, and package proteins into vesicles.",
        "Secretory vesicles aren't budding! Reach the layered sacs that label and route proteins to destinations.",
        "Cellular shipping is backed up! Find the stacked flat sacs that package molecules for export.",
      ],
      tutorialHint: "Look lower-right for the green stacked sacs with budding droplets.",
    },
    {
      id: "lysosome",
      name: "Lysosome",
      x: 512,
      y: 495,
      radius: 36,
      color: "#d95384",
      shortRole: "Digests waste & damaged debris",
      prompts: [
        "Cellular debris is piling up! Move to the enzyme-filled recycling sac that breaks down waste.",
        "Worn-out organelles need recycling! Reach the acidic digestive sac that clears damaged parts.",
        "Toxin breakdown slowed! Find the enzyme-rich vesicle responsible for cellular cleanup.",
      ],
      tutorialHint: "Look bottom-center for the rose-pink sphere filled with digestive granules.",
    },
  ];

  const QUESTION_GRACE_SECONDS = 1.5;
  const DWELL_REQUIRED_SECONDS = 0.5;
  const PENALTY_INVULN_SECONDS = 1.0;

  const LEVEL_CONFIGS = {
    1: {
      number: 1,
      title: "Level 1: Structured Tutorial",
      subtitle: "Learn organelle roles & stabilize core systems",
      duration: null,
      queue: ["mitochondria", "nucleus", "ribosome", "lysosome"],
      showLabels: true,
      hazardsEnabled: false,
      wrongPenalty: 5,
      repairHeal: 8,
    },
    2: {
      number: 2,
      title: "Level 2: Pathogen Surge",
      subtitle: "Adapt to viral pathogens & oxidative stress pulses",
      duration: 105,
      queue: null, // Dynamically shuffled across all 6 organelles
      repairCount: 6,
      showLabels: false,
      hazardsEnabled: true,
      wrongPenalty: 5,
      repairHeal: 6,
    },
    3: {
      number: 3,
      title: "Level 3: Cellular Crisis",
      subtitle: "High-speed pathogens, extra stress zones & 8 repairs",
      duration: 95,
      queue: null,
      repairCount: 8,
      showLabels: false,
      hazardsEnabled: true,
      wrongPenalty: 5,
      repairHeal: 5,
    },
  };

  // DOM references
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");
  const btnRestart = document.getElementById("btn-restart");
  const btnMute = document.getElementById("btn-mute");
  const hudQuestionTag = document.getElementById("hud-question-tag");
  const hudLevel = document.getElementById("hud-level");
  const hudQuestionText = document.getElementById("hud-question-text");
  const hudFeedback = document.getElementById("hud-feedback");
  const hudHealthText = document.getElementById("hud-health-text");
  const hudHealthBar = document.getElementById("hud-health-bar");
  const hudScore = document.getElementById("hud-score");
  const hudRepairs = document.getElementById("hud-repairs");
  const hudStreak = document.getElementById("hud-streak");
  const hudBestScore = document.getElementById("hud-best-score");
  const hudTimerCell = document.getElementById("hud-timer-cell");
  const hudTimer = document.getElementById("hud-timer");
  const fieldGuideList = document.getElementById("field-guide-list");
  const btnStudyMode = document.getElementById("btn-study-mode");

  const STORAGE_KEY = "g0390_biology_cell_stats_v1";

  function loadSavedStats() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { highScore: 0, bestAccuracy: 0, gamesWon: 0 };
      const parsed = JSON.parse(raw);
      return {
        highScore: Number(parsed.highScore) || 0,
        bestAccuracy: Number(parsed.bestAccuracy) || 0,
        gamesWon: Number(parsed.gamesWon) || 0,
      };
    } catch {
      return { highScore: 0, bestAccuracy: 0, gamesWon: 0 };
    }
  }

  function saveRunStats(score, accuracy, won) {
    const current = loadSavedStats();
    const isNewHigh = score > current.highScore;
    const next = {
      highScore: Math.max(current.highScore, score),
      bestAccuracy: won ? Math.max(current.bestAccuracy, accuracy) : current.bestAccuracy,
      gamesWon: current.gamesWon + (won ? 1 : 0),
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors in restricted environments
    }
    return { stats: next, isNewHigh };
  }

  // Synthesized Web Audio sound effects (zero external dependencies)
  const AudioFX = (() => {
    const MUTE_KEY = "g0390_biology_cell_muted_v1";
    let audioCtx = null;
    let muted = false;
    try {
      muted = window.localStorage.getItem(MUTE_KEY) === "1";
    } catch {
      muted = false;
    }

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
        try {
          window.localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
        } catch {
          // Ignore storage errors
        }
        return muted;
      },
      click: () => {
        playTone(540, 0.05, "sine", 0.07);
      },
      repair: () => {
        playTone(523.25, 0.12, "triangle", 0.14);
        setTimeout(() => playTone(659.25, 0.14, "triangle", 0.14), 70);
        setTimeout(() => playTone(783.99, 0.22, "sine", 0.16), 140);
      },
      pickup: () => {
        playTone(660, 0.09, "sine", 0.12);
        setTimeout(() => playTone(880, 0.14, "triangle", 0.13), 65);
      },
      dash: () => {
        playTone(320, 0.14, "triangle", 0.1, 620);
      },
      dwellStart: () => {
        playTone(440, 0.08, "sine", 0.08, 520);
      },
      dwellCancel: () => {
        playTone(320, 0.07, "sine", 0.06, 240);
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
    highScore: loadSavedStats().highScore,
    isNewHighScore: false,
    streak: 0,
    bestStreak: 0,
    correctHits: 0,
    wrongHits: 0,
    missedTargetIds: new Set(),
    integrity: 100,
    timeLeft: 90,
    elapsed: 0,
    shakeTime: 0,
    shakeMag: 0,
    redFlashTimer: 0,
    wrongAttemptsOnCurrent: 0,
    questionGraceTimer: 0,
    dwellOrgId: null,
    dwellTime: 0,
    ignoredOrganelles: new Set(),
    highlightedOrgId: null,
    studyMode: false,
    failureReason: "",
    repairQueue: [],
    promptQueue: [],
    repairIndex: 0,
    repairedIds: new Set(),
    revealedIds: new Set(),
    feedback: {
      text: "",
      color: "#38bdf8",
      timer: 0,
    },
    probe: {
      x: 110,
      y: 310,
      vx: 0,
      vy: 0,
      radius: 30,
      angle: 0,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      collisionCooldown: 0,
      trail: [],
    },
    organelles: [],
    pathogens: [],
    stressZones: [],
    atpPickups: [],
    atpSpawnTimer: 6.0,
    vesicles: [],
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

  function buildHazardsForLevel(levelNum) {
    const speedMult = levelNum >= 3 ? 1.25 : 1.0;
    state.pathogens = [
      {
        id: "p1",
        type: "sweeperH",
        baseY: 195,
        x: 340,
        y: 195,
        vx: 132 * speedMult,
        amp: 34,
        freq: 2.3,
        phase: 0,
        radius: 15,
        rot: 0,
      },
      {
        id: "p2",
        type: "sweeperH",
        baseY: 430,
        x: 680,
        y: 430,
        vx: -138 * speedMult,
        amp: 34,
        freq: 2.5,
        phase: Math.PI,
        radius: 15,
        rot: 0,
      },
      {
        id: "p3",
        type: "figure8",
        cx: 655,
        cy: 305,
        rx: 130,
        ry: 165,
        speed: 1.25 * speedMult,
        t: 0.4,
        x: 655,
        y: 305,
        radius: 14,
        rot: 0,
      },
      {
        id: "p4",
        type: "orbit",
        cx: 365,
        cy: 305,
        rx: 120,
        ry: 150,
        speed: -1.35 * speedMult,
        t: 2.1,
        x: 365,
        y: 305,
        radius: 14,
        rot: 0,
      },
    ];

    state.stressZones = [
      {
        x: 345,
        y: 245,
        radius: 62,
        cycleOffset: 0,
        idleDur: levelNum >= 3 ? 2.6 : 3.2,
        warnDur: 1.5,
        activeDur: 2.3,
        phase: "IDLE",
        progress: 0,
      },
      {
        x: 675,
        y: 375,
        radius: 62,
        cycleOffset: 3.5,
        idleDur: levelNum >= 3 ? 2.6 : 3.2,
        warnDur: 1.5,
        activeDur: 2.3,
        phase: "IDLE",
        progress: 0,
      },
    ];

    if (levelNum >= 3) {
      state.pathogens.push({
        id: "p5",
        type: "sweeperH",
        baseY: 310,
        x: 512,
        y: 310,
        vx: 165,
        amp: 68,
        freq: 2.9,
        phase: 1.2,
        radius: 16,
        rot: 0,
      });
      state.stressZones.push({
        x: 512,
        y: 168,
        radius: 54,
        cycleOffset: 1.8,
        idleDur: 2.6,
        warnDur: 1.5,
        activeDur: 2.2,
        phase: "IDLE",
        progress: 0,
      });
    }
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
    state.atpPickups = [];
    state.vesicles = [];
    state.atpSpawnTimer = levelNum === 1 ? 8.0 : 5.0;
    state.redFlashTimer = 0;
    state.wrongAttemptsOnCurrent = 0;
    state.questionGraceTimer = QUESTION_GRACE_SECONDS;
    state.dwellOrgId = null;
    state.dwellTime = 0;
    state.ignoredOrganelles.clear();
    state.failureReason = "";

    if (resetTotals) {
      state.score = 0;
      state.isNewHighScore = false;
      state.streak = 0;
      state.bestStreak = 0;
      state.correctHits = 0;
      state.wrongHits = 0;
      state.missedTargetIds.clear();
    }

    if (cfg.queue) {
      state.repairQueue = cfg.queue.slice();
    } else {
      const targetLen = cfg.repairCount || ORGANELLE_DEFS.length;
      const base = shuffleArray(ORGANELLE_DEFS.map((o) => o.id));
      while (base.length < targetLen) {
        const extra = shuffleArray(ORGANELLE_DEFS.map((o) => o.id));
        for (const id of extra) {
          if (base.length < targetLen && base[base.length - 1] !== id) {
            base.push(id);
          }
        }
      }
      state.repairQueue = base.slice(0, targetLen);
    }

    const usedPromptCount = {};
    state.promptQueue = state.repairQueue.map((orgId, idx) => {
      const def = ORGANELLE_DEFS.find((o) => o.id === orgId);
      if (!def || !def.prompts || !def.prompts.length) return "";
      if (levelNum === 1 && idx < def.prompts.length) return def.prompts[0];
      const count = usedPromptCount[orgId] || 0;
      usedPromptCount[orgId] = count + 1;
      const offset = (count + Math.floor(Math.random() * def.prompts.length)) % def.prompts.length;
      return def.prompts[offset];
    });

    state.probe.x = 110;
    state.probe.y = CELL_CENTER.y;
    state.probe.vx = 0;
    state.probe.vy = 0;
    state.probe.angle = 0;
    state.probe.invulnTimer = 0;
    state.probe.dashTimer = 0;
    state.probe.dashCooldown = 0;
    state.probe.collisionCooldown = 0;
    state.probe.trail = [];

    buildOrganelles();
    markOverlappingOrganellesIgnored();
    if (cfg.hazardsEnabled) {
      buildHazardsForLevel(levelNum);
    } else {
      state.pathogens = [];
      state.stressZones = [];
    }
    spawnAtpPickup();

    setFeedback(
      levelNum === 1
        ? "Tutorial Active: Pilot your probe to the organelle matching the question!"
        : levelNum === 2
        ? "Pathogen Surge! Watch out for viral spores and pulsing acid stress zones."
        : "Cellular Crisis! Faster pathogens and 3 stress zones active — stay sharp!",
      "#1f3b6d",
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

  function spawnVesicleCouriers(sourceOrg) {
    const golgi = getOrganelleById("golgi") || { x: CELL_CENTER.x, y: CELL_CENTER.y };
    const nucleus = getOrganelleById("nucleus") || { x: CELL_CENTER.x, y: CELL_CENTER.y };
    const targets = sourceOrg.id === "golgi"
      ? [
          { x: CELL_CENTER.x + CELL_RADIUS.rx - 28, y: CELL_CENTER.y - 80 },
          { x: CELL_CENTER.x + CELL_RADIUS.rx - 40, y: CELL_CENTER.y + 110 },
        ]
      : [golgi, nucleus];

    targets.forEach((dest, idx) => {
      state.vesicles.push({
        sx: sourceOrg.x,
        sy: sourceOrg.y,
        tx: dest.x,
        ty: dest.y,
        cx: (sourceOrg.x + dest.x) / 2 + (idx % 2 === 0 ? -36 : 36),
        cy: (sourceOrg.y + dest.y) / 2 - 42,
        t: 0,
        duration: 1.0 + idx * 0.2,
        color: sourceOrg.color,
      });
    });
  }

  function spawnAtpPickup() {
    if (state.atpPickups.length >= 2) return;
    for (let attempt = 0; attempt < 20; attempt++) {
      const a = Math.random() * Math.PI * 2;
      const dist = 0.25 + Math.random() * 0.58;
      const px = CELL_CENTER.x + Math.cos(a) * (CELL_RADIUS.rx - 70) * dist;
      const py = CELL_CENTER.y + Math.sin(a) * (CELL_RADIUS.ry - 65) * dist;
      const tooCloseToOrg = state.organelles.some(
        (org) => Math.hypot(px - org.x, py - org.y) < org.radius + 44
      );
      const tooCloseToProbe = Math.hypot(px - state.probe.x, py - state.probe.y) < 95;
      if (!tooCloseToOrg && !tooCloseToProbe) {
        state.atpPickups.push({
          x: px,
          y: py,
          radius: 17,
          bobPhase: Math.random() * Math.PI * 2,
          life: 15.0,
        });
        return;
      }
    }
  }

  function getCurrentTargetId() {
    return state.repairQueue[state.repairIndex] || null;
  }

  function getOrganelleById(id) {
    return state.organelles.find((o) => o.id === id) || null;
  }

  function markOverlappingOrganellesIgnored() {
    for (const org of state.organelles) {
      const dist = Math.hypot(state.probe.x - org.x, state.probe.y - org.y);
      if (dist <= org.radius + state.probe.radius + 6) {
        state.ignoredOrganelles.add(org.id);
      }
    }
  }

  function applyDamage(amount, reasonText, knockX = 0, knockY = 0) {
    state.integrity = Math.max(0, state.integrity - amount);
    state.streak = 0;
    state.shakeTime = 0.25;
    state.shakeMag = 7;
    state.probe.invulnTimer = PENALTY_INVULN_SECONDS;
    state.dwellOrgId = null;
    state.dwellTime = 0;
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

    const dx = state.probe.x - org.x;
    const dy = state.probe.y - org.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;

    // Ignore this organelle until the probe leaves it
    state.ignoredOrganelles.add(org.id);
    state.dwellOrgId = null;
    state.dwellTime = 0;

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

      org.flashColor = "#2d8a56";
      org.flashTimer = 0.65;
      spawnParticles(org.x, org.y, "#2d8a56", 26, 175);
      spawnVesicleCouriers(org);
      spawnFloatingText(org.x, org.y - org.radius - 8, `+${points} REPAIRED!`, "#1d6f42");
      if (state.streak >= 3) {
        spawnFloatingText(org.x, org.y - org.radius - 30, `STREAK x${state.streak}!`, "#9a5b08");
      }
      setFeedback(`${org.name} stabilized! (${org.shortRole})`, "#1d6f42", 3.2);
      AudioFX.repair();

      state.repairIndex += 1;
      state.wrongAttemptsOnCurrent = 0;
      if (state.repairIndex >= state.repairQueue.length) {
        const timeBonus = cfg.duration !== null ? Math.round(state.timeLeft * 10) : 0;
        state.score += timeBonus;
        const totalHits = state.correctHits + state.wrongHits;
        const acc = totalHits > 0 ? Math.round((state.correctHits / totalHits) * 100) : 100;
        const isFinalWin = state.level >= 3;
        const saved = saveRunStats(state.score, acc, isFinalWin);
        state.highScore = saved.stats.highScore;
        if (saved.isNewHigh) state.isNewHighScore = true;
        AudioFX.levelWin();
        if (!isFinalWin) {
          state.screen = STATES.LEVEL_COMPLETE;
        } else {
          state.screen = STATES.VICTORY;
        }
      } else {
        // Ignore picks for 1.5s after loading the next question and ignore any overlapped organelle until exit
        state.questionGraceTimer = QUESTION_GRACE_SECONDS;
        markOverlappingOrganellesIgnored();
      }
    } else {
      // Wrong organelle pick: push probe outside, apply 5% penalty, and grant 1s invulnerability
      const minDist = org.radius + state.probe.radius + 8;
      state.probe.x = org.x + nx * minDist;
      state.probe.y = org.y + ny * minDist;

      const targetOrg = getOrganelleById(targetId);
      const roleText = org.shortRole.charAt(0).toLowerCase() + org.shortRole.slice(1);
      state.wrongHits += 1;
      state.wrongAttemptsOnCurrent += 1;
      state.missedTargetIds.add(targetId);
      state.redFlashTimer = 0.45;
      state.revealedIds.add(org.id);
      org.flashColor = "#c93b4b";
      org.flashTimer = 0.55;
      spawnParticles(org.x, org.y, "#c93b4b", 16, 130);
      spawnFloatingText(org.x, org.y - org.radius - 8, `-${cfg.wrongPenalty}% WRONG`, "#c93b4b");
      setFeedback(
        `${org.name} — ${roleText}. Correct: ${targetOrg ? targetOrg.name : ""}.`,
        "#c93b4b",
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

    if (state.probe.dashTimer > 0) state.probe.dashTimer = Math.max(0, state.probe.dashTimer - dt);
    if (state.probe.dashCooldown > 0) state.probe.dashCooldown = Math.max(0, state.probe.dashCooldown - dt);

    const isDashing = state.probe.dashTimer > 0;
    const accel = isDashing ? 2400 : 1350;
    const drag = isDashing ? 3.2 : 5.4;
    state.probe.vx += ax * accel * dt;
    state.probe.vy += ay * accel * dt;
    state.probe.vx -= state.probe.vx * drag * dt;
    state.probe.vy -= state.probe.vy * drag * dt;

    const maxSpeed = isDashing ? 560 : 305;
    const speed = Math.hypot(state.probe.vx, state.probe.vy);
    if (speed > maxSpeed) {
      state.probe.vx = (state.probe.vx / speed) * maxSpeed;
      state.probe.vy = (state.probe.vy / speed) * maxSpeed;
    }

    state.probe.x += state.probe.vx * dt;
    state.probe.y += state.probe.vy * dt;

    if (speed > 18) {
      const targetAngle = Math.atan2(state.probe.vy, state.probe.vx);
      const diff = Math.atan2(
        Math.sin(targetAngle - state.probe.angle),
        Math.cos(targetAngle - state.probe.angle)
      );
      state.probe.angle += diff * Math.min(1, dt * 14);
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

    if (state.probe.invulnTimer > 0) state.probe.invulnTimer = Math.max(0, state.probe.invulnTimer - dt);
    if (state.questionGraceTimer > 0) state.questionGraceTimer = Math.max(0, state.questionGraceTimer - dt);

    // ATP energy pickup spawning and collection
    state.atpSpawnTimer -= dt;
    if (state.atpSpawnTimer <= 0) {
      spawnAtpPickup();
      state.atpSpawnTimer = state.level === 1 ? 11.0 : 8.5;
    }
    for (let i = state.atpPickups.length - 1; i >= 0; i--) {
      const atp = state.atpPickups[i];
      atp.bobPhase += dt * 3.2;
      atp.life -= dt;
      if (atp.life <= 0) {
        state.atpPickups.splice(i, 1);
        continue;
      }
      if (Math.hypot(state.probe.x - atp.x, state.probe.y - atp.y) <= atp.radius + state.probe.radius) {
        state.integrity = Math.min(100, state.integrity + 5);
        state.score += 40;
        spawnParticles(atp.x, atp.y, "#e67e36", 14, 130);
        spawnFloatingText(atp.x, atp.y - 16, "+5% ATP  +40", "#9a5b08");
        AudioFX.pickup();
        state.atpPickups.splice(i, 1);
      }
    }

    // Organelle animations, exit tracking for ignored organelles, and 0.5s dwell answer detection
    let activeDwellOrg = null;
    for (const org of state.organelles) {
      org.pulsePhase += dt * 2.5;
      if (org.flashTimer > 0) org.flashTimer -= dt;

      const dist = Math.hypot(state.probe.x - org.x, state.probe.y - org.y);
      const exitThreshold = org.radius + state.probe.radius + 6;
      if (dist > exitThreshold) {
        state.ignoredOrganelles.delete(org.id);
      }

      if (
        !activeDwellOrg &&
        state.questionGraceTimer <= 0 &&
        state.probe.invulnTimer <= 0 &&
        !state.ignoredOrganelles.has(org.id) &&
        dist <= org.radius + state.probe.radius
      ) {
        activeDwellOrg = org;
      }
    }

    if (activeDwellOrg) {
      if (state.dwellOrgId === activeDwellOrg.id) {
        state.dwellTime += dt;
      } else {
        state.dwellOrgId = activeDwellOrg.id;
        state.dwellTime = dt;
        AudioFX.dwellStart();
      }

      if (state.dwellTime >= DWELL_REQUIRED_SECONDS) {
        handleOrganelleCollision(activeDwellOrg);
        if (state.screen !== STATES.PLAYING) return;
      }
    } else {
      if (state.dwellOrgId && state.dwellTime > 0.08) {
        AudioFX.dwellCancel();
      }
      state.dwellOrgId = null;
      state.dwellTime = 0;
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
            spawnParticles(state.probe.x, state.probe.y, "#c93b4b", 18, 160);
            spawnFloatingText(state.probe.x, state.probe.y - 20, "-15% PATHOGEN", "#c93b4b");
            setFeedback("Pathogen collision! Steer around viral spores while answering.", "#c93b4b", 2.5);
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
            spawnParticles(state.probe.x, state.probe.y, "#c77b18", 16, 150);
            spawnFloatingText(state.probe.x, state.probe.y - 20, "-15% ACID SURGE", "#c77b18");
            setFeedback("Oxidative stress surge! Wait for warning rings to clear before crossing.", "#c77b18", 2.5);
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

    for (let i = state.vesicles.length - 1; i >= 0; i--) {
      const v = state.vesicles[i];
      v.t += dt / v.duration;
      if (v.t >= 1) {
        state.vesicles.splice(i, 1);
      }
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
    // Warm off-white background (#f6f2ea)
    ctx.fillStyle = "#f6f2ea";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // Subtle textbook diagram grid
    ctx.strokeStyle = "rgba(27, 42, 74, 0.045)";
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

    // Pink cell membrane with warm peach interior (flat, no neon glow)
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
    ctx.fillStyle = "#fde4cf";
    ctx.fill();

    // Pink plasma membrane border (pulses when cell health <= 30%)
    const lowHealth = state.integrity <= 30;
    const lowPulse = lowHealth ? 0.5 + 0.5 * Math.sin(state.elapsed * 7) : 0;
    ctx.lineWidth = lowHealth ? 14 + lowPulse * 4 : 14;
    ctx.strokeStyle = lowHealth ? `rgba(201, 59, 75, ${0.28 + lowPulse * 0.2})` : "#f3b5c4";
    ctx.stroke();
    ctx.lineWidth = lowHealth ? 4.5 + lowPulse * 1.5 : 4;
    ctx.strokeStyle = lowHealth ? "#c93b4b" : "#d45c7d";
    ctx.stroke();
    ctx.restore();

    // Subtle cytoskeleton microtubule filaments inside the peach cytoplasm
    ctx.save();
    ctx.strokeStyle = "rgba(212, 92, 125, 0.16)";
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const ctrlA = a + 0.18;
      const sx = CELL_CENTER.x + Math.cos(a) * 52;
      const sy = CELL_CENTER.y + Math.sin(a) * 44;
      const cx = CELL_CENTER.x + Math.cos(ctrlA) * (CELL_RADIUS.rx * 0.52);
      const cy = CELL_CENTER.y + Math.sin(ctrlA) * (CELL_RADIUS.ry * 0.52);
      const ex = CELL_CENTER.x + Math.cos(a) * (CELL_RADIUS.rx - 22);
      const ey = CELL_CENTER.y + Math.sin(a) * (CELL_RADIUS.ry - 22);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(cx, cy, ex, ey);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle cytoplasmic particles
    for (const m of state.ambientMotes) {
      ctx.fillStyle = `rgba(212, 92, 125, ${Math.min(0.22, m.alpha)})`;
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawStressZones() {
    for (const z of state.stressZones) {
      if (z.phase === "IDLE") {
        ctx.save();
        ctx.strokeStyle = "rgba(27, 42, 74, 0.2)";
        ctx.setLineDash([5, 6]);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (z.phase === "WARN") {
        ctx.save();
        ctx.fillStyle = `rgba(217, 130, 24, ${0.14 + Math.sin(state.elapsed * 18) * 0.05})`;
        ctx.strokeStyle = "#c77b18";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "rgba(199, 123, 24, 0.9)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - z.progress));
        ctx.stroke();

        ctx.fillStyle = "#c77b18";
        ctx.beginPath();
        ctx.arc(z.x, z.y - 16, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "800 14px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", z.x, z.y - 11);

        ctx.fillStyle = "#1b2a4a";
        ctx.font = "bold 14px Inter, sans-serif";
        ctx.fillText("SURGE SOON", z.x, z.y + 12);
        ctx.restore();
      } else {
        ctx.save();
        ctx.fillStyle = "rgba(201, 59, 75, 0.28)";
        ctx.strokeStyle = "#c93b4b";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = "#9a2c38";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(z.x, z.y, z.radius + 5, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - z.progress));
        ctx.stroke();

        ctx.fillStyle = "#1b2a4a";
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
      ctx.fillStyle = "#8b6bb7";
      ctx.strokeStyle = "#5b3e88";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, org.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nucleolus
      ctx.fillStyle = "#5b3e88";
      ctx.beginPath();
      ctx.arc(-6, -4, 15, 0, Math.PI * 2);
      ctx.fill();

      // Chromatin strands
      ctx.strokeStyle = "#dfd3f2";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(4, 6, 18, 0.3, 2.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-4, 2, 24, 3.4, 5.4);
      ctx.stroke();
    } else if (org.id === "mitochondria") {
      ctx.rotate(-0.32);
      ctx.fillStyle = "#e67e36";
      ctx.strokeStyle = "#a84f14";
      ctx.lineWidth = 3.2;
      drawRoundedRect(-36, -20, 72, 40, 20);
      ctx.fill();
      ctx.stroke();

      // Inner cristae folds
      ctx.strokeStyle = "#fff0e2";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-24, 0);
      ctx.lineTo(-15, -10);
      ctx.lineTo(-6, 10);
      ctx.lineTo(2, -10);
      ctx.lineTo(10, 10);
      ctx.lineTo(19, -10);
      ctx.lineTo(26, 0);
      ctx.stroke();
    } else if (org.id === "er") {
      ctx.fillStyle = "#2a9d8f";
      ctx.strokeStyle = "#1b6960";
      ctx.lineWidth = 2.8;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.ellipse(0, i * 10, 34 - Math.abs(i) * 4, 6.5, 0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Studded ribosomes on rough ER
      ctx.fillStyle = "#d8f3ee";
      [[-20, -10], [16, -10], [-14, 10], [22, 2], [0, -20]].forEach(([rx, ry]) => {
        ctx.beginPath();
        ctx.arc(rx, ry, 2.6, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (org.id === "ribosome") {
      const clusters = [
        [-13, -8],
        [14, -4],
        [-2, 15],
      ];
      clusters.forEach(([cx, cy]) => {
        // Large subunit
        ctx.fillStyle = "#3b82c4";
        ctx.strokeStyle = "#1f558a";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 3, 13, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Small subunit
        ctx.fillStyle = "#7cb7e8";
        ctx.strokeStyle = "#1f558a";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 6, 9.5, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (org.id === "golgi") {
      ctx.strokeStyle = "#2c6a38";
      ctx.fillStyle = "#4c9f5b";
      ctx.lineWidth = 2.8;
      [-15, -5, 5, 15].forEach((gy, idx) => {
        const w = 30 - Math.abs(idx - 1.5) * 3;
        ctx.beginPath();
        ctx.ellipse(0, gy, w, 5.5, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      // Budding transport vesicles
      ctx.fillStyle = "#7bc488";
      ctx.strokeStyle = "#2c6a38";
      ctx.lineWidth = 1.8;
      [[-33, -8], [34, 4], [28, -18]].forEach(([vx, vy]) => {
        ctx.beginPath();
        ctx.arc(vx, vy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (org.id === "lysosome") {
      ctx.fillStyle = "#d95384";
      ctx.strokeStyle = "#9a2c56";
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, org.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Digestive enzyme granules
      ctx.fillStyle = "#ffe3ed";
      [[-11, -9], [10, -11], [-12, 10], [11, 9], [0, 0], [0, -16]].forEach(([ex, ey]) => {
        ctx.beginPath();
        ctx.arc(ex, ey, 3.8, 0, Math.PI * 2);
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

      // Pulse highlight on correct organelle after a wrong answer (flat crisp rings)
      if (isPulsingCorrect) {
        const wave = (state.elapsed * 1.6) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(45, 138, 86, ${0.95 * (1 - wave)})`;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(org.x, org.y, org.radius + 6 + wave * 20, 0, Math.PI * 2);
        ctx.stroke();

        const glowPulse = 0.5 + 0.5 * Math.sin(state.elapsed * 6.5);
        ctx.strokeStyle = `rgba(199, 123, 24, ${0.55 + glowPulse * 0.45})`;
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.arc(org.x, org.y, org.radius + 7 + glowPulse * 5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (isTutorialFirstTarget) {
        // Tutorial step 1 gentle beacon ring
        const pulse = 1 + Math.sin(org.pulsePhase * 1.8) * 0.1;
        ctx.save();
        ctx.strokeStyle = "#c77b18";
        ctx.lineWidth = 2.8;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.arc(org.x, org.y, (org.radius + 12) * pulse, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const idleBreath = 1 + Math.sin(org.pulsePhase) * 0.025;
      const shapeScale = isPulsingCorrect
        ? 1 + Math.sin(state.elapsed * 6.5) * 0.08
        : idleBreath;
      drawOrganelleShape(org, shapeScale);

      // Highlight pointer ring from interactive Field Guide
      if (
        state.highlightedOrgId === org.id &&
        (cfg.showLabels || state.studyMode || state.revealedIds.has(org.id))
      ) {
        ctx.save();
        ctx.strokeStyle = "#1f3b6d";
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(org.x, org.y, org.radius + 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Filling ring during 0.5s dwell inside an eligible organelle
      if (state.screen === STATES.PLAYING && state.dwellOrgId === org.id && state.dwellTime > 0) {
        const dwellPct = Math.max(0, Math.min(1, state.dwellTime / DWELL_REQUIRED_SECONDS));
        const ringRadius = org.radius + 11;
        ctx.save();
        ctx.strokeStyle = "rgba(27, 42, 74, 0.18)";
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(org.x, org.y, ringRadius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = dwellPct >= 0.7 ? "#2d8a56" : "#1f3b6d";
        ctx.lineWidth = 6;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(org.x, org.y, ringRadius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dwellPct);
        ctx.stroke();
        ctx.restore();
      }

      // Flash ring & tint on repair or wrong hit
      if (org.flashTimer > 0) {
        ctx.save();
        const alpha = Math.min(1, org.flashTimer * 2);
        if (org.flashColor === "#c93b4b") {
          ctx.fillStyle = `rgba(201, 59, 75, ${0.32 * alpha})`;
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
        ctx.fillStyle = "#2d8a56";
        ctx.beginPath();
        ctx.arc(org.x + org.radius - 4, org.y - org.radius + 4, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(org.x + org.radius - 9, org.y - org.radius + 4);
        ctx.lineTo(org.x + org.radius - 5, org.y - org.radius + 8);
        ctx.lineTo(org.x + org.radius + 2, org.y - org.radius + 0);
        ctx.stroke();
        ctx.restore();
      }

      // Organelle name pill (14px+ dark navy text)
      if (cfg.showLabels || state.studyMode || state.revealedIds.has(org.id)) {
        ctx.save();
        ctx.font = "700 14px Inter, sans-serif";
        const labelW = ctx.measureText(org.name).width + 18;
        const ly = org.y + org.radius + 17;
        ctx.fillStyle = "#fffdf9";
        ctx.strokeStyle = isRepaired ? "#2d8a56" : "#c8beae";
        ctx.lineWidth = 1.5;
        drawRoundedRect(org.x - labelW / 2, ly - 13, labelW, 24, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isRepaired ? "#1d6f42" : "#1b2a4a";
        ctx.textAlign = "center";
        ctx.fillText(org.name, org.x, ly + 4);

        if (state.screen === STATES.PLAYING && state.level === 1) {
          const probeDist = Math.hypot(state.probe.x - org.x, state.probe.y - org.y);
          if (probeDist <= org.radius + state.probe.radius + 40) {
            ctx.font = "600 14px Inter, sans-serif";
            const roleW = ctx.measureText(org.shortRole).width + 16;
            const ry = org.y > 460 ? org.y - org.radius - 18 : ly + 28;
            ctx.fillStyle = "#efe8dc";
            ctx.strokeStyle = "#c8beae";
            ctx.lineWidth = 1.2;
            drawRoundedRect(org.x - roleW / 2, ry - 12, roleW, 22, 6);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = "#4b5d82";
            ctx.fillText(org.shortRole, org.x, ry + 4);
          }
        }
        ctx.restore();
      }
    }
  }

  function drawAtpPickups() {
    for (const atp of state.atpPickups) {
      const by = atp.y + Math.sin(atp.bobPhase) * 4;
      const alpha = atp.life < 2.5 ? Math.max(0.25, atp.life / 2.5) : 1;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#f6c453";
      ctx.strokeStyle = "#9a5b08";
      ctx.lineWidth = 2.4;
      drawRoundedRect(atp.x - 22, by - 13, 44, 26, 13);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("ATP", atp.x, by + 5);
      ctx.restore();
    }
  }

  function drawPathogens() {
    // Subtle patrol lane guides
    ctx.save();
    ctx.strokeStyle = "rgba(201, 59, 75, 0.16)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 7]);
    for (const p of state.pathogens) {
      if (p.type === "sweeperH") {
        ctx.beginPath();
        ctx.moveTo(170, p.baseY);
        ctx.lineTo(854, p.baseY);
        ctx.stroke();
      } else if (p.type === "orbit") {
        ctx.beginPath();
        ctx.ellipse(p.cx, p.cy, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();

    for (const p of state.pathogens) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      // Viral spikes
      ctx.strokeStyle = "#8a2230";
      ctx.lineWidth = 2.4;
      const spikes = 8;
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * (p.radius - 3), Math.sin(a) * (p.radius - 3));
        ctx.lineTo(Math.cos(a) * (p.radius + 5), Math.sin(a) * (p.radius + 5));
        ctx.stroke();
      }

      // Flat core body
      ctx.fillStyle = "#c93b4b";
      ctx.strokeStyle = "#7a1c28";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius - 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#7a1c28";
      ctx.beginPath();
      ctx.arc(-3, -2, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    }
  }

  function drawProbe() {
    const r = state.probe.radius;

    // Flat fading trail (no neon glow)
    ctx.save();
    for (const t of state.probe.trail) {
      const ratio = Math.max(0, t.life / (t.maxLife || 0.42));
      ctx.fillStyle = `rgba(31, 59, 109, ${ratio * 0.24})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y, r * (0.35 + ratio * 0.45), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const blinkSkip =
      state.probe.invulnTimer > 0 && Math.floor(state.elapsed * 16) % 2 === 0;

    ctx.save();
    ctx.translate(state.probe.x, state.probe.y);

    if (state.screen === STATES.PLAYING && state.questionGraceTimer > 0) {
      const gracePct = Math.min(1, state.questionGraceTimer / QUESTION_GRACE_SECONDS);
      ctx.strokeStyle = "rgba(199, 123, 24, 0.72)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * gracePct);
      ctx.stroke();
    }

    if (state.screen === STATES.PLAYING && state.probe.dashCooldown > 0) {
      const dashReadyPct = 1 - Math.min(1, state.probe.dashCooldown / 2.2);
      ctx.strokeStyle = "rgba(42, 157, 143, 0.55)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dashReadyPct);
      ctx.stroke();
    }

    ctx.rotate(state.probe.angle);

    if (state.probe.invulnTimer > 0) {
      ctx.strokeStyle = "rgba(31, 59, 109, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (!blinkSkip) {
      // Flat thruster tail
      const flameBoost = state.probe.dashTimer > 0 ? 12 : 0;
      ctx.fillStyle = state.probe.dashTimer > 0 ? "#2a9d8f" : "#e67e36";
      ctx.beginPath();
      ctx.moveTo(-r + 4, -10);
      ctx.lineTo(-r - 16 - flameBoost - Math.random() * 6, 0);
      ctx.lineTo(-r + 4, 10);
      ctx.closePath();
      ctx.fill();

      // Your probe chassis (2x scaled, flat navy & crisp white)
      ctx.fillStyle = "#fffdf9";
      ctx.strokeStyle = "#1b2a4a";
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
      ctx.fillStyle = "#2a9d8f";
      ctx.beginPath();
      ctx.arc(4, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawVesicles() {
    for (const v of state.vesicles) {
      const inv = 1 - v.t;
      const vx = inv * inv * v.sx + 2 * inv * v.t * v.cx + v.t * v.t * v.tx;
      const vy = inv * inv * v.sy + 2 * inv * v.t * v.cy + v.t * v.t * v.ty;
      ctx.save();
      ctx.globalAlpha = Math.sin(v.t * Math.PI);
      ctx.fillStyle = v.color;
      ctx.strokeStyle = "#1b2a4a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(vx, vy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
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
      ctx.font = "bold 15px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fffdf9";
      ctx.fillText(f.text, f.x + 1, f.y + 1);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }
  }

  function syncUI() {
    const cfg = LEVEL_CONFIGS[state.level];
    const totalRepairs = state.repairQueue.length || (cfg.queue ? cfg.queue.length : ORGANELLE_DEFS.length);
    const healthPct = Math.max(0, Math.min(100, Math.round(state.integrity)));

    hudLevel.textContent = cfg.title;
    hudScore.textContent = String(state.score);
    hudRepairs.textContent = `${state.repairIndex} / ${totalRepairs}`;
    hudStreak.textContent = `x${state.streak}`;
    hudBestScore.textContent = String(Math.max(state.highScore, state.score));
    hudHealthText.textContent = `${healthPct}%`;
    hudHealthText.classList.toggle("warn", healthPct <= 30);
    hudHealthBar.style.width = `${healthPct}%`;
    hudHealthBar.style.backgroundColor =
      healthPct > 55 ? "#2d8a56" : healthPct > 28 ? "#c77b18" : "#c93b4b";

    if (cfg.duration !== null) {
      const mins = Math.floor(state.timeLeft / 60);
      const secs = Math.floor(state.timeLeft % 60);
      hudTimer.textContent = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
      hudTimer.classList.toggle("warn", state.timeLeft <= 15);
      hudTimerCell.classList.remove("hidden");
    } else {
      hudTimerCell.classList.add("hidden");
    }

    const targetId = getCurrentTargetId();
    const targetOrg = targetId ? getOrganelleById(targetId) : null;

    if (state.screen === STATES.PLAYING && targetOrg) {
      const activePrompt = state.promptQueue[state.repairIndex] || targetOrg.prompts[0];
      hudQuestionTag.textContent = "QUESTION";
      hudQuestionText.textContent = activePrompt;

      if (state.feedback.timer > 0) {
        hudFeedback.textContent = state.feedback.text;
        hudFeedback.style.color = state.feedback.color;
      } else if (state.level === 1 && state.repairIndex < 2) {
        hudFeedback.textContent = `Tutorial Hint: ${targetOrg.tutorialHint}`;
        hudFeedback.style.color = "#9a5b08";
      } else {
        hudFeedback.textContent =
          state.level === 2
            ? "Labels hidden in Level 2 — rely on organelle shape & function (or check Field Guide)."
            : "Pilot your probe into the matching organelle to repair it.";
        hudFeedback.style.color = "#4b5d82";
      }
    } else if (state.screen === STATES.MENU) {
      hudQuestionTag.textContent = "GET READY";
      hudQuestionText.textContent = "Steer your probe into the right part of the cell. Wrong picks hurt cell health.";
      hudFeedback.textContent = "Click Start below to begin Level 1.";
      hudFeedback.style.color = "#4b5d82";
    } else if (state.screen === STATES.PAUSED) {
      hudQuestionTag.textContent = "PAUSED";
      hudQuestionText.textContent = "Game paused. Press P or click Resume to continue.";
      hudFeedback.textContent = "Timers and cell hazards are frozen while paused.";
      hudFeedback.style.color = "#4b5d82";
    } else if (state.screen === STATES.LEVEL_COMPLETE) {
      const nextLvl = LEVEL_CONFIGS[state.level + 1];
      hudQuestionTag.textContent = "LEVEL COMPLETE";
      hudQuestionText.textContent = `Level ${state.level} stabilized! Ready for ${nextLvl ? nextLvl.title : "next level"}.`;
      hudFeedback.textContent = `Click Start Level ${state.level + 1} to continue.`;
      hudFeedback.style.color = "#1d6f42";
    } else if (state.screen === STATES.VICTORY) {
      hudQuestionTag.textContent = "MISSION COMPLETE";
      hudQuestionText.textContent = "Virtual cell repaired! Cellular homeostasis restored.";
      hudFeedback.textContent = "Click Play Again or press R to restart.";
      hudFeedback.style.color = "#1d6f42";
    } else if (state.screen === STATES.GAME_OVER) {
      hudQuestionTag.textContent = "MISSION FAILED";
      hudQuestionText.textContent = state.failureReason || "Cell health dropped to 0%.";
      hudFeedback.textContent = "Choose Retry or Restart from Level 1.";
      hudFeedback.style.color = "#c93b4b";
    }
  }

  function drawOverlayButton(id, label, x, y, w, h, primary = true) {
    activeOverlayButtons.push({ id, x, y, w, h });
    ctx.save();
    ctx.fillStyle = primary ? "#1f3b6d" : "#efe8dc";
    ctx.strokeStyle = primary ? "#1b2a4a" : "#c8beae";
    ctx.lineWidth = 2;
    drawRoundedRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = primary ? "#ffffff" : "#1b2a4a";
    ctx.font = "700 15px Inter, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + w / 2, y + h / 2 + 5);
    ctx.restore();
  }

  function drawOverlays() {
    activeOverlayButtons = [];
    if (state.screen === STATES.PLAYING) return;

    ctx.save();
    ctx.fillStyle = "rgba(27, 42, 74, 0.35)";
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const cardW = 620;
    const cardH = 340;
    const cx = (LOGICAL_WIDTH - cardW) / 2;
    const cy = (LOGICAL_HEIGHT - cardH) / 2;

    ctx.fillStyle = "#fffdf9";
    ctx.strokeStyle = "#d8cebe";
    ctx.lineWidth = 2.5;
    drawRoundedRect(cx, cy, cardW, cardH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = "center";

    if (state.screen === STATES.MENU) {
      ctx.fillStyle = "#1f3b6d";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText("LEVEL 1 — CELL REPAIR", LOGICAL_WIDTH / 2, cy + 52);

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "800 32px Inter, sans-serif";
      ctx.fillText("Biology Cell", LOGICAL_WIDTH / 2, cy + 96);

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "600 17px Inter, sans-serif";
      ctx.fillText("Steer your probe into the right part of the cell.", LOGICAL_WIDTH / 2, cy + 148);
      ctx.fillStyle = "#c93b4b";
      ctx.font = "700 16px Inter, sans-serif";
      ctx.fillText("Wrong picks hurt cell health.", LOGICAL_WIDTH / 2, cy + 180);

      ctx.fillStyle = "#4b5d82";
      ctx.font = "500 14px Inter, sans-serif";
      ctx.fillText("Move with WASD, Arrow Keys, or Click & Hold.", LOGICAL_WIDTH / 2, cy + 218);

      drawOverlayButton("start_game", "Start", LOGICAL_WIDTH / 2 - 220, cy + 256, 150, 46, true);
      drawOverlayButton("start_lvl_2", "Level 2", LOGICAL_WIDTH / 2 - 55, cy + 256, 130, 46, false);
      drawOverlayButton("start_lvl_3", "Level 3", LOGICAL_WIDTH / 2 + 90, cy + 256, 130, 46, false);
    } else if (state.screen === STATES.PAUSED) {
      ctx.fillStyle = "#1f3b6d";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText("SIMULATION PAUSED", LOGICAL_WIDTH / 2, cy + 56);

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "800 30px Inter, sans-serif";
      ctx.fillText("Take a Breather", LOGICAL_WIDTH / 2, cy + 98);

      ctx.fillStyle = "#4b5d82";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.fillText(`Level ${state.level}   |   Score: ${state.score}   |   Cell Health: ${Math.round(state.integrity)}%`, LOGICAL_WIDTH / 2, cy + 154);
      ctx.fillText("Press P or Escape anytime to pause or resume.", LOGICAL_WIDTH / 2, cy + 188);

      drawOverlayButton("resume_game", "Resume (P)", LOGICAL_WIDTH / 2 - 205, cy + 254, 190, 46, true);
      drawOverlayButton("play_again", "Restart Level 1", LOGICAL_WIDTH / 2 + 15, cy + 254, 190, 46, false);
    } else if (state.screen === STATES.LEVEL_COMPLETE) {
      const nextNum = state.level + 1;
      const nextCfg = LEVEL_CONFIGS[nextNum];
      ctx.fillStyle = "#2d8a56";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText(`LEVEL ${state.level} COMPLETE`, LOGICAL_WIDTH / 2, cy + 48);

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "800 28px Inter, sans-serif";
      ctx.fillText(`Level ${state.level} Stabilized!`, LOGICAL_WIDTH / 2, cy + 88);

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.fillText(`Current Score: ${state.score}   |   Cell Health: ${Math.round(state.integrity)}%`, LOGICAL_WIDTH / 2, cy + 135);
      ctx.fillText(`Next up: ${nextCfg ? nextCfg.title : `Level ${nextNum}`}`, LOGICAL_WIDTH / 2, cy + 174);
      ctx.fillStyle = "#9a5b08";
      ctx.font = "500 14px Inter, sans-serif";
      ctx.fillText(nextCfg ? nextCfg.subtitle : "Keep dodging hazards and repairing organelles!", LOGICAL_WIDTH / 2, cy + 210);

      drawOverlayButton("next_level", `Start Level ${nextNum} (Enter)`, LOGICAL_WIDTH / 2 - 115, cy + 264, 230, 46, true);
    } else if (state.screen === STATES.VICTORY) {
      const totalHits = state.correctHits + state.wrongHits;
      const accuracy = totalHits > 0 ? Math.round((state.correctHits / totalHits) * 100) : 100;
      const grade =
        accuracy >= 95 && state.integrity >= 85
          ? "S"
          : accuracy >= 85 && state.integrity >= 65
          ? "A"
          : accuracy >= 70
          ? "B"
          : "C";

      ctx.fillStyle = "#2d8a56";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText("CELLULAR HOMEOSTASIS RESTORED", LOGICAL_WIDTH / 2, cy + 48);

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "800 30px Inter, sans-serif";
      ctx.fillText("Virtual Cell Repaired!", LOGICAL_WIDTH / 2, cy + 90);

      // Grade badge
      ctx.save();
      ctx.fillStyle = grade === "S" ? "#f6c453" : grade === "A" ? "#4c9f5b" : "#3b82c4";
      ctx.strokeStyle = "#1b2a4a";
      ctx.lineWidth = 2;
      drawRoundedRect(cx + cardW - 84, cy + 28, 56, 56, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = grade === "S" ? "#1b2a4a" : "#ffffff";
      ctx.font = "800 28px Inter, sans-serif";
      ctx.fillText(grade, cx + cardW - 56, cy + 66);
      ctx.restore();

      const missedNames = Array.from(state.missedTargetIds)
        .map((id) => getOrganelleById(id)?.name)
        .filter(Boolean);
      const reviewLine =
        missedNames.length > 0
          ? `Review next time: ${missedNames.join(", ")}`
          : "Zero missed organelles — mastery achieved!";

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "600 16px Inter, sans-serif";
      ctx.fillText(
        state.isNewHighScore ? `Final Score: ${state.score} (NEW HIGH SCORE!)` : `Final Score: ${state.score}   |   Best: ${state.highScore}`,
        LOGICAL_WIDTH / 2,
        cy + 138
      );
      ctx.fillText(`Accuracy: ${accuracy}%   |   Best Streak: x${state.bestStreak}   |   Health: ${Math.round(state.integrity)}%`, LOGICAL_WIDTH / 2, cy + 170);
      ctx.fillStyle = missedNames.length > 0 ? "#9a5b08" : "#2d8a56";
      ctx.font = "600 14px Inter, sans-serif";
      ctx.fillText(reviewLine, LOGICAL_WIDTH / 2, cy + 206, cardW - 48);

      drawOverlayButton("play_again", "Play Again (Enter)", LOGICAL_WIDTH / 2 - 115, cy + 258, 230, 46, true);
    } else if (state.screen === STATES.GAME_OVER) {
      const missedNames = Array.from(state.missedTargetIds)
        .map((id) => getOrganelleById(id)?.name)
        .filter(Boolean);

      ctx.fillStyle = "#c93b4b";
      ctx.font = "800 14px Inter, sans-serif";
      ctx.fillText("CELLULAR FAILURE", LOGICAL_WIDTH / 2, cy + 48);

      ctx.fillStyle = "#1b2a4a";
      ctx.font = "800 30px Inter, sans-serif";
      ctx.fillText("Mission Failed", LOGICAL_WIDTH / 2, cy + 90);

      ctx.fillStyle = "#c93b4b";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.fillText(state.failureReason || "Cell health dropped to 0%.", LOGICAL_WIDTH / 2, cy + 140, cardW - 48);

      ctx.fillStyle = "#4b5d82";
      ctx.font = "600 15px Inter, sans-serif";
      ctx.fillText(`Reached Level ${state.level}   |   Final Score: ${state.score}`, LOGICAL_WIDTH / 2, cy + 176);
      if (missedNames.length > 0) {
        ctx.fillStyle = "#9a5b08";
        ctx.font = "600 14px Inter, sans-serif";
        ctx.fillText(`Review organelles: ${missedNames.join(", ")}`, LOGICAL_WIDTH / 2, cy + 210, cardW - 48);
      }

      drawOverlayButton("retry_level", `Retry Level ${state.level}`, LOGICAL_WIDTH / 2 - 220, cy + 258, 200, 46, true);
      drawOverlayButton("play_again", "Restart from Level 1", LOGICAL_WIDTH / 2 + 20, cy + 258, 200, 46, false);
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
    drawVesicles();
    drawAtpPickups();
    if (LEVEL_CONFIGS[state.level].hazardsEnabled) {
      drawPathogens();
    }
    if (state.screen === STATES.PLAYING && pointer.active) {
      ctx.save();
      ctx.strokeStyle = "rgba(31, 59, 109, 0.35)";
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(state.probe.x, state.probe.y);
      ctx.lineTo(pointer.x, pointer.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(31, 59, 109, 0.25)";
      ctx.beginPath();
      ctx.arc(pointer.x, pointer.y, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    drawProbe();
    drawParticlesAndTexts();
    ctx.restore();

    if (state.redFlashTimer > 0) {
      ctx.save();
      ctx.fillStyle = `rgba(201, 59, 75, ${Math.min(0.28, state.redFlashTimer * 0.64)})`;
      ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      ctx.restore();
    }

    syncUI();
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
    AudioFX.click();
    if (id === "start_game" || id === "play_again") {
      startLevel(1, true);
    } else if (id === "start_lvl_2") {
      startLevel(2, true);
    } else if (id === "start_lvl_3") {
      startLevel(3, true);
    } else if (id === "resume_game") {
      state.screen = STATES.PLAYING;
    } else if (id === "next_level") {
      startLevel(Math.min(3, state.level + 1), false);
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

  window.addEventListener("pointercancel", () => {
    pointer.active = false;
  });

  canvas.addEventListener("dblclick", () => {
    triggerProbeDash();
  });

  function triggerProbeDash() {
    if (state.screen !== STATES.PLAYING || state.probe.dashCooldown > 0) return;
    let dx = 0;
    let dy = 0;
    if (keys.has("ArrowLeft") || keys.has("KeyA")) dx -= 1;
    if (keys.has("ArrowRight") || keys.has("KeyD")) dx += 1;
    if (keys.has("ArrowUp") || keys.has("KeyW")) dy -= 1;
    if (keys.has("ArrowDown") || keys.has("KeyS")) dy += 1;

    if (dx === 0 && dy === 0) {
      dx = Math.cos(state.probe.angle);
      dy = Math.sin(state.probe.angle);
    } else {
      const len = Math.hypot(dx, dy) || 1;
      dx /= len;
      dy /= len;
    }

    state.probe.vx = dx * 520;
    state.probe.vy = dy * 520;
    state.probe.dashTimer = 0.22;
    state.probe.dashCooldown = 2.2;
    spawnParticles(state.probe.x - dx * 16, state.probe.y - dy * 16, "#2a9d8f", 10, 110);
    AudioFX.dash();
  }

  window.addEventListener("keydown", (e) => {
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(e.code)) {
      e.preventDefault();
    }
    keys.add(e.code);

    if (e.code === "KeyR") {
      AudioFX.click();
      startLevel(1, true);
      return;
    }

    if (e.code === "KeyM") {
      const muted = AudioFX.toggleMute();
      btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
      btnMute.setAttribute("aria-pressed", String(muted));
      if (!muted) AudioFX.click();
      return;
    }

    if (state.screen === STATES.PLAYING && (e.code === "ShiftLeft" || e.code === "ShiftRight" || e.code === "Space")) {
      if (!e.repeat) triggerProbeDash();
      return;
    }

    if (e.code === "KeyP" || e.code === "Escape") {
      if (state.screen === STATES.PLAYING) {
        pointer.active = false;
        state.screen = STATES.PAUSED;
      } else if (state.screen === STATES.PAUSED) {
        state.screen = STATES.PLAYING;
      }
      return;
    }

    if ((e.code === "Enter" || e.code === "Space") && state.screen !== STATES.PLAYING) {
      if (state.screen === STATES.MENU || state.screen === STATES.VICTORY) {
        startLevel(1, true);
      } else if (state.screen === STATES.PAUSED) {
        state.screen = STATES.PLAYING;
      } else if (state.screen === STATES.LEVEL_COMPLETE) {
        startLevel(Math.min(3, state.level + 1), false);
      } else if (state.screen === STATES.GAME_OVER) {
        startLevel(state.level, state.level === 1);
      }
    }
  });

  window.addEventListener("keyup", (e) => {
    keys.delete(e.code);
  });

  btnRestart.addEventListener("click", () => {
    AudioFX.click();
    startLevel(1, true);
  });

  btnMute.addEventListener("click", () => {
    const muted = AudioFX.toggleMute();
    btnMute.textContent = muted ? "Sound: OFF" : "Sound: ON";
    btnMute.setAttribute("aria-pressed", String(muted));
    if (!muted) AudioFX.click();
  });

  if (fieldGuideList) {
    const items = fieldGuideList.querySelectorAll("li[data-org]");
    items.forEach((item) => {
      item.addEventListener("mouseenter", () => {
        state.highlightedOrgId = item.dataset.org;
      });
      item.addEventListener("mouseleave", () => {
        if (!item.classList.contains("active")) {
          state.highlightedOrgId = null;
        }
      });
      item.addEventListener("click", () => {
        const wasActive = item.classList.contains("active");
        items.forEach((el) => el.classList.remove("active"));
        if (!wasActive) {
          item.classList.add("active");
          state.highlightedOrgId = item.dataset.org;
        } else {
          state.highlightedOrgId = null;
        }
        AudioFX.click();
      });
    });
  }

  if (btnStudyMode) {
    btnStudyMode.addEventListener("click", () => {
      state.studyMode = !state.studyMode;
      btnStudyMode.textContent = state.studyMode ? "Study Mode: ON" : "Study Mode: OFF";
      btnStudyMode.classList.toggle("active", state.studyMode);
      btnStudyMode.setAttribute("aria-pressed", String(state.studyMode));
      AudioFX.click();
    });
  }

  btnMute.textContent = AudioFX.isMuted() ? "Sound: OFF" : "Sound: ON";
  btnMute.setAttribute("aria-pressed", String(AudioFX.isMuted()));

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
  syncUI();
  requestAnimationFrame(frame);
})();
