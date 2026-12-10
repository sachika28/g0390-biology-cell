"use strict";

const assert = require("node:assert/strict");
const data = require("../game-data.js");

function runTests() {
  let passed = 0;
  function test(name, fn) {
    fn();
    passed += 1;
    console.log(`PASS: ${name}`);
  }

  test("ORGANELLE_DEFS has 6 unique organelles with 3 prompts each", () => {
    assert.equal(data.ORGANELLE_DEFS.length, 6);
    const ids = new Set(data.ORGANELLE_DEFS.map((o) => o.id));
    assert.equal(ids.size, 6);
    for (const org of data.ORGANELLE_DEFS) {
      assert.ok(org.name.length > 0);
      assert.ok(org.shortRole.length > 0);
      assert.ok(org.tutorialHint.length > 0);
      assert.ok(Array.isArray(org.prompts) && org.prompts.length >= 3, `${org.id} needs 3 prompts`);
      for (const p of org.prompts) {
        assert.ok(p.length > 15);
      }
    }
  });

  test("All organelles sit inside the cell membrane without overlapping each other", () => {
    for (const org of data.ORGANELLE_DEFS) {
      const nx = (org.x - data.CELL_CENTER.x) / (data.CELL_RADIUS.rx - org.radius);
      const ny = (org.y - data.CELL_CENTER.y) / (data.CELL_RADIUS.ry - org.radius);
      assert.ok(nx * nx + ny * ny <= 1, `${org.id} should sit cleanly inside cell membrane`);
    }

    for (let i = 0; i < data.ORGANELLE_DEFS.length; i++) {
      for (let j = i + 1; j < data.ORGANELLE_DEFS.length; j++) {
        const a = data.ORGANELLE_DEFS[i];
        const b = data.ORGANELLE_DEFS[j];
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        assert.ok(
          dist > a.radius + b.radius + 60,
          `${a.id} and ${b.id} must have >60px gap for 2x probe navigation`
        );
      }
    }
  });

  test("Timing and penalty rules match specification", () => {
    assert.equal(data.QUESTION_GRACE_SECONDS, 1.5);
    assert.equal(data.DWELL_REQUIRED_SECONDS, 0.5);
    assert.equal(data.PENALTY_INVULN_SECONDS, 1.0);
    assert.equal(data.LEVEL_CONFIGS[1].duration, null);
    assert.equal(data.LEVEL_CONFIGS[1].wrongPenalty, 5);
    assert.equal(data.LEVEL_CONFIGS[2].wrongPenalty, 5);
    assert.equal(data.LEVEL_CONFIGS[3].wrongPenalty, 5);
  });

  test("buildRepairQueue and buildPromptQueue generate valid queues for Levels 1, 2, 3", () => {
    const q1 = data.buildRepairQueue(1);
    assert.deepEqual(q1, ["mitochondria", "nucleus", "ribosome", "lysosome"]);
    const p1 = data.buildPromptQueue(q1, 1);
    assert.equal(p1.length, 4);

    const q2 = data.buildRepairQueue(2);
    assert.equal(q2.length, 6);
    assert.equal(new Set(q2).size, 6);

    const q3 = data.buildRepairQueue(3);
    assert.equal(q3.length, 8);
    for (let i = 1; i < q3.length; i++) {
      assert.notEqual(q3[i], q3[i - 1], "Level 3 queue should avoid back-to-back repeats");
    }
    const p3 = data.buildPromptQueue(q3, 3);
    assert.equal(p3.length, 8);
    for (const prompt of p3) {
      assert.ok(prompt.length > 10);
    }
  });

  test("computeVictoryGrade returns S, A, B, C grades accurately", () => {
    assert.equal(data.computeVictoryGrade(100, 95), "S");
    assert.equal(data.computeVictoryGrade(90, 75), "A");
    assert.equal(data.computeVictoryGrade(75, 50), "B");
    assert.equal(data.computeVictoryGrade(55, 40), "C");
  });

  console.log(`\nAll ${passed} tests passed.`);
}

runTests();
