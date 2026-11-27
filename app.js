const sheetUrl = "https://docs.google.com/spreadsheets/d/e/2PACX-1vQ_8rDGddonrq__obYH8rbS4yHjvevt1W_KAHdKefS32dXfPmrKQ2kH1mmGowtCZ_hewmRBm6pkuNd6/pub?gid=0&single=true&output=csv";

const columns = [
  "town", "county", "river", "crew_based_here", "barrier_sets", "pumps",
  "sandbags", "staff_on_call", "flow_override_m3s", "warning_override", "notes",
];
const resourceCounts = ["barrier_sets", "pumps", "sandbags", "staff_on_call"];
const expectedTowns = new Set(["clonmel", "fermoy", "mallow", "bandon", "enniscorthy",
  "ennis", "athlone", "carrick-on-shannon"]);
const teamMaxAgeMs = 300000;

function parseCsv(csv) {
  const source = csv.replace(/^\uFEFF/, "");
  const field = /(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r\n|\n|\r|$)/y;
  const rows = [];
  let row = [];
  let position = 0;

  while (position < source.length) {
    field.lastIndex = position;
    const match = field.exec(source);
    if (!match || field.lastIndex === position) {
      throw new Error("The download is not valid CSV.");
    }
    const [, quoted, unquoted, separator] = match;
    row.push(quoted === undefined ? unquoted : quoted.replace(/""/g, '"'));
    position = field.lastIndex;

    if (separator !== ",") {
      if (row.length > 1 || row[0].trim() !== "") rows.push(row);
      row = [];
    } else if (position === source.length) {
      row.push("");
      rows.push(row);
    }
  }
  return rows;
}

function readTeamData(csv) {
  const [header, ...rows] = parseCsv(csv);
  if (!header || header.length !== columns.length ||
      columns.some((name, index) => header[index] !== name)) {
    throw new Error("The sheet must have all 11 expected column names in order.");
  }

  if (rows.length !== 8) {
    throw new Error(`Expected eight town rows but found ${rows.length}.`);
  }

  const towns = new Set();
  return rows.map((row, index) => {
    if (row.length !== columns.length) {
      throw new Error(`Sheet row ${index + 2} must have 11 cells.`);
    }

    const team = Object.fromEntries(columns.map((name, i) => [name, row[i].trim()]));
    const town = team.town.toLowerCase();
    if (!town || towns.has(town)) {
      throw new Error(`Sheet row ${index + 2} has a missing or duplicate town name.`);
    }
    if (!expectedTowns.has(town)) {
      throw new Error(`Sheet row ${index + 2} does not name a monitored town.`);
    }
    towns.add(town);

    for (const name of resourceCounts) {
      const value = Number(team[name]);
      if (!/^\d+$/.test(team[name]) || !Number.isSafeInteger(value)) {
        throw new Error(`${team.town}: ${name} must be a non-negative whole number.`);
      }
      team[name] = value;
    }

    const flow = team.flow_override_m3s;
    const flowValue = Number(flow);
    if (flow !== "" && (!/^\d+(?:\.\d+)?$/.test(flow) || !Number.isFinite(flowValue))) {
      throw new Error(`${team.town}: flow_override_m3s must be a non-negative number or blank.`);
    }
    team.flow_override_m3s = flow === "" ? null : flowValue;
    team.warning_override = team.warning_override || null;
    return team;
  });
}

const refreshButton = document.querySelector("#refresh-team-data");
const status = document.querySelector("#team-status");
const lastRetrieved = document.querySelector("#last-retrieved");
const tableRegion = document.querySelector("#team-table-region");
const tableBody = document.querySelector("#team-rows");

function showTeams(teams) {
  const rows = teams.map((team) => {
    const row = document.createElement("tr");
    for (const [index, name] of columns.entries()) {
      const cell = document.createElement(index === 0 ? "th" : "td");
      if (index === 0) cell.scope = "row";
      cell.textContent = team[name] === "" ? "—" : (team[name] ?? "—");
      row.append(cell);
    }
    return row;
  });
  tableBody.replaceChildren(...rows);
  tableRegion.hidden = false;
}

let latestTeamData = { freshness: "unavailable", rows: [], retrievedAt: null };
let pendingTeamRefresh = null;
let teamAgeTimer;

async function loadTeams() {
  clearTimeout(teamAgeTimer);
  refreshButton.disabled = true;
  status.textContent = "Connecting to Google Sheets…";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch(sheetUrl, { cache: "no-store", signal: controller.signal });
    if (!response.ok) {
      throw new Error(`Google Sheets returned HTTP ${response.status}.`);
    }

    const rows = readTeamData(await response.text());
    showTeams(rows);
    const now = new Date();
    lastRetrieved.dateTime = now.toISOString();
    lastRetrieved.textContent = now.toLocaleString("en-IE", {
      dateStyle: "medium", timeStyle: "medium",
    });
    status.textContent = "Connected. Eight towns loaded.";
    latestTeamData = { freshness: "fresh", rows, retrievedAt: now.toISOString() };
    teamAgeTimer = setTimeout(() => {
      status.textContent = "Stale. Showing the last successful retrieval. Refresh to confirm resources.";
    }, teamMaxAgeMs);
  } catch (error) {
    let reason = error.message;
    if (error.name === "AbortError") reason = "The request timed out.";
    if (error instanceof TypeError) reason = "The browser could not reach the published CSV.";
    latestTeamData = { ...latestTeamData, freshness: latestTeamData.retrievedAt ? "stale" : "unavailable", error: reason };
    status.textContent = latestTeamData.retrievedAt
      ? `Stale. ${reason} Showing the last successful retrieval.`
      : `Unavailable. ${reason}`;
  } finally {
    clearTimeout(timeout);
    refreshButton.disabled = false;
  }
}

function refreshTeams() {
  if (!pendingTeamRefresh) {
    pendingTeamRefresh = loadTeams().then(() => {
      const snapshot = getTeamSnapshot();
      window.dispatchEvent(new CustomEvent("riverwatch:teamdata", { detail: snapshot }));
      return snapshot;
    })
      .finally(() => { pendingTeamRefresh = null; });
  }
  return pendingTeamRefresh;
}

function getTeamSnapshot() {
  const snapshot = structuredClone(latestTeamData);
  if (snapshot.freshness === "fresh" && Date.now() - Date.parse(snapshot.retrievedAt) >= teamMaxAgeMs) {
    snapshot.freshness = "stale";
  }
  return snapshot;
}

window.RiverWatchTeamData = { refresh: refreshTeams, getSnapshot: getTeamSnapshot };
refreshButton.addEventListener("click", refreshTeams);
refreshTeams();
