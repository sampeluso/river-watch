(() => {
  "use strict";

  const LEVELS = ["Normal", "Standby", "Barriers"];
  const CAPACITY = 2;
  const CREW_AREAS = {
    Clonmel: ["Clonmel", "Fermoy", "Enniscorthy"],
    Mallow: ["Mallow", "Fermoy", "Bandon"],
    Athlone: ["Athlone", "Carrick-on-Shannon", "Ennis"],
  };
  const names = [...new Set(Object.values(CREW_AREAS).flat())];
  const flowNumber = (value) => Number.isFinite(value) && value >= 0;
  const townKey = (name) => name.trim().toLowerCase().replace(/[\s\-\u2010-\u2015]+/g, "");
  const RESOURCE_FIELDS = ["barrier_sets", "pumps", "sandbags", "staff_on_call"];
  const STANDBY = "Confirm staff on call, check pumps and stage sandbags.";

  function crewAreas(ops) {
    const note = ops.get(townKey("Mallow"))?.notes ?? "";
    const restricted = /\b(?:mallow\s+only|only\s+(?:in\s+)?mallow)\b/i.test(note) ||
      /\bvan\b[^.!?\n]*\b(?:in repair|under repair|out of service|unavailable|broken down|off the road)\b/i.test(note);
    return { areas: { ...CREW_AREAS, Mallow: restricted ? ["Mallow"] : CREW_AREAS.Mallow }, restricted };
  }

  function allocate(candidates, areas) {
    const slots = Object.entries(areas).flatMap(([crew, towns]) =>
      Array.from({ length: CAPACITY }, () => ({ crew, towns, town: null })));
    const ordered = [...candidates].sort((a, b) => b.aboveP99 - a.aboveP99 ||
      b.effectivePeak - a.effectivePeak || a.town.localeCompare(b.town));

    // Reassign an already placed town when an alternative slot preserves its assignment.
    function place(town, visited) {
      for (const slot of slots) {
        if (!slot.towns.includes(town) || visited.has(slot)) continue;
        visited.add(slot);
        if (slot.town === null || place(slot.town, visited)) {
          slot.town = town;
          return true;
        }
      }
      return false;
    }

    for (const row of ordered) place(row.town, new Set());
    return Object.fromEntries(slots.filter((slot) => slot.town).map((slot) => [slot.town, slot.crew]));
  }

  function getWinterResult(report) {
    const ranking = report?.ranking;
    if (ranking?.status !== "complete" || !Number.isInteger(ranking.most_events) ||
        !Array.isArray(ranking.towns) || !ranking.towns.length || !Array.isArray(report.towns)) return null;
    const leaders = ranking.towns.map((name) => report.towns.find((entry) => entry.town === name));
    if (leaders.some((entry) => !entry || !Number.isInteger(entry.first_four_events) ||
                              !Number.isInteger(entry.last_four_events))) return null;
    return {
      mostEvents: ranking.most_events,
      leaders: leaders.map((entry) => ({
        town: entry.town, firstFour: entry.first_four_events, lastFour: entry.last_four_events,
        lastFourHadMore: entry.last_four_events > entry.first_four_events,
      })),
    };
  }

  function calculatePlan(input, temporary = null) {
    const changesByTown = new Map((Array.isArray(temporary) ? temporary : temporary ? [temporary] : [])
      .map((change) => [change.town, change]));
    const now = input.now ?? Date.now();
    const historical = new Map((input.historical?.towns ?? []).map((row) => [row.town, row]));
    const definitions = new Map((input.towns ?? []).map((row) => [row.town, row]));
    const sheetFresh = input.sheet?.freshness === "fresh";
    const warningFresh = input.weather?.freshness === "fresh";
    const ops = new Map((input.sheet?.rows ?? []).map((row) => [townKey(row.town), row]));
    const { areas, restricted } = crewAreas(sheetFresh ? ops : new Map());

    const rows = names.map((town) => {
      const forecast = input.forecast?.towns?.[town];
      const thresholds = historical.get(town);
      const changes = changesByTown.get(town);
      const liveResources = ops.get(townKey(town)) ?? null;
      const resources = changes?.resources ? { ...liveResources, ...changes.resources } : liveResources;
      const resourcesReady = sheetFresh && resources && RESOURCE_FIELDS.every((key) =>
        Number.isSafeInteger(resources[key]) && resources[key] >= 0);
      const p95 = thresholds?.p95_m3s ?? null;
      const p99 = thresholds?.p99_m3s ?? null;
      const livePeak = flowNumber(forecast?.peak) ? forecast.peak : null;
      const flowOverride = sheetFresh && flowNumber(resources?.flow_override_m3s)
        ? resources.flow_override_m3s : null;
      const warningOverride = sheetFresh && /^(orange|red)$/i.test(resources?.warning_override?.trim() ?? "")
        ? resources.warning_override.trim().toLowerCase() : null;
      const whatIf = changes?.flow ?? null;
      const forecastFresh = !input.forecast?.stale && forecast?.status === "fresh" && livePeak !== null;
      const effectivePeak = whatIf ?? flowOverride ?? (forecastFresh ? livePeak : null);
      const weather = input.weather?.towns?.[town];
      const horizon = now + 48 * 3600000;
      const warnings = [...(weather?.active ?? []), ...(weather?.future ?? [])]
        .filter((warning) => warning.expiry > now && warning.onset < horizon);
      const hypotheticalWarning = changes?.warning;
      if (hypotheticalWarning) warnings.push(hypotheticalWarning);
      const rainEscalation = warnings.some((warning) => (warning.hypothetical || (warningFresh && weather)) &&
        ["Orange", "Red"].includes(warning.level) && /^(rain|rainfall)$/i.test(warning.type?.trim() ?? ""));
      const canClassify = thresholds?.baseline_complete === true && flowNumber(p95) &&
        flowNumber(p99) && p99 > 0 && p95 <= p99 && flowNumber(effectivePeak);
      const initial = canClassify ? (effectivePeak >= p99 ? 2 : effectivePeak >= p95 ? 1 : 0) : null;
      const escalate = Boolean(rainEscalation || warningOverride);
      const afterWarning = initial === null ? null : Math.min(initial + Number(escalate), 2);
      const rules = [1, 2, 3, 4];
      if (flowOverride !== null || warningOverride || changes) rules.push(5);
      const issues = [];
      const reasons = [];
      if (!forecastFresh) issues.push(forecast?.error || "Three-day forecast unavailable, incomplete or stale.");
      if (!resourcesReady) issues.push("Current team resources or Sheet data unavailable or stale.");
      if (!warningFresh || !weather) issues.push("Current Met Éireann warnings unavailable or stale.");
      if (initial === null) issues.push("A valid peak and complete historical thresholds are required.");
      if (initial !== null) reasons.push("Effective peak compared with the town's P95 and P99.");
      if (escalate) reasons.push(afterWarning === initial
        ? "Qualifying rain warning or rehearsal warning. Barriers remains the highest level."
        : "Qualifying rain warning or rehearsal warning. One escalation only.");
      if (warnings.some((warning) => warning.level === "Yellow")) {
        reasons.push("Yellow warning present. No escalation from Yellow.");
      }
      const rehearsal = [
        ...(whatIf !== null ? ["What-if flow override"] : flowOverride !== null ? ["Sheet flow override"] : []),
        ...(warningOverride ? ["Sheet " + warningOverride + " warning override"] : []),
        ...(hypotheticalWarning ? ["Hypothetical weather warning"] : []),
        ...(changes?.resources ? ["Hypothetical resource quantities"] : []),
      ];
      return {
        town, river: definitions.get(town)?.river ?? thresholds?.river ?? null,
        forecast, livePeak, effectivePeak, p95, p99, warnings, resources, resourcesReady,
        initial: initial === null ? null : LEVELS[initial],
        afterWarning: afterWarning === null ? null : LEVELS[afterWarning],
        aboveP99: initial === null ? null : ((effectivePeak - p99) / p99) * 100,
        crew: null, action: afterWarning === null ? null : LEVELS[afterWarning],
        areaManager: false, reasons, rules, issues, rehearsal,
      };
    });

    const eligible = rows.filter((row) => row.afterWarning === "Barriers" &&
      row.resourcesReady && row.resources.barrier_sets > 0);
    const assignments = allocate(eligible, areas);
    for (const row of rows) {
      if (row.afterWarning === "Barriers") {
        row.rules.push(6, 7);
        row.crew = assignments[row.town] ?? null;
        if (!row.crew) {
          row.action = "Standby";
          row.areaManager = true;
          row.reasons.push(!row.resourcesReady ? "Barrier availability or crew restrictions could not be confirmed."
            : row.resources.barrier_sets === 0 ? "No barrier sets available."
            : "No eligible crew slot available.");
        } else {
          row.reasons.push("Crew to erect barriers before 18:00 if the Duty Officer approves.");
        }
      }
      if (row.action === "Standby") row.reasons.push(STANDBY);
      row.status = row.action === null ? "incomplete" : row.issues.length ? "provisional" : "recommendation";
    }

    if (rows.some((row) => row.status !== "recommendation")) {
      for (const row of rows.filter((row) => row.afterWarning === "Barriers")) {
        row.issues.push("Crew allocation may change when all town inputs are current.");
        row.status = "provisional";
      }
    }

    return {
      evaluatedAt: new Date(now).toISOString(), rows, restricted, winter: getWinterResult(input.winter),
      sources: {
        forecasts: { retrievedAt: input.forecast?.retrievedAt ?? null,
          stale: Boolean(input.forecast?.stale), error: input.forecast?.error ?? null },
        sheet: { retrievedAt: input.sheet?.retrievedAt ?? null, freshness: input.sheet?.freshness ?? "unavailable" },
        weather: { retrievedAt: input.weather?.retrievedAt ?? null, freshness: input.weather?.freshness ?? "unavailable" },
      },
      incomplete: rows.some((row) => row.status !== "recommendation"),
      crews: Object.entries(areas).map(([crew, towns]) => ({
        crew, eligibleTowns: towns, capacity: CAPACITY,
        assignedTowns: eligible.filter((row) => assignments[row.town] === crew).map((row) => row.town),
      })),
    };
  }

  function whatIf(input, town, flow) {
    if (!names.includes(town) || !flowNumber(flow)) throw new Error("Choose a monitored town and a non-negative flow.");
    return scenario(input, { town, flow });
  }

  function scenario(input, changes) {
    const group = Array.isArray(changes) ? changes : [changes];
    if (!group.length || new Set(group.map((change) => change.town)).size !== group.length) {
      throw new Error("Choose distinct monitored towns for the scenario.");
    }
    const now = input.now ?? Date.now();
    return calculatePlan({ ...input, now }, group.map((change) => scenarioChange(change, now)));
  }

  function scenarioChange(changes, now) {
    const { town, flow, warningLevel, warningType, resources } = changes;
    if (!names.includes(town)) throw new Error("Choose a monitored town.");
    if (flow != null && !flowNumber(flow)) throw new Error("Flow must be a non-negative number.");
    if (resources && Object.entries(resources).some(([field, value]) =>
      !RESOURCE_FIELDS.includes(field) || !Number.isSafeInteger(value) || value < 0)) {
      throw new Error("Resource quantities must be non-negative whole numbers.");
    }
    if (warningLevel != null && (!["Yellow", "Orange", "Red"].includes(warningLevel) ||
        typeof warningType !== "string" || !warningType.trim() || warningType.length > 40)) {
      throw new Error("Provide a warning level and hazard type.");
    }
    if (flow == null && !warningLevel && !Object.keys(resources ?? {}).length) {
      throw new Error("Provide a hypothetical flow, warning or resource change.");
    }
    const warning = warningLevel ? {
      level: warningLevel, type: warningType.trim(), onset: now, expiry: now + 48 * 3600000,
      hypothetical: true,
    } : null;
    return { town, flow, warning, resources };
  }

  const api = { calculatePlan, whatIf, scenario, allocate, getWinterResult, crewAreas };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.RiverWatchFloodRules = api;
})();
