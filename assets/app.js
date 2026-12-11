/**
 * Disneyland Day Planner — Open-Source Pick List + Dynamic Map & Schedule Engine
 * Zero external runtime dependencies. Loads data/catalog.json and data/config.json.
 */
(() => {
  const PICKS_KEY = "dlp_picks_v1";
  const DONE_KEY = "dlp_done_v1";
  const SETTINGS_KEY = "dlp_settings_v1";
  const CHOICE_KEY = "dlp_choices_v1";

  const CAT_LABELS = {
    all: "All",
    rides: "Rides",
    food: "Food",
    shows: "Shows",
    flex: "Extras",
    picked: "Picked",
  };
  const CAT_SHORT = { rides: "Ride", food: "Food", shows: "Show", flex: "Extra" };
  const CAT_COLOR = { rides: "#60a5fa", food: "#f5c451", shows: "#f472b6", flex: "#a78bfa" };

  // Clockwise land ordering for minimal backtracking
  const DCA_LAND_ROUTE = [
    "Cars Land",
    "Hollywood Land",
    "Avengers Campus",
    "Performance Corridor",
    "San Fransokyo Square",
    "Pixar Pier",
    "Paradise Gardens Park",
    "Grizzly Peak",
    "Buena Vista Street",
  ];
  const DL_LAND_ROUTE = [
    "Main Street, U.S.A.",
    "Adventureland",
    "New Orleans Square",
    "Bayou Country",
    "Frontierland",
    "Star Wars: Galaxy's Edge",
    "Fantasyland",
    "Mickey's Toontown",
    "Tomorrowland",
  ];

  // Stylized land zones (real Anaheim GPS centroids)
  const LANDS = [
    { park: "DL", name: "Star Wars: Galaxy's Edge", lat: 33.8150, lng: -117.9227, rx: 122, ry: 50, color: "rgba(96,165,250,0.16)", stroke: "rgba(96,165,250,0.45)" },
    { park: "DL", name: "Mickey's Toontown", lat: 33.8154, lng: -117.9185, rx: 68, ry: 30, color: "rgba(250,204,21,0.13)", stroke: "rgba(250,204,21,0.40)" },
    { park: "DL", name: "Fantasyland", lat: 33.8135, lng: -117.9189, rx: 92, ry: 40, color: "rgba(244,114,182,0.13)", stroke: "rgba(244,114,182,0.38)" },
    { park: "DL", name: "Tomorrowland", lat: 33.8120, lng: -117.9173, rx: 76, ry: 46, color: "rgba(56,189,248,0.15)", stroke: "rgba(56,189,248,0.42)" },
    { park: "DL", name: "Bayou / Frontier", lat: 33.8126, lng: -117.9219, rx: 86, ry: 38, color: "rgba(251,146,60,0.14)", stroke: "rgba(251,146,60,0.40)" },
    { park: "DL", name: "New Orleans Sq", lat: 33.8116, lng: -117.9212, rx: 62, ry: 30, color: "rgba(167,139,250,0.16)", stroke: "rgba(167,139,250,0.42)" },
    { park: "DL", name: "Adventureland", lat: 33.8116, lng: -117.9201, rx: 46, ry: 26, color: "rgba(52,211,153,0.15)", stroke: "rgba(52,211,153,0.42)" },
    { park: "DL", name: "Main Street, U.S.A.", lat: 33.8109, lng: -117.9189, rx: 50, ry: 42, color: "rgba(245,196,81,0.15)", stroke: "rgba(245,196,81,0.45)" },
    { park: "BOTH", name: "Esplanade (2-min Park Hop)", lat: 33.8094, lng: -117.9190, rx: 92, ry: 17, color: "rgba(255,255,255,0.06)", stroke: "rgba(255,255,255,0.22)" },
    { park: "DCA", name: "Buena Vista St", lat: 33.8082, lng: -117.9192, rx: 56, ry: 28, color: "rgba(245,196,81,0.14)", stroke: "rgba(245,196,81,0.42)" },
    { park: "DCA", name: "Hollywood Land", lat: 33.8088, lng: -117.9178, rx: 72, ry: 35, color: "rgba(244,114,182,0.14)", stroke: "rgba(244,114,182,0.42)" },
    { park: "DCA", name: "Avengers Campus", lat: 33.8073, lng: -117.9177, rx: 70, ry: 34, color: "rgba(248,113,113,0.16)", stroke: "rgba(248,113,113,0.45)" },
    { park: "DCA", name: "Cars Land", lat: 33.8062, lng: -117.9186, rx: 80, ry: 42, color: "rgba(251,146,60,0.16)", stroke: "rgba(251,146,60,0.45)" },
    { park: "DCA", name: "Festival & San Fransokyo", lat: 33.8066, lng: -117.9206, rx: 76, ry: 32, color: "rgba(250,204,21,0.15)", stroke: "rgba(250,204,21,0.44)" },
    { park: "DCA", name: "Pixar Pier & Paradise Bay", lat: 33.8055, lng: -117.9220, rx: 95, ry: 46, color: "rgba(56,189,248,0.15)", stroke: "rgba(56,189,248,0.42)" },
    { park: "DCA", name: "Grizzly Peak", lat: 33.8076, lng: -117.9216, rx: 64, ry: 36, color: "rgba(52,211,153,0.15)", stroke: "rgba(52,211,153,0.42)" },
    { park: "Resort", name: "Grand Californian", lat: 33.8082, lng: -117.9235, rx: 52, ry: 24, color: "rgba(45,212,191,0.14)", stroke: "rgba(45,212,191,0.45)" },
    { park: "Resort", name: "Disneyland Hotel", lat: 33.8091, lng: -117.9276, rx: 74, ry: 30, color: "rgba(45,212,191,0.16)", stroke: "rgba(45,212,191,0.48)" },
  ];

  const BOUNDS = {
    all: { minLat: 33.8040, maxLat: 33.8162, minLng: -117.9296, maxLng: -117.9158 },
    dca: { minLat: 33.8041, maxLat: 33.8100, minLng: -117.9288, maxLng: -117.9162 },
    dl: { minLat: 33.8096, maxLat: 33.8162, minLng: -117.9250, maxLng: -117.9158 },
  };

  let CATALOG = [];
  let BY_ID = {};
  let CONFIG = {};

  let picks = new Set(loadJSON(PICKS_KEY, []));
  let doneSet = new Set(loadJSON(DONE_KEY, []));
  let choices = loadJSON(CHOICE_KEY, {});
  let settings = Object.assign(
    {
      date: new Date().toISOString().slice(0, 10),
      mode: "dca-first", // dca-first | dl-first | dl-only | dca-only
      arrive: "09:00",
      dlClose: "24:00",
      dcaClose: "22:00",
    },
    loadJSON(SETTINGS_KEY, {})
  );

  let appMode = "browse"; // browse | plan
  let activeTab = "all";
  let searchTerm = "";
  let parkFilter = "all";
  let seasonFilter = "all";
  let flagFilter = "all";
  let mapZoom = "all";
  let selectedPinId = null;
  let lastPlan = null;

  function loadJSON(key, fallback) {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  }
  function saveAll() {
    localStorage.setItem(PICKS_KEY, JSON.stringify([...picks]));
    localStorage.setItem(DONE_KEY, JSON.stringify([...doneSet]));
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    localStorage.setItem(CHOICE_KEY, JSON.stringify(choices));
  }
  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.remove("show"), 2200);
  }

  // Parse shareable URL hash (#picks=a,b,c&mode=dca-first&arrive=09:00&date=2026-12-10&view=plan)
  function applyUrlHash() {
    if (!location.hash || location.hash.length < 2) return;
    const params = new URLSearchParams(location.hash.slice(1));
    const p = params.get("picks");
    if (p) {
      const valid = p.split(",").filter((id) => BY_ID[id]);
      if (valid.length) {
        picks = new Set(valid);
        saveAll();
      }
    }
    if (params.get("mode")) settings.mode = params.get("mode");
    if (params.get("arrive")) settings.arrive = params.get("arrive");
    if (params.get("date")) settings.date = params.get("date");
    if (params.get("dlClose")) settings.dlClose = params.get("dlClose");
    if (params.get("dcaClose")) settings.dcaClose = params.get("dcaClose");
    if (params.get("view") === "plan" && picks.size > 0) appMode = "plan";
    saveAll();
  }

  function buildShareUrl(view = "plan") {
    const params = new URLSearchParams();
    params.set("picks", [...picks].join(","));
    params.set("mode", settings.mode);
    params.set("arrive", settings.arrive);
    params.set("date", settings.date);
    params.set("view", view);
    return `${location.origin}${location.pathname}#${params.toString()}`;
  }

  // ---------------- BROWSE / PICK LIST ----------------
  function renderTabs() {
    const activeItems = CATALOG.filter((x) => x.active !== false);
    const counts = {
      all: activeItems.length,
      rides: activeItems.filter((x) => x.cat === "rides").length,
      food: activeItems.filter((x) => x.cat === "food").length,
      shows: activeItems.filter((x) => x.cat === "shows").length,
      flex: activeItems.filter((x) => x.cat === "flex").length,
      picked: picks.size,
    };
    const el = document.getElementById("tabs");
    el.innerHTML = ["all", "rides", "food", "shows", "flex", "picked"]
      .map(
        (k) => `
      <button class="tab ${k === "picked" ? "picked-tab" : ""} ${activeTab === k ? "active" : ""}" data-tab="${k}">
        ${CAT_LABELS[k]} (${counts[k]})
      </button>`
      )
      .join("");
    el.querySelectorAll(".tab").forEach((btn) => {
      btn.onclick = () => {
        activeTab = btn.dataset.tab;
        renderBrowse();
        window.scrollTo({ top: 0, behavior: "instant" });
      };
    });
  }

  function getFilteredCatalog() {
    const q = searchTerm.trim().toLowerCase();
    return CATALOG.filter((it) => {
      if (it.active === false) return false;
      if (activeTab === "picked" && !picks.has(it.id)) return false;
      if (activeTab !== "all" && activeTab !== "picked" && it.cat !== activeTab) return false;
      if (parkFilter !== "all" && it.park !== parkFilter) return false;
      if (seasonFilter !== "all" && it.season !== seasonFilter) return false;
      if (flagFilter === "singleRider" && !it.flags?.singleRider) return false;
      if (flagFilter === "mobileOrder" && !it.flags?.mobileOrder) return false;
      if (flagFilter === "walkUpOrRes" && !it.flags?.walkUpOrRes) return false;
      if (q) {
        const hay = `${it.name} ${it.where} ${it.land} ${it.id} ${it.tip || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  function updateCountsUI() {
    document.getElementById("pickCount").textContent = picks.size;
    document.getElementById("totalCount").textContent = CATALOG.filter((x) => x.active !== false).length;
    document.getElementById("modePickBadge").textContent = picks.size;
    document.getElementById("buildPlanBtn").disabled = picks.size === 0;
    document.getElementById("exportBtn").disabled = picks.size === 0;
    const pickedTab = document.querySelector('.tab[data-tab="picked"]');
    if (pickedTab) pickedTab.textContent = `Picked (${picks.size})`;
  }

  function renderBrowse() {
    renderTabs();
    updateCountsUI();
    const rows = getFilteredCatalog();
    document.getElementById("showingCount").textContent = `Showing ${rows.length} of ${CATALOG.length} items`;

    const list = document.getElementById("list");
    if (!rows.length) {
      list.innerHTML = `<div class="empty-box" style="grid-column:1/-1;">
        <h3>No matching items</h3>
        <p>Try clearing your search or switching Park / Season filters.</p>
      </div>`;
      return;
    }

    const groups = [];
    const gmap = new Map();
    for (const it of rows) {
      const parkName = it.park === "DL" ? "Disneyland" : it.park === "DCA" ? "DCA" : "Resort";
      const key =
        activeTab === "all" || activeTab === "picked"
          ? `${CAT_LABELS[it.cat]} · ${parkName} · ${it.land}`
          : `${parkName} · ${it.land}`;
      if (!gmap.has(key)) {
        const arr = [];
        gmap.set(key, arr);
        groups.push([key, arr]);
      }
      gmap.get(key).push(it);
    }

    const html = [];
    for (const [gName, items] of groups) {
      html.push(`<div class="group-hdr">${esc(gName)}<span>${items.length}</span></div>`);
      for (const it of items) {
        const isPicked = picks.has(it.id);
        html.push(`
          <div class="card ${isPicked ? "picked" : ""}" data-id="${it.id}">
            <div class="thumb-wrap">
              <img src="${it.img}" alt="${esc(it.name)}" loading="lazy" decoding="async" width="400" height="400">
              ${it.typical ? '<span class="typical-badge">Typical</span>' : ""}
              <button class="zoom-btn" type="button" data-zoom="${it.id}" aria-label="View full photo">🔍</button>
            </div>
            <div class="info">
              <div class="meta-tags">
                <span class="tag cat-${it.cat}">${CAT_SHORT[it.cat]}</span>
                <span class="tag park">${it.park}</span>
                ${it.season !== "year-round" ? '<span class="tag season-hol">Seasonal</span>' : ""}
                ${it.flags?.singleRider ? '<span class="tag sr">Single Rider</span>' : ""}
              </div>
              <div class="name">${esc(it.name)}</div>
              <div class="where">${esc(it.where)}</div>
            </div>
            <div class="check">✓</div>
          </div>
        `);
      }
    }
    list.innerHTML = html.join("");

    list.querySelectorAll(".card").forEach((card) => {
      card.onclick = (e) => {
        if (e.target.closest(".zoom-btn")) return;
        const id = card.dataset.id;
        if (picks.has(id)) picks.delete(id);
        else picks.add(id);
        saveAll();
        card.classList.toggle("picked", picks.has(id));
        if (activeTab === "picked") renderBrowse();
        else updateCountsUI();
      };
    });
    list.querySelectorAll(".zoom-btn").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        openLightbox(btn.dataset.zoom);
      };
    });
  }

  // ---------------- DYNAMIC PLANNER & ROUTE ENGINE ----------------
  function parseHHMM(s) {
    const [h, m] = (s || "09:00").split(":").map(Number);
    return h * 60 + (m || 0);
  }
  function fmtMins(mins) {
    let m = Math.round(mins / 5) * 5;
    let h = Math.floor(m / 60) % 24;
    const mm = m % 60;
    const ap = h >= 12 ? "PM" : "AM";
    let h12 = h % 12;
    if (h12 === 0) h12 = 12;
    return `${h12}:${String(mm).padStart(2, "0")} ${ap}`;
  }

  function generateDynamicPlan() {
    const pickedItems = [...picks].map((id) => BY_ID[id]).filter(Boolean);
    if (!pickedItems.length) return null;

    // Filter out parks if user chose single-park mode, while keeping a note if any picks are in the other park
    const allowDL = settings.mode !== "dca-only";
    const allowDCA = settings.mode !== "dl-only";

    const nightSpectaculars = [];
    const eveningDcaShows = [];
    const resortItems = [];
    const dcaDayItems = [];
    const dlDayItems = [];
    const skippedOtherPark = [];

    for (const it of pickedItems) {
      if (it.park === "Resort") {
        if (it.id === "s-fantasmic") {
          if (allowDL) nightSpectaculars.push(it);
          else skippedOtherPark.push(it);
        } else {
          resortItems.push(it);
        }
        continue;
      }
      if (it.park === "DCA" && !allowDCA) {
        skippedOtherPark.push(it);
        continue;
      }
      if (it.park === "DL" && !allowDL) {
        skippedOtherPark.push(it);
        continue;
      }
      if (it.schedule?.conflictGroup === "night-spectacular") {
        nightSpectaculars.push(it);
      } else if (it.schedule?.conflictGroup === "evening-dca") {
        eveningDcaShows.push(it);
      } else if (it.park === "DCA") {
        dcaDayItems.push(it);
      } else {
        dlDayItems.push(it);
      }
    }

    function clusterParkItems(items, parkCode, landOrder) {
      const byLand = new Map();
      for (const it of items) {
        const l = it.land || (parkCode === "DCA" ? "Buena Vista Street" : "Main Street, U.S.A.");
        if (!byLand.has(l)) byLand.set(l, []);
        byLand.get(l).push(it);
      }
      const orderedLands = [...byLand.keys()].sort((a, b) => {
        const ia = landOrder.indexOf(a);
        const ib = landOrder.indexOf(b);
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      });

      // Merge small neighboring lands into natural ~45-90 min stops so schedule stays crisp
      const clusters = [];
      for (const land of orderedLands) {
        const arr = byLand.get(land);
        // Sort rides first (especially Individual LL / early close), then shows, food, extras
        arr.sort((a, b) => {
          const score = (x) =>
            (x.flags?.individualLL ? 0 : x.flags?.closesEarly ? 1 : x.cat === "rides" ? 2 : x.cat === "shows" ? 3 : x.cat === "food" ? 4 : 5);
          return score(a) - score(b);
        });
        const prev = clusters[clusters.length - 1];
        const estMin = arr.reduce((sum, x) => sum + (x.cat === "rides" ? 30 : x.cat === "food" ? 15 : 20), 0);
        if (prev && prev.items.length + arr.length <= 5 && prev.estMin + estMin <= 85 && prev.lands.length < 2) {
          prev.lands.push(land);
          prev.items.push(...arr);
          prev.estMin += estMin;
        } else {
          clusters.push({ park: parkCode, lands: [land], items: [...arr], estMin: Math.max(35, Math.min(105, estMin)) });
        }
      }
      return clusters;
    }

    const dcaClusters = clusterParkItems(dcaDayItems, "DCA", DCA_LAND_ROUTE);
    const dlClusters = clusterParkItems(dlDayItems, "DL", DL_LAND_ROUTE);

    // If starting at DCA and hopping to DL, keep Tomorrowland/Fantasyland for late-night after evening shows if DL has many clusters!
    let firstParkClusters = settings.mode === "dl-first" || settings.mode === "dl-only" ? dlClusters : dcaClusters;
    let secondParkClusters = settings.mode === "dl-first" || settings.mode === "dl-only" ? dcaClusters : dlClusters;
    let lateNightClusters = [];

    if (settings.mode === "dca-first" && dlClusters.length >= 3 && nightSpectaculars.length > 0) {
      // Split Tomorrowland / Fantasyland after Galaxy's Edge for late-night low waits!
      const lateIdx = dlClusters.findIndex((c) => c.lands.some((l) => l === "Fantasyland" || l === "Tomorrowland" || l === "Mickey's Toontown"));
      if (lateIdx > 0) {
        lateNightClusters = secondParkClusters.slice(lateIdx);
        secondParkClusters = secondParkClusters.slice(0, lateIdx);
      }
    }

    // Build chronological blocks with dynamic clock calculation
    const blocks = [];
    let stopCounter = 1;
    let cursor = parseHHMM(settings.arrive);
    const itemStopMap = {};

    function addClusterBlock(c, notePrefix = "") {
      const start = cursor;
      const dur = Math.min(115, Math.max(40, c.estMin));
      cursor += dur;
      const stop = stopCounter++;
      const ids = c.items.map((x) => x.id);
      ids.forEach((id) => (itemStopMap[id] = stop));

      const tips = [];
      if (c.items.some((x) => x.flags?.individualLL)) tips.push("Hit headliner ride first (check Single Rider or Lightning Lane Single Pass).");
      if (c.items.some((x) => x.flags?.closesEarly)) tips.push("Priority: includes an attraction that closes earlier than park close (check Disneyland app).");
      if (c.items.filter((x) => x.flags?.festivalBooth).length >= 2) tips.push("Order-at-once hack: pay for all Festival booth items at your first booth register, then walk up to each pickup window!");
      if (c.items.some((x) => x.flags?.walkUpOrRes)) tips.push("Check the Disneyland app Walk-Up List / reservations as you arrive in this land.");
      if (c.items.some((x) => x.flags?.singleRider)) {
        const srs = c.items.filter((x) => x.flags?.singleRider).map((x) => x.name);
        tips.push(`Single Rider available: ${srs.join(", ")}.`);
      }

      blocks.push({
        id: `stop-${stop}`,
        stop,
        park: c.park,
        time: `${fmtMins(start)} – ${fmtMins(cursor)}`,
        title: `${notePrefix}${c.lands.join(" → ")}`,
        subtitle: `${c.items.length} pick${c.items.length > 1 ? "s" : ""} clustered together`,
        tip: tips.join(" "),
        items: ids,
      });
    }

    // 1. First Park clusters
    for (const c of firstParkClusters) addClusterBlock(c);

    // 2. Transition / Conflict Block 1 (if Resort items like Trader Sam's/Grand Californian OR DCA evening shows like Mariachi Alegría exist)
    if (eveningDcaShows.length > 0 || resortItems.length > 0) {
      const stop = stopCounter++;
      const blockId = "conflict-transition";
      const opts = [];
      const transStart = Math.max(cursor, 16 * 60 + 30);

      if (eveningDcaShows.length > 0) {
        eveningDcaShows.forEach((x) => (itemStopMap[x.id] = stop));
        opts.push({
          key: "T-A",
          badge: "Recommended · Smooth Park Hop",
          label: `Catch ${eveningDcaShows.map((x) => x.name).join(" & ")} in DCA → Hop to Disneyland`,
          desc: "Catch an early evening set (~5:15 PM or 6:15 PM) on your way out of DCA, then walk 2 minutes across the Esplanade into Disneyland Park.",
          items: eveningDcaShows.map((x) => x.id),
        });
      }
      if (resortItems.length > 0) {
        resortItems.forEach((x) => (itemStopMap[x.id] = stop));
        opts.push({
          key: "T-B",
          badge: "Hotel Break · Monorail Shortcut",
          label: `Mid-Day / Afternoon Resort Stop (${resortItems.map((x) => x.name).slice(0, 2).join(" & ")})`,
          desc: "Exit DCA via the Grand Californian Hotel gate (by Grizzly River Run) for a quick walk to the Grand Californian lobby & Disneyland Hotel (Trader Sam's — join Walk-Up List 45 min ahead!). Take the Monorail back into Disneyland when done, or save Trader Sam's for a late-nightcap.",
          items: resortItems.map((x) => x.id),
        });
      }
      if (opts.length > 1 || (allowDL && allowDCA)) {
        opts.push({
          key: "T-C",
          badge: "Max Park Time",
          label: "Skip detour now → Hop straight across the Esplanade",
          desc: "Head straight to your second park for extra ride & dining breathing room (and fit Resort Hotels / later show sets at the end of the night).",
          items: [],
        });
      }

      if (opts.length > 1) {
        blocks.push({
          id: blockId,
          stop,
          park: "CHOICE",
          isConflict: true,
          time: `${fmtMins(Math.min(cursor, transStart))} – ${fmtMins(Math.min(cursor, transStart) + 90)}`,
          title: "⚡ Transition Options: Pick What Fits Your Energy",
          subtitle: "Mix, match, or switch on the fly — all options stay right here on your schedule",
          options: opts,
        });
        cursor = Math.max(cursor + 45, 17 * 60 + 30);
      } else if (opts.length === 1) {
        const only = opts[0];
        blocks.push({
          id: `stop-${stop}`,
          stop,
          park: resortItems.length ? "Resort" : "DCA",
          time: `${fmtMins(cursor)} – ${fmtMins(cursor + 60)}`,
          title: only.label,
          subtitle: "Flexible mid-day or late-evening stop",
          tip: only.desc,
          items: only.items,
        });
        cursor += 60;
      }
    }

    // 3. Second Park clusters
    if (allowDL && allowDCA && secondParkClusters.length > 0 && cursor < 11 * 60) {
      cursor = 11 * 60; // Park hopping begins at 11:00 AM
    }
    for (const c of secondParkClusters) addClusterBlock(c);

    // 4. Nighttime Spectaculars / Conflict Block 2
    if (nightSpectaculars.length > 0) {
      const stop = stopCounter++;
      nightSpectaculars.forEach((x) => (itemStopMap[x.id] = stop));
      const dcaNights = nightSpectaculars.filter((x) => x.park === "DCA");
      const dlNights = nightSpectaculars.filter((x) => x.park !== "DCA");

      if (dcaNights.length > 0 && dlNights.length > 0) {
        const dlCore = dlNights.filter((x) => x.id !== "s-fantasmic");
        blocks.push({
          id: "conflict-night",
          stop,
          park: "CHOICE",
          isConflict: true,
          time: "8:15 – 10:45 PM",
          title: "⚡ Nighttime Spectaculars Conflict (Both Parks Overlap!)",
          subtitle: "World of Color (DCA: 9:00 & 10:15 PM) vs Disneyland Night Shows (Shadows 8:25 & 10:15 PM · Fireworks/Snoap 9:30 PM)",
          options: [
            {
              key: "N-A",
              badge: "🔥 Hit Everything!",
              label: "Option A: Early Disneyland Shows (8:25 / 9:30 PM) → Hop to DCA for 10:15 PM World of Color",
              desc: "Catch Disneyland's early show & 9:30 PM Fireworks/Snoap, then walk 2 minutes into DCA BEFORE DCA's 10:00 PM gate close for the 10:15 PM World of Color — then hop back into Disneyland if open til midnight!",
              items: [...dlCore, ...dcaNights].map((x) => x.id),
            },
            {
              key: "N-B",
              badge: "Earlier WoC · Less Rush",
              label: "Option B: 9:00 PM World of Color (DCA) → Hop Back for 9:40 PM Snoap & 10:15 PM Shadows (DL)",
              desc: "Catch the 9:00 PM World of Color first, then cross into Disneyland right as post-fireworks snowfall hits Main Street and catch the 10:15 PM Galaxy's Edge projection show.",
              items: [...dcaNights, ...dlCore].map((x) => x.id),
            },
            {
              key: "N-C",
              badge: "Stay in Disneyland",
              label: "Option C: Stay Inside Disneyland All Night (No Back-and-Forth Hopping)",
              desc: "Skip hopping back to DCA and enjoy Disneyland's evening shows, dining, and rides at a relaxed pace. (Double-check the Disneyland app for Fantasmic! — it often runs Fri–Sun only on non-peak weeks.)",
              items: dlNights.map((x) => x.id),
            },
          ],
        });
      } else {
        blocks.push({
          id: `stop-${stop}`,
          stop,
          park: dcaNights.length ? "DCA" : "DL",
          time: "8:15 – 10:30 PM",
          title: "Nighttime Shows & Holiday Magic",
          subtitle: "Confirm exact showtimes in the Disneyland app on your visit day",
          tip: nightSpectaculars.map((x) => `${x.name}: ${(x.schedule?.typicalTimes || ["Check app"]).join(" / ")}`).join(" · "),
          items: nightSpectaculars.map((x) => x.id),
        });
      }
      cursor = Math.max(cursor, 22 * 60 + 45);
    }

    // 5. Late-night low-wait Disneyland finale
    for (const c of lateNightClusters) {
      addClusterBlock(c, "Late-Night Low Waits · ");
    }

    // Build dynamic alerts strictly for picked items
    const alerts = [];
    if (picks.has("s-woc")) {
      alerts.push({
        cls: "red",
        title: "🔔 12:00 PM SHARP: World of Color Virtual Queue",
        body: "Tap Virtual Queue in the Disneyland app at noon sharp for the 9:00 PM or 10:15 PM show (must have scanned into a park).",
      });
    }
    const earlyItems = pickedItems.filter((x) => x.flags?.closesEarly);
    if (earlyItems.length) {
      alerts.push({
        cls: "",
        title: "⚠️ Early-Closing Attractions Picked",
        body: `${earlyItems.map((x) => x.name).join(", ")} often close earlier than park closing time — ride before ~9:00 PM!`,
      });
    }
    const walkups = pickedItems.filter((x) => x.flags?.walkUpOrRes);
    if (walkups.length) {
      alerts.push({
        cls: "blue",
        title: "📱 Reservations / Walk-Up Lists",
        body: `Check same-day slots & app Walk-Up Lists for: ${walkups.map((x) => x.name).join(", ")}.`,
      });
    }
    const srs = pickedItems.filter((x) => x.flags?.singleRider);
    if (srs.length) {
      alerts.push({
        cls: "teal",
        title: `⚡ ${srs.length} Single Rider Shortcut${srs.length > 1 ? "s" : ""}`,
        body: `Skip big standby waits on: ${srs.map((x) => x.name).join(", ")}.`,
      });
    }
    if (picks.has("s-fantasmic")) {
      alerts.push({
        cls: "",
        title: "🐉 Fantasmic! Schedule Check",
        body: "Fantasmic! frequently runs Fri–Sun only during non-peak weeks. Double-check the Disneyland app for your visit date.",
      });
    }
    if (skippedOtherPark.length) {
      alerts.push({
        cls: "red",
        title: `ℹ️ ${skippedOtherPark.length} Pick${skippedOtherPark.length > 1 ? "s" : ""} in the Other Park`,
        body: `You selected single-park mode, so ${skippedOtherPark.length} pick(s) from the other park are hidden. Switch to a Park Hopper mode above to include them!`,
      });
    }

    return { blocks, alerts, itemStopMap, pickedItems, activeIds: Object.keys(itemStopMap) };
  }

  function project(lat, lng, zoom) {
    const b = BOUNDS[zoom];
    const W = 900, H = 700, pad = 42;
    const x = pad + ((lng - b.minLng) / (b.maxLng - b.minLng)) * (W - 2 * pad);
    const y = pad + ((b.maxLat - lat) / (b.maxLat - b.minLat)) * (H - 2 * pad);
    return [x, y];
  }

  function renderPlanMap(plan) {
    const svg = document.getElementById("resortSvg");
    const out = [];

    if (mapZoom === "all") {
      const [, ey] = project(33.8094, -117.9190, mapZoom);
      out.push(`<line x1="24" y1="${ey}" x2="876" y2="${ey}" stroke="rgba(255,255,255,0.12)" stroke-dasharray="6 6" />`);
      out.push(`<text x="28" y="32" fill="#93c5fd" font-size="13.5" font-weight="800" letter-spacing="1">▲ DISNEYLAND PARK</text>`);
      out.push(`<text x="28" y="${ey + 20}" fill="#fdba74" font-size="13.5" font-weight="800" letter-spacing="1">▼ DISNEY CALIFORNIA ADVENTURE</text>`);
    } else if (mapZoom === "dca") {
      out.push(`<text x="26" y="32" fill="#fdba74" font-size="14.5" font-weight="800">DISNEY CALIFORNIA ADVENTURE + RESORT HOTELS</text>`);
    } else {
      out.push(`<text x="26" y="32" fill="#93c5fd" font-size="14.5" font-weight="800">DISNEYLAND PARK</text>`);
    }

    const scaleRx = mapZoom === "all" ? 0.68 : 1.04;
    for (const l of LANDS) {
      if (mapZoom === "dca" && l.park === "DL") continue;
      if (mapZoom === "dl" && (l.park === "DCA" || l.park === "Resort")) continue;
      const [cx, cy] = project(l.lat, l.lng, mapZoom);
      out.push(`<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${(l.rx * scaleRx).toFixed(1)}" ry="${(l.ry * scaleRx).toFixed(1)}" fill="${l.color}" stroke="${l.stroke}" stroke-width="1.4" />`);
      out.push(`<text x="${cx.toFixed(1)}" y="${(cy - l.ry * scaleRx + 13).toFixed(1)}" text-anchor="middle" fill="rgba(243,246,251,0.75)" font-size="10.5" font-weight="700">${esc(l.name)}</text>`);
    }

    // Draw dynamic walking polylines connecting block centroids in order!
    const dcaPts = [];
    const dlPts = [];
    for (const blk of plan.blocks) {
      if (blk.isConflict || !blk.items?.length) continue;
      const pts = blk.items.map((id) => BY_ID[id]).filter(Boolean);
      const avgLat = pts.reduce((s, x) => s + x.lat, 0) / pts.length;
      const avgLng = pts.reduce((s, x) => s + x.lng, 0) / pts.length;
      if (blk.park === "DCA") dcaPts.push([avgLat, avgLng]);
      else if (blk.park === "DL") dlPts.push([avgLat, avgLng]);
    }
    if (mapZoom !== "dl" && dcaPts.length > 1) {
      const pstr = dcaPts.map(([la, ln]) => project(la, ln, mapZoom).map((v) => v.toFixed(1)).join(",")).join(" ");
      out.push(`<polyline points="${pstr}" fill="none" stroke="#fb923c" stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round" opacity="0.82" />`);
    }
    if (mapZoom !== "dca" && dlPts.length > 1) {
      const pstr = dlPts.map(([la, ln]) => project(la, ln, mapZoom).map((v) => v.toFixed(1)).join(",")).join(" ");
      out.push(`<polyline points="${pstr}" fill="none" stroke="#60a5fa" stroke-width="3" stroke-dasharray="8 6" stroke-linecap="round" opacity="0.82" />`);
    }

    // Plot ONLY picked items with gentle collision nudge
    const placed = [];
    const pins = plan.activeIds
      .map((id) => BY_ID[id])
      .filter((it) => {
        if (!it) return false;
        if (mapZoom === "dca") return it.park === "DCA" || it.park === "Resort";
        if (mapZoom === "dl") return it.park === "DL" || it.id === "s-fantasmic";
        return true;
      });

    for (const it of pins) {
      let [x, y] = project(it.lat, it.lng, mapZoom);
      for (let attempt = 0; attempt < 26; attempt++) {
        const hit = placed.some(([px, py]) => Math.hypot(px - x, py - y) < 23);
        if (!hit) break;
        const ang = attempt * 1.15;
        const rad = 12 + attempt * 2.2;
        x += Math.cos(ang) * rad * 0.42;
        y += Math.sin(ang) * rad * 0.42;
      }
      placed.push([x, y]);
      const color = CAT_COLOR[it.cat];
      const isDone = doneSet.has(it.id);
      const isSel = selectedPinId === it.id;
      const stopNum = plan.itemStopMap[it.id] || "•";
      out.push(`
        <g class="pin-g ${isDone ? "pin-done" : ""}" data-pin="${it.id}">
          ${isSel ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="20" fill="none" stroke="#fff" stroke-width="2" opacity="0.85" />` : ""}
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isSel ? 14 : 11}" fill="${color}" stroke="#0b101c" stroke-width="2" />
          <text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" fill="#0b101c" font-size="10.5" font-weight="900">${isDone ? "✓" : stopNum}</text>
          <title>${esc(it.name)} (Stop ${stopNum})</title>
        </g>
      `);
    }

    svg.innerHTML = out.join("");
    svg.querySelectorAll(".pin-g").forEach((g) => {
      g.onclick = () => inspectPin(g.dataset.pin);
    });
  }

  function inspectPin(id) {
    const it = BY_ID[id];
    if (!it || !lastPlan) return;
    selectedPinId = id;
    renderPlanMap(lastPlan);
    const stopNum = lastPlan.itemStopMap[id] || "•";
    document.getElementById("miImg").src = it.img;
    document.getElementById("miTitle").textContent = `Stop ${stopNum} · ${it.name}`;
    document.getElementById("miLoc").textContent = `${CAT_SHORT[it.cat]} · ${it.land} (${it.park})`;
    document.getElementById("miTip").textContent = it.tip || it.where;
    const isDone = doneSet.has(id);
    const tbtn = document.getElementById("miToggleBtn");
    tbtn.textContent = isDone ? "✓ Done (Tap to Undo)" : "✓ Mark Done";
    tbtn.onclick = () => {
      toggleDone(id);
      inspectPin(id);
    };
    document.getElementById("miGmaps").href = `https://www.google.com/maps/search/?api=1&query=${it.lat},${it.lng}`;
    document.getElementById("miJumpBtn").onclick = () => {
      const row = document.querySelector(`.item-row[data-id="${id}"]`);
      if (row) row.scrollIntoView({ behavior: "smooth", block: "center" });
    };
    document.getElementById("mapInspector").classList.add("open");
  }

  function renderPlanItemRow(id) {
    const it = BY_ID[id];
    if (!it) return "";
    const isDone = doneSet.has(id);
    return `
      <div class="item-row ${isDone ? "done" : ""}" data-id="${id}">
        <img src="${it.img}" alt="${esc(it.name)}" loading="lazy" width="108" height="108">
        <div class="ir-body">
          <div class="ir-tags">
            <span class="tag cat-${it.cat}">${CAT_SHORT[it.cat]}</span>
            <span class="park-chip ${it.park}">${esc(it.land)}</span>
          </div>
          <div class="ir-name">${esc(it.name)}</div>
          <div class="ir-tip">${esc(it.tip || it.where)}</div>
        </div>
        <div class="ir-right">
          <div class="chk">✓</div>
          <button class="pin-btn" type="button" data-showpin="${id}" title="Locate on map">📍</button>
        </div>
      </div>
    `;
  }

  function updatePlanProgress() {
    if (!lastPlan) return;
    const total = lastPlan.activeIds.length;
    const doneCount = lastPlan.activeIds.filter((id) => doneSet.has(id)).length;
    document.getElementById("progText").textContent = `${doneCount} / ${total} done`;
    document.getElementById("progFill").style.width = total ? `${(doneCount / total) * 100}%` : "0%";
  }

  function toggleDone(id) {
    if (doneSet.has(id)) doneSet.delete(id);
    else doneSet.add(id);
    saveAll();
    updatePlanProgress();
    document.querySelectorAll(`.item-row[data-id="${id}"]`).forEach((r) => r.classList.toggle("done", doneSet.has(id)));
    if (lastPlan) renderPlanMap(lastPlan);
  }

  function renderPlanner() {
    const emptyEl = document.getElementById("planEmpty");
    const contentEl = document.getElementById("planContent");

    if (picks.size === 0) {
      emptyEl.classList.remove("hidden");
      contentEl.classList.add("hidden");
      return;
    }
    emptyEl.classList.add("hidden");
    contentEl.classList.remove("hidden");

    // Sync settings inputs
    document.getElementById("setDate").value = settings.date;
    document.getElementById("setMode").value = settings.mode;
    document.getElementById("setArrive").value = settings.arrive;
    document.getElementById("setDlClose").value = settings.dlClose;
    document.getElementById("setDcaClose").value = settings.dcaClose;

    const plan = generateDynamicPlan();
    lastPlan = plan;

    // Alerts
    document.getElementById("planAlerts").innerHTML = plan.alerts
      .map(
        (a) => `
      <div class="alert-card ${a.cls}">
        <strong>${esc(a.title)}</strong>
        <span>${esc(a.body)}</span>
      </div>`
      )
      .join("");

    updatePlanProgress();
    renderPlanMap(plan);

    // Schedule blocks
    const sec = document.getElementById("scheduleSection");
    sec.innerHTML = plan.blocks
      .map((blk) => {
        if (blk.isConflict) {
          const chosenKey = choices[blk.id] || blk.options[0].key;
          return `
          <div class="block conflict" id="${blk.id}">
            <div class="blk-head">
              <div class="stop-num">⚡</div>
              <div>
                <div class="blk-time">${esc(blk.time)} <span class="park-chip CHOICE">CONFLICT OPTIONS · PICK &amp; CHOOSE</span></div>
                <div class="blk-title">${esc(blk.title)}</div>
                <div class="blk-sub">${esc(blk.subtitle)}</div>
              </div>
            </div>
            ${blk.options
              .map(
                (opt) => `
              <div class="opt-card ${chosenKey === opt.key ? "chosen" : ""}">
                <div class="opt-top">
                  <div>
                    <span class="opt-badge">${esc(opt.badge)}</span>
                    <div class="opt-title">${esc(opt.label)}</div>
                  </div>
                  <button class="choose-btn" type="button" data-choose="${blk.id}:${opt.key}">
                    ${chosenKey === opt.key ? "★ My Pick" : "Select"}
                  </button>
                </div>
                <div class="opt-desc">${esc(opt.desc)}</div>
                ${opt.items.length ? `<div class="item-grid">${opt.items.map(renderPlanItemRow).join("")}</div>` : ""}
              </div>`
              )
              .join("")}
          </div>`;
        }
        return `
        <div class="block" id="${blk.id}">
          <div class="blk-head">
            <div class="stop-num ${blk.park.toLowerCase()}">${blk.stop}</div>
            <div>
              <div class="blk-time">${esc(blk.time)} <span class="park-chip ${blk.park}">${
          blk.park === "DCA" ? "California Adventure" : blk.park === "DL" ? "Disneyland Park" : "Resort Hotels"
        }</span></div>
              <div class="blk-title">${esc(blk.title)}</div>
              <div class="blk-sub">${esc(blk.subtitle)}</div>
            </div>
          </div>
          ${blk.tip ? `<div class="blk-tip">💡 ${esc(blk.tip)}</div>` : ""}
          <div class="item-grid">${blk.items.map(renderPlanItemRow).join("")}</div>
        </div>`;
      })
      .join("");

    sec.querySelectorAll(".item-row").forEach((row) => {
      row.onclick = (e) => {
        if (e.target.closest(".pin-btn")) return;
        toggleDone(row.dataset.id);
      };
    });
    sec.querySelectorAll(".pin-btn").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.dataset.showpin;
        const it = BY_ID[id];
        mapZoom = it.park === "DL" ? "dl" : "dca";
        document.querySelectorAll(".mbtn").forEach((b) => b.classList.toggle("active", b.dataset.zoom === mapZoom));
        inspectPin(id);
        document.getElementById("mapSection").scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
    sec.querySelectorAll("[data-choose]").forEach((btn) => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const [blkId, optKey] = btn.dataset.choose.split(":");
        choices[blkId] = optKey;
        saveAll();
        renderPlanner();
      };
    });
  }

  function scheduleToMarkdown() {
    if (!lastPlan) return "";
    const lines = [
      `# Disneyland Resort Day Plan (${settings.date})`,
      `Mode: ${settings.mode} · Arrive: ${settings.arrive} · ${lastPlan.activeIds.length} picks`,
      "",
    ];
    for (const blk of lastPlan.blocks) {
      lines.push(`## Stop ${blk.stop} (${blk.time}) — ${blk.title}`);
      if (blk.isConflict) {
        for (const opt of blk.options) {
          lines.push(`- **${opt.label}** — ${opt.desc}`);
          for (const id of opt.items) {
            const it = BY_ID[id];
            lines.push(`  - [${doneSet.has(id) ? "x" : " "}] ${it.name} (${it.land})`);
          }
        }
      } else {
        if (blk.tip) lines.push(`> Tip: ${blk.tip}`);
        for (const id of blk.items) {
          const it = BY_ID[id];
          lines.push(`- [${doneSet.has(id) ? "x" : " "}] **${it.name}** — ${it.where}`);
        }
      }
      lines.push("");
    }
    return lines.join("\n").trim();
  }

  // ---------------- MODALS & MODE SWITCHING ----------------
  function setAppMode(mode) {
    appMode = mode;
    document.getElementById("modeBrowseBtn").classList.toggle("active", mode === "browse");
    document.getElementById("modePlanBtn").classList.toggle("active", mode === "plan");
    document.getElementById("browseControls").classList.toggle("hidden", mode !== "browse");
    document.getElementById("browseView").classList.toggle("hidden", mode !== "browse");
    document.getElementById("planView").classList.toggle("hidden", mode !== "plan");
    document.getElementById("browseDock").classList.toggle("hidden", mode !== "browse");
    if (mode === "plan") renderPlanner();
    else renderBrowse();
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function openLightbox(id) {
    const it = BY_ID[id];
    if (!it) return;
    document.getElementById("mTitle").textContent = it.name;
    document.getElementById("mWhere").textContent = `${it.where} · ID: ${it.id}`;
    document.getElementById("mImg").src = it.img;
    document.getElementById("mImg").alt = it.name;
    document.getElementById("mCredit").innerHTML = `
      ${it.tip ? `<div style="margin-bottom:6px;color:#dbe6f7;"><strong>Tip:</strong> ${esc(it.tip)}</div>` : ""}
      <div><strong>Photo Credit:</strong> ${esc(it.credit)}${it.typical ? ' <span style="color:var(--gold);font-weight:700;">(Typical)</span>' : ""}</div>
      <div style="margin-top:4px;"><strong>Source:</strong> <a href="${esc(it.source)}" target="_blank" rel="noopener">${esc(it.source)}</a></div>
      <div style="margin-top:6px;"><a href="https://www.google.com/maps/search/?api=1&query=${it.lat},${it.lng}" target="_blank" rel="noopener">📍 Open exact pin in Google Maps</a></div>
    `;
    document.getElementById("photoModal").classList.add("open");
  }

  function openExportModal(markdownSchedule = false) {
    const pre = document.getElementById("picksText");
    const title = document.getElementById("exportTitle");
    if (markdownSchedule) {
      title.textContent = "Your Schedule (Markdown)";
      pre.textContent = scheduleToMarkdown();
    } else {
      title.textContent = `Your Picks (${picks.size} items)`;
      const chosen = CATALOG.filter((x) => picks.has(x.id));
      const groups = { rides: [], food: [], shows: [], flex: [] };
      chosen.forEach((x) => groups[x.cat].push(x));
      const lines = [`Disneyland Resort Picks — ${settings.date} (${chosen.length} items)`, ""];
      for (const [k, label] of [
        ["rides", "RIDES"],
        ["food", "FOOD & DRINKS"],
        ["shows", "SHOWS"],
        ["flex", "EXTRAS"],
      ]) {
        if (!groups[k].length) continue;
        lines.push(`${label} (${groups[k].length}):`);
        groups[k].forEach((x) => lines.push(`- ${x.name} [${x.park}] (${x.id})`));
        lines.push("");
      }
      pre.textContent = lines.join("\n").trim();
    }
    document.getElementById("picksModal").classList.add("open");
  }

  // ---------------- BOOTSTRAP ----------------
  async function init() {
    try {
      if (window.__INLINE_CATALOG__ && window.__INLINE_CONFIG__) {
        CATALOG = window.__INLINE_CATALOG__;
        CONFIG = window.__INLINE_CONFIG__;
      } else {
        const [catRes, cfgRes] = await Promise.all([fetch("./data/catalog.json"), fetch("./data/config.json")]);
        CATALOG = await catRes.json();
        CONFIG = await cfgRes.json();
      }
    } catch (err) {
      document.getElementById("list").innerHTML = `<div class="empty-box"><h3>Could not load catalog</h3><p>If opening locally from disk, start a local server (<code>python3 -m http.server</code>) or use the GitHub Pages URL.</p></div>`;
      return;
    }

    BY_ID = Object.fromEntries(CATALOG.map((x) => [x.id, x]));
    document.getElementById("seasonSub").textContent = `${CONFIG.activeSeasonLabel || "Disneyland & DCA"} · ${CATALOG.length} verified photos · Pick items → Auto Map & Schedule`;

    applyUrlHash();

    // Wire events
    document.getElementById("modeBrowseBtn").onclick = () => setAppMode("browse");
    document.getElementById("modePlanBtn").onclick = () => setAppMode("plan");
    document.getElementById("buildPlanBtn").onclick = () => setAppMode("plan");
    document.getElementById("exportBtn").onclick = () => openExportModal(false);
    document.getElementById("copyMdBtn").onclick = () => openExportModal(true);

    document.getElementById("sampleBtn").onclick = () => {
      picks = new Set(CONFIG.samplePicks || []);
      saveAll();
      showToast(`Loaded ${picks.size} sample picks! Tap "My Map & Plan" to preview.`);
      renderBrowse();
    };
    document.getElementById("emptySampleBtn").onclick = () => {
      picks = new Set(CONFIG.samplePicks || []);
      saveAll();
      renderPlanner();
      updateCountsUI();
    };
    document.getElementById("emptyBrowseBtn").onclick = () => setAppMode("browse");

    document.getElementById("sharePlanBtn").onclick = async () => {
      const url = buildShareUrl("plan");
      try {
        await navigator.clipboard.writeText(url);
        showToast("Shareable plan link copied! Paste anywhere to open on phone.");
      } catch {
        location.hash = url.split("#")[1];
        showToast("Updated URL bar — copy the link from your browser!");
      }
    };

    document.getElementById("search").oninput = (e) => { searchTerm = e.target.value; renderBrowse(); };
    document.getElementById("parkFilter").onchange = (e) => { parkFilter = e.target.value; renderBrowse(); };
    document.getElementById("seasonFilter").onchange = (e) => { seasonFilter = e.target.value; renderBrowse(); };
    document.getElementById("flagFilter").onchange = (e) => { flagFilter = e.target.value; renderBrowse(); };

    document.getElementById("clearBtn").onclick = () => {
      if (picks.size && !confirm(`Clear all ${picks.size} picks?`)) return;
      picks.clear();
      saveAll();
      renderBrowse();
    };
    document.getElementById("resetDoneBtn").onclick = () => {
      if (doneSet.size && !confirm("Reset all checked-off items?")) return;
      doneSet.clear();
      saveAll();
      renderPlanner();
    };

    // Planner settings live re-compute
    for (const [elId, key] of [
      ["setDate", "date"],
      ["setMode", "mode"],
      ["setArrive", "arrive"],
      ["setDlClose", "dlClose"],
      ["setDcaClose", "dcaClose"],
    ]) {
      document.getElementById(elId).onchange = (e) => {
        settings[key] = e.target.value;
        saveAll();
        renderPlanner();
      };
    }

    document.querySelectorAll(".mbtn").forEach((btn) => {
      btn.onclick = () => {
        mapZoom = btn.dataset.zoom;
        document.querySelectorAll(".mbtn").forEach((b) => b.classList.toggle("active", b === btn));
        if (lastPlan) renderPlanMap(lastPlan);
      };
    });

    // Modals
    document.getElementById("mClose").onclick = () => document.getElementById("photoModal").classList.remove("open");
    document.getElementById("pClose").onclick = () => document.getElementById("picksModal").classList.remove("open");
    document.getElementById("photoModal").onclick = (e) => { if (e.target.id === "photoModal") e.target.classList.remove("open"); };
    document.getElementById("picksModal").onclick = (e) => { if (e.target.id === "picksModal") e.target.classList.remove("open"); };
    document.getElementById("copyPicksBtn").onclick = async () => {
      try {
        await navigator.clipboard.writeText(document.getElementById("picksText").textContent);
        showToast("Copied to clipboard!");
      } catch {}
    };

    if ("serviceWorker" in navigator && location.protocol !== "file:") {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    setAppMode(appMode);
  }

  init();
})();
