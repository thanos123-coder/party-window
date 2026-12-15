function ok(test, message) {
  if (!test) throw new Error(message);
}
function label(value, field) {
  ok(
    typeof value === "string" &&
      value.trim() === value &&
      value.length > 0 &&
      value.length <= 120 &&
      !/[|\u0000-\u001f]/.test(value),
    field + " must be a nonblank label of at most 120 characters, without edge spaces or pipes",
  );
}
function whole(value, field, min = 0, max = 1000000) {
  ok(
    Number.isSafeInteger(value) && value >= min && value <= max,
    field + " must be a whole number between " + min + " and " + max,
  );
}
function rows(data, table, fields, max, min = 0) {
  ok(
    Array.isArray(data) && data.length >= min && data.length <= max,
    table + " requires " + min + " to " + max + " rows",
  );
  let seen = new Set();
  for (const line of data) {
    for (const name of fields) label(line[name], table + "." + name);
    const id = fields.map((f) => line[f]).join("|");
    ok(!seen.has(id), "Duplicate " + table + " key " + id);
    seen.add(id);
  }
}
function single(data, name = "settings") {
  ok(Array.isArray(data) && data.length === 1, "Provide exactly one row in " + name);
  return data[0];
}

export const example = {
  settings: [{ freeSeats: 1, now: 90, bypass: 1 }],
  parties: [
    { party: "Oak", size: 4, expires: 0 },
    { party: "Pine", size: 2, expires: 0 },
    { party: "Lake", size: 3, expires: 0 },
    { party: "Mill", size: 2, expires: 90 },
    { party: "Hill", size: 1, expires: 110 },
  ],
};
export function analyze({ settings, parties }) {
  const { freeSeats, now, bypass } = single(settings);
  whole(freeSeats, "freeSeats");
  whole(now, "now");
  whole(bypass, "bypass");
  rows(parties, "parties", ["party"], 500);
  let released = 0,
    held = 0;
  const queue = [],
    initial = new Map(),
    passes = [],
    totals = [];
  for (const p of parties) {
    whole(p.size, "size", 1);
    whole(p.expires, "expires");
    if (!p.expires) {
      queue.push(p);
      initial.set(p.party, "Waiting");
    } else if (p.expires <= now) {
      released += p.size;
      initial.set(p.party, "Expired");
    } else {
      held += p.size;
      initial.set(p.party, "Live offer");
    }
  }
  const expiries = new Map(),
    expiryTimeline = [],
    firstOffers = [],
    passHistory = [];
  for (const p of parties)
    if (p.expires > now) expiries.set(p.expires, (expiries.get(p.expires) ?? 0) + p.size);
  const later = [...expiries].sort((a, b) => a[0] - b[0]);
  function replay(policy, limit) {
    const waiting = [...queue],
      status = new Map(initial);
    let free = freeSeats;
    const at = new Map(),
      cumulative = new Map();
    let passesSoFar = 0;
    function issue(minute, release, record) {
      free += release;
      const offered = [],
        thisRelease = new Map(),
        before = free;
      const previousPasses = passesSoFar;
      while (waiting.length && free > 0) {
        const index = waiting.findIndex((p, i) => i <= limit && p.size <= free);
        if (index < 0) break;
        const [choice] = waiting.splice(index, 1);
        for (let i = 0; i < index; i++) {
          const prior = waiting[i];
          passesSoFar++;
          cumulative.set(prior.party, (cumulative.get(prior.party) ?? 0) + 1);
          thisRelease.set(prior.party, (thisRelease.get(prior.party) ?? 0) + 1);
          if (record)
            passes.push({
              policy,
              skipped: prior.party,
              needed: prior.size,
              offered: choice.party,
              available: free,
            });
        }
        if (record) status.set(choice.party, "New offer");
        free -= choice.size;
        offered.push(choice.party);
        at.set(choice.party, minute);
      }
      for (const [party, passesAdded] of thisRelease)
        passHistory.push({
          policy,
          minute,
          party,
          passesAdded,
          cumulativePasses: cumulative.get(party),
        });
      expiryTimeline.push({
        policy,
        minute,
        released: release,
        seatsBefore: before,
        offered: offered.join("|"),
        seatsOffered: before - free,
        passesAdded: passesSoFar - previousPasses,
        cumulativePasses: passesSoFar,
        remaining: free,
        firstWaiting: waiting[0]?.party ?? "",
        assumption: "Existing holds lapse unclaimed and new offers stay reserved",
      });
      return offered.length;
    }
    const offers = issue(now, released, true);
    totals.push({
      policy,
      freeSeats,
      bypassPerOffer: limit,
      released,
      held,
      newOffers: offers,
      seatsOffered: freeSeats + released - free,
      unused: free,
    });
    // Continue from the committed snapshot. Never reuse a new offer at the
    // next expiry, and process every simultaneous release before the queue.
    for (const [minute, release] of later) issue(minute, release, false);
    for (const p of queue)
      firstOffers.push({
        policy,
        party: p.party,
        size: p.size,
        firstOfferMinute: at.get(p.party) ?? "",
        cumulativePasses: cumulative.get(p.party) ?? 0,
        stillWaiting: !at.has(p.party),
      });
    return status;
  }
  const strict = replay("Strict", 0),
    alternate = replay("Bounded", bypass);
  const skipped = new Map();
  for (const pass of passes) skipped.set(pass.skipped, (skipped.get(pass.skipped) ?? 0) + 1);
  const decisions = parties.map((p) => ({
    ...p,
    strict: strict.get(p.party),
    bounded: alternate.get(p.party),
    bypassCount: skipped.get(p.party) ?? 0,
    changed: strict.get(p.party) !== alternate.get(p.party),
  }));
  return { decisions, passes, totals, expiryTimeline, firstOffers, passHistory };
}
