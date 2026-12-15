import { test } from "node:test";
import assert from "node:assert/strict";
import { example, analyze } from "./engine.mjs";

test("offer the second party only after a bounded bypass", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.totals.map((t) => t.unused),
    [3, 1],
  );
  assert.equal(r.passes[0].skipped, "Oak");
  assert.equal(r.decisions[1].changed, true);
  assert.equal(r.decisions[3].strict, "Expired");
  assert.equal(r.totals[0].held, 1);
});
test("just before expiry neither queue can offer two seats", () => {
  const x = structuredClone(example);
  x.settings[0].now = 89;
  assert.deepEqual(
    analyze(x).totals.map((t) => t.newOffers),
    [0, 0],
  );
});
test("zero bypass makes policies equivalent", () => {
  const x = structuredClone(example);
  x.settings[0].bypass = 0;
  assert.ok(analyze(x).decisions.every((d) => !d.changed));
});
test("cannot split an invalid party", () => {
  const x = structuredClone(example);
  x.parties[0].size = 0;
  assert.throws(() => analyze(x), /size/);
});

test("replaying an exported workspace preserves the original rows and result", () => {
  const copy = structuredClone(example);
  const first = analyze(copy);
  assert.deepEqual(copy, example);
  assert.deepEqual(analyze(JSON.parse(JSON.stringify(copy))), JSON.parse(JSON.stringify(first)));
});

test("A one-party limit applies anew to each offer", () => {
  const x = structuredClone(example);
  x.parties[2].size = 1;
  const result = analyze(x);
  assert.equal(result.totals[1].bypassPerOffer, 1);
  assert.equal(result.decisions[0].bypassCount, 2);
  assert.equal(result.decisions[1].bypassCount, 0);
});

test("An offer to Pine now leaves only two seats when Hill expires later", () => {
  const r = analyze(example);
  assert.deepEqual(
    r.expiryTimeline
      .filter((t) => t.minute === 110)
      .map((t) => [t.policy, t.offered, t.remaining, t.firstWaiting]),
    [
      ["Strict", "Oak", 0, "Pine"],
      ["Bounded", "", 2, "Oak"],
    ],
  );
  assert.deepEqual(
    r.firstOffers.filter((t) => t.party === "Oak").map((t) => t.firstOfferMinute),
    [110, ""],
  );
  assert.equal(r.decisions[0].strict, "Waiting");
});
test("Simultaneous releases combine before bypass, including a zero-minute offer", () => {
  const x = structuredClone(example);
  x.settings[0].now = 0;
  x.parties[3].expires = 110;
  const r = analyze(x);
  assert.deepEqual(
    r.expiryTimeline.filter((t) => t.minute === 110).map((t) => [t.released, t.offered]),
    [
      [3, "Oak"],
      [3, "Oak"],
    ],
  );
  x.settings[0].freeSeats = 4;
  const first = analyze(x).firstOffers[0];
  assert.deepEqual([first.firstOfferMinute, first.stillWaiting], [0, false]);
});
test("Each policy conserves seats and each party is offered at most once", () => {
  const x = structuredClone(example);
  x.parties.push({ party: "North", size: 5, expires: 130 });
  const r = analyze(x);
  for (const policy of ["Strict", "Bounded"]) {
    let available = x.settings[0].freeSeats;
    const parties = new Set();
    for (const event of r.expiryTimeline.filter((t) => t.policy === policy)) {
      available += event.released;
      for (const name of event.offered.split("|").filter(Boolean)) {
        assert.ok(!parties.has(name));
        parties.add(name);
        available -= x.parties.find((p) => p.party === name).size;
      }
      assert.equal(event.remaining, available);
    }
  }
});

test("A large party bypassed now and at expiry retains both passes after a later offer", () => {
  const settings = [{ now: 4, bypass: 1, freeSeats: 2 }];
  const parties = [
    [5, 0],
    [2, 0],
    [3, 0],
    [5, 17],
    [2, 10],
    [1, 10],
  ].map(([size, expires], i) => ({ party: "P" + i, size, expires }));
  const r = analyze({ settings, parties });
  assert.deepEqual(
    r.passHistory.map((t) => [t.party, t.minute, t.passesAdded, t.cumulativePasses]),
    [
      ["P0", 4, 1, 1],
      ["P0", 10, 1, 2],
    ],
  );
  const last = r.firstOffers.find((t) => t.party === "P0" && t.policy === "Bounded");
  assert.deepEqual([last.firstOfferMinute, last.cumulativePasses], [17, 2]);
  assert.equal(r.decisions[0].bypassCount, 1);
  assert.equal(r.expiryTimeline.at(-1).cumulativePasses, 2);
});
