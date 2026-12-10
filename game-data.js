(function (root) {
  "use strict";

  const LOGICAL_WIDTH = 1024;
  const LOGICAL_HEIGHT = 620;
  const CELL_CENTER = { x: 512, y: 310 };
  const CELL_RADIUS = { rx: 484, ry: 282 };

  const QUESTION_GRACE_SECONDS = 1.5;
  const DWELL_REQUIRED_SECONDS = 0.5;
  const PENALTY_INVULN_SECONDS = 1.0;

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
      queue: null,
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

  function shuffleArray(arr, rng = Math.random) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function buildRepairQueue(levelNum, rng = Math.random) {
    const cfg = LEVEL_CONFIGS[levelNum];
    if (!cfg) return [];
    if (cfg.queue) return cfg.queue.slice();

    const targetLen = cfg.repairCount || ORGANELLE_DEFS.length;
    const base = shuffleArray(ORGANELLE_DEFS.map((o) => o.id), rng);
    while (base.length < targetLen) {
      const extra = shuffleArray(ORGANELLE_DEFS.map((o) => o.id), rng);
      for (const id of extra) {
        if (base.length < targetLen && base[base.length - 1] !== id) {
          base.push(id);
        }
      }
    }
    return base.slice(0, targetLen);
  }

  function buildPromptQueue(repairQueue, levelNum, rng = Math.random) {
    const usedPromptCount = {};
    return repairQueue.map((orgId, idx) => {
      const def = ORGANELLE_DEFS.find((o) => o.id === orgId);
      if (!def || !def.prompts || !def.prompts.length) return "";
      if (levelNum === 1 && idx < def.prompts.length) return def.prompts[0];
      const count = usedPromptCount[orgId] || 0;
      usedPromptCount[orgId] = count + 1;
      const offset = (count + Math.floor(rng() * def.prompts.length)) % def.prompts.length;
      return def.prompts[offset];
    });
  }

  function computeVictoryGrade(accuracy, integrity) {
    if (accuracy >= 95 && integrity >= 85) return "S";
    if (accuracy >= 85 && integrity >= 65) return "A";
    if (accuracy >= 70) return "B";
    return "C";
  }

  const exported = {
    LOGICAL_WIDTH,
    LOGICAL_HEIGHT,
    CELL_CENTER,
    CELL_RADIUS,
    QUESTION_GRACE_SECONDS,
    DWELL_REQUIRED_SECONDS,
    PENALTY_INVULN_SECONDS,
    ORGANELLE_DEFS,
    LEVEL_CONFIGS,
    shuffleArray,
    buildRepairQueue,
    buildPromptQueue,
    computeVictoryGrade,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = exported;
  } else {
    root.G0390Data = exported;
  }
})(typeof window !== "undefined" ? window : globalThis);
