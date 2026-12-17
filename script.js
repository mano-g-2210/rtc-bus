// ============================================================
// RTC BUS — College Bus Tracker (demo)
// ALTER IT:
//  - Change route names / stops in ROUTES below.
//  - Change colours at the top of style.css.
//  - Put a college photo at images/college.jpg for the hero.
// Live bus movement is SIMULATED. A real version would read
// GPS location from each bus and learn from past trip data.
// ============================================================

// stops: [stop name, minutes from previous stop]
const ROUTES = [
  {
    // Real route given by the student: Cab No. 28
    // Morning: Kanakkampalayam 6:50 AM -> Rathinam College 8:40 AM
    // Evening: Rathinam College 5:30 PM -> Kanakkampalayam 8:20 PM
    id: "route-a", code: "CAB 28", name: "Kanakkampalayam → Rathinam College", color: "#f59e0b",
    stops: [
      ["Kanakkampalayam", 0], ["Tirupur", 30], ["Mangalam", 30],
      ["Sulur", 20], ["Rathinam College", 30],
    ],
  },
  {
    // Real route given by the student: Bus No. 34
    // Morning: Tirupur Old Bus Stand 6:15 AM -> Rathinam College 8:30 AM
    // Evening: Rathinam College 5:25 PM -> Tirupur Old Bus Stand 8:00 PM
    id: "route-b", code: "BUS 34", name: "Tirupur Old Bus Stand → Rathinam College", color: "#0ea5a4",
    stops: [
      ["Tirupur Old Bus Stand", 0], ["Palladam", 45], ["Sulur", 45],
      ["L&T Bypass", 25], ["Rathinam College", 20],
    ],
  },
];

// progress = % of route completed, crowd = % full
let buses = [
  { id: "bus-1", number: "Cab 28", routeId: "route-a", progress: 38, crowd: 72, driver: "Cab 28 Route Incharge" },
  { id: "bus-3", number: "Bus 34", routeId: "route-b", progress: 24, crowd: 88, driver: "Bus 34 Route Incharge" },
];

let selectedRouteId = "route-a";
let selectedBusId = "bus-1";
let destination = "All Stops";

const $ = (id) => document.getElementById(id);
const routeById = (id) => ROUTES.find((r) => r.id === id);
const totalMinutes = (route) => route.stops.reduce((sum, s) => sum + s[1], 0);

function escapeHTML(value = "") {
  return String(value)
    .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

// ---------- AI prediction model ----------
// Simple explainable model: coefficients learned from typical
// campus travel patterns (peak hours / rain / traffic = slower).
function peakFactor(hour) {
  if ((hour >= 7 && hour < 9) || (hour >= 16 && hour < 18)) return 1.35; // peak
  if (hour >= 12 && hour < 14) return 1.15;                               // lunch rush
  if (hour >= 21 || hour < 6) return 0.92;                                // quiet
  return 1.0;
}
function weatherFactor(weather) {
  return { clear: 1.0, rain: 1.25, heavyRain: 1.45, fog: 1.15 }[weather] ?? 1.0;
}
function dayFactor(day) {
  return { normal: 1.0, exam: 1.10, weekend: 0.85, holiday: 0.78 }[day] ?? 1.0;
}
function crowdForecast(hour, day) {
  let base = 32;
  if (hour >= 7 && hour < 9) base = 88;
  else if (hour >= 16 && hour < 18) base = 92;
  else if (hour >= 12 && hour < 14) base = 68;
  else if (hour >= 9 && hour < 12) base = 52;
  else if (hour >= 18 && hour < 20) base = 55;
  if (day === "weekend" || day === "holiday") base *= 0.55;
  if (day === "exam") base = Math.min(98, base * 1.12);
  return Math.round(base);
}

function predict(bus, options) {
  const route = routeById(bus.routeId);
  const remainingBase = totalMinutes(route) * (1 - bus.progress / 100);
  const trafficFactor = 1 + (options.traffic / 100) * 0.8;
  const factor = peakFactor(options.hour) * trafficFactor *
                 weatherFactor(options.weather) * dayFactor(options.day);
  const eta = Math.max(1, Math.round(remainingBase * factor));
  const delay = Math.max(0, Math.round(eta - remainingBase));
  const crowd = Math.min(99, Math.round(
    (bus.crowd * 0.55) + (crowdForecast(options.hour, options.day) * 0.45)
  ));
  const confidence = Math.max(58, Math.round(
    94 - options.traffic * 0.18 - (weatherFactor(options.weather) - 1) * 28
  ));
  return { eta, delay, crowd, confidence, factor };
}

function currentOptions() {
  const [h] = ($("departTime").value || "08:00").split(":").map(Number);
  return {
    day: $("dayType").value,
    hour: Number.isFinite(h) ? h : 8,
    traffic: Number($("trafficRange").value),
    weather: $("weatherSelect").value,
  };
}

function nextStop(bus) {
  const route = routeById(bus.routeId);
  const index = Math.min(
    route.stops.length - 1,
    Math.floor((bus.progress / 100) * route.stops.length)
  );
  return route.stops[index][0];
}

const driverOverrides = {}; // busId -> { label, cls, delay, message }
function statusFor(prediction, bus) {
  if (bus && driverOverrides[bus.id]) {
    const o = driverOverrides[bus.id];
    return { label: o.label, cls: o.cls };
  }
  if (prediction.delay >= 10) return { label: "DELAYED", cls: "pill-delayed" };
  if (prediction.eta <= 5) return { label: "ARRIVING SOON", cls: "pill-soon" };
  return { label: "ON TIME", cls: "pill-ontime" };
}

function crowdColor(crowd) {
  if (crowd >= 85) return "#dc2626";
  if (crowd >= 65) return "#d97706";
  return "#16a34a";
}
function crowdLabel(crowd) {
  if (crowd >= 85) return "Very crowded";
  if (crowd >= 65) return "Crowded";
  if (crowd >= 40) return "Moderate";
  return "Seats available";
}

// ---------- rendering ----------
function renderDestinationOptions() {
  const stops = [...new Set(ROUTES.flatMap((r) => r.stops.map((s) => s[0])))].sort();
  $("destinationSelect").innerHTML =
    `<option>All Stops</option>` +
    stops.map((s) => `<option>${escapeHTML(s)}</option>`).join("");
}

function renderRouteFilters() {
  $("routeFilters").innerHTML = ROUTES.map((route) => `
    <button type="button" class="filter ${route.id === selectedRouteId ? "active" : ""}"
      data-route="${route.id}">Route ${route.code}</button>
  `).join("");
}

function stopPoint(index, count) {
  const x = 70 + (index * (860 / Math.max(1, count - 1)));
  const y = 180 + Math.sin(index * 1.15) * 82;
  return { x, y };
}

function renderMap() {
  const route = routeById(selectedRouteId);
  const points = route.stops.map((_, i) => stopPoint(i, route.stops.length));
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");

  const stopsSVG = route.stops.map(([name], i) => {
    const p = points[i];
    const labelY = p.y < 180 ? p.y - 34 : p.y + 48;
    return `
      <circle cx="${p.x}" cy="${p.y}" r="13" fill="#fff" stroke="#0ea5a4" stroke-width="6"/>
      <text x="${p.x}" y="${labelY}" text-anchor="middle" font-size="19" font-weight="700" fill="#132238">${escapeHTML(name)}</text>`;
  }).join("");

  // place each live bus along the path by its progress
  const routeBuses = buses.filter((b) => b.routeId === selectedRouteId);
  const busesSVG = routeBuses.map((bus) => {
    const pos = (bus.progress / 100) * (points.length - 1);
    const i = Math.min(points.length - 2, Math.floor(pos));
    const t = pos - i;
    const x = points[i].x + (points[i + 1].x - points[i].x) * t;
    const y = points[i].y + (points[i + 1].y - points[i].y) * t;
    return `
      <g>
        <circle cx="${x}" cy="${y}" r="27" fill="#f59e0b" stroke="#0b1f3a" stroke-width="5"/>
        <text x="${x}" y="${y + 9}" text-anchor="middle" font-size="27">🚌</text>
      </g>`;
  }).join("");

  $("routeMap").innerHTML = `
    <path d="${pathD}" fill="none" stroke="#cbd5e1" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="${pathD}" fill="none" stroke="${route.color}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 16"/>
    ${stopsSVG}
    ${busesSVG}`;
  $("mapRouteName").textContent = `Route ${route.code} · ${route.name}`;
}

function visibleBuses() {
  return buses.filter((bus) => {
    if (destination === "All Stops") return true;
    return routeById(bus.routeId).stops.some(([name]) => name === destination);
  });
}

function renderBuses() {
  const options = currentOptions();
  const visible = visibleBuses();
  $("emptyState").hidden = visible.length > 0;

  $("busGrid").innerHTML = visible.map((bus) => {
    const route = routeById(bus.routeId);
    const prediction = predict(bus, options);
    const status = statusFor(prediction, bus);
    return `
      <article class="bus-card ${bus.id === selectedBusId ? "selected" : ""}"
        data-bus="${bus.id}" data-route="${bus.routeId}" tabindex="0" role="button"
        aria-label="Select bus ${escapeHTML(bus.number)}">
        <div class="bus-top">
          <span class="bus-icon">🚌</span>
          <div>
            <h3>Route ${route.code}</h3>
            <span class="route-name">${escapeHTML(bus.number)}</span>
          </div>
          <span class="pill ${status.cls}">${status.label}</span>
        </div>
        <p>📍 Next stop: <strong>${escapeHTML(nextStop(bus))}</strong></p>
        <p>⏱ AI ETA to college: <strong>${prediction.eta} min</strong>
           ${prediction.delay ? `· <strong>${prediction.delay} min delay</strong>` : "· on schedule"}</p>
        <div class="progress"><i style="width:${bus.progress}%"></i></div>
        <p>${Math.round(bus.progress)}% of route completed · Driver: ${escapeHTML(bus.driver)}</p>
        <div class="crowd">
          <span>👥 ${crowdLabel(prediction.crowd)}</span>
          <span class="crowd-bar"><i style="width:${prediction.crowd}%;background:${crowdColor(prediction.crowd)}"></i></span>
          <span>${prediction.crowd}%</span>
        </div>
      </article>`;
  }).join("");

  const avgDelay = Math.round(
    buses.reduce((sum, b) => sum + predict(b, options).delay, 0) / buses.length
  );
  $("statBuses").textContent = buses.length;
  $("statRoutes").textContent = ROUTES.length;
  $("statDelay").textContent = avgDelay + " min";
}


function delayReason(options, prediction) {
  const reasons = [];
  if (options.traffic >= 60) reasons.push("heavy traffic on the route");
  else if (options.traffic >= 35) reasons.push("moderate traffic");
  if (options.weather === "rain") reasons.push("rain slowing the bus");
  if (options.weather === "heavyRain") reasons.push("heavy rain and waterlogging risk");
  if (options.weather === "fog") reasons.push("fog reducing visibility");
  if ((options.hour >= 7 && options.hour < 9) || (options.hour >= 16 && options.hour < 18)) {
    reasons.push("peak-hour college crowd");
  }
  if (options.day === "exam") reasons.push("exam-day rush");
  if (!reasons.length) return "road is clear, bus is running normally";
  return reasons.join(" + ") + ` (expected delay ${prediction.delay} min)`;
}

function renderPrediction() {
  const options = currentOptions();
  const bus = buses.find((b) => b.id === selectedBusId) || buses[0];
  const route = routeById(bus.routeId);
  const prediction = predict(bus, options);

  // best bus on the same route = lowest ETA, crowd breaks ties
  const best = buses
    .filter((b) => b.routeId === bus.routeId)
    .map((b) => ({ bus: b, p: predict(b, options) }))
    .sort((a, b) => (a.p.eta + a.p.crowd / 10) - (b.p.eta + b.p.crowd / 10))[0];

  const leaveIn = Math.max(0, prediction.eta - 8);
  $("predictionResult").innerHTML = `
    <h3>Route ${route.code} · ${escapeHTML(bus.number)}</h3>
    <p>Next stop: <strong>${escapeHTML(nextStop(bus))}</strong></p>
    <div class="result-big">${prediction.eta} min</div>
    <p>Predicted time to reach college <strong>${escapeHTML(route.stops[route.stops.length - 1][0])}</strong></p>
    <div class="result-grid">
      <div><strong>${prediction.delay} min</strong><span>Expected delay</span></div>
      <div><strong>${prediction.crowd}%</strong><span>Crowd · ${crowdLabel(prediction.crowd)}</span></div>
      <div><strong>${prediction.confidence}%</strong><span>AI confidence</span></div>
      <div><strong>${leaveIn} min</strong><span>Leave home in</span></div>
    </div>
    <p class="recommendation">
      🤖 AI recommendation: Take bus <strong>${escapeHTML(best.bus.number)}</strong> —
      it reaches college fastest with the best seat availability on Route ${route.code}.
      ${prediction.delay >= 10 ? "Delay risk is high, so leave early." : "No major delay expected."}
      <br><strong>Delay reason:</strong> ${delayReason(options, prediction)}
    </p>
    <div class="detail-actions" style="margin-top:16px">
      <button class="btn btn-primary" type="button" data-action="notify">🔔 Notify Me</button>
      <button class="btn btn-ghost" type="button" data-action="voice">🔊 Voice Alert</button>
    </div>`;

  $("heroInsight").textContent =
    `Route ${route.code} bus ${bus.number} is near ${nextStop(bus)}. ` +
    `AI predicts ${prediction.eta} minutes to reach college with ${prediction.crowd}% crowd.`;
}

function renderChart() {
  const day = $("dayType").value;
  const hours = [7, 8, 9, 12, 13, 16, 17, 18];
  $("crowdChart").innerHTML = hours.map((hour) => {
    const crowd = crowdForecast(hour, day);
    const label = hour > 12 ? `${hour - 12} PM` : hour === 12 ? "12 PM" : `${hour} AM`;
    return `
      <div class="bar-wrap">
        <div class="bar" style="height:${crowd}%;background:${crowdColor(crowd)}"></div>
        <strong>${crowd}%</strong><span>${label}</span>
      </div>`;
  }).join("");
}

function renderAll() {
  renderRouteFilters();
  renderMap();
  renderBuses();
  renderPrediction();
  renderChart();
  renderArrivalBoard();
}

let toastTimer;
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3000);
}

// ---------- events ----------
$("routeFilters").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-route]");
  if (!btn) return;
  selectedRouteId = btn.dataset.route;
  const firstBus = buses.find((b) => b.routeId === selectedRouteId);
  if (firstBus) selectedBusId = firstBus.id;
  renderAll();
});

$("busGrid").addEventListener("click", (e) => {
  const card = e.target.closest(".bus-card");
  if (!card) return;
  selectedBusId = card.dataset.bus;
  selectedRouteId = card.dataset.route;
  renderAll();
  $("predict").scrollIntoView({ behavior: "smooth" });
});

$("searchBtn").addEventListener("click", () => {
  destination = $("destinationSelect").value;
  const match = visibleBuses()[0];
  if (match) {
    selectedBusId = match.id;
    selectedRouteId = match.routeId;
  }
  renderAll();
  $("live").scrollIntoView({ behavior: "smooth" });
  showToast(destination === "All Stops"
    ? "Showing all live buses."
    : `Showing college buses that stop at ${destination}.`);
});

$("trafficRange").addEventListener("input", (e) => {
  $("trafficLabel").textContent = e.target.value + "%";
  renderBuses();
  renderPrediction();
});
["dayType", "departTime", "weatherSelect"].forEach((id) => {
  $(id).addEventListener("change", () => {
    renderBuses();
    renderPrediction();
    renderChart();
  });
});
$("predictForm").addEventListener("submit", (e) => {
  e.preventDefault();
  renderAll();
  showToast("AI prediction updated.");
});

// ---------- live simulation ----------
setInterval(() => {
  buses.forEach((bus) => {
    bus.progress += 0.7 + Math.random() * 1.1;      // bus moves forward
    bus.crowd = Math.max(18, Math.min(97,
      bus.crowd + Math.round(Math.random() * 6 - 3))); // crowd changes
    if (bus.progress >= 100) {                       // reached final stop -> new trip
      bus.progress = 2;
      bus.crowd = 30 + Math.round(Math.random() * 25);
    }
  });
  renderMap();
  renderBuses();
  renderPrediction();
}, 3000);

// ---------- first render ----------
const etaSeconds = {};   // busId -> seconds until arrival at next stop
renderDestinationOptions();
renderAll();

// ============================================================
// RTC BUS unique features:
// 1) Live Arrival Board with seconds countdown
// 2) Arrival Entry register (saved in browser + CSV download)
// ============================================================

function busEtaSeconds(bus) {
  if (etaSeconds[bus.id] === undefined) {
    etaSeconds[bus.id] = Math.max(35, predict(bus, currentOptions()).eta * 60
      - Math.floor(Math.random() * 45));
  }
  return etaSeconds[bus.id];
}
function formatCountdown(totalSeconds) {
  const m = Math.floor(totalSeconds / 60);
  const sec = totalSeconds % 60;
  return String(m).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
}
function expectedClock(totalSeconds) {
  const d = new Date(Date.now() + totalSeconds * 1000);
  return d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
}

function renderArrivalBoard() {
  const rows = [...buses]
    .sort((a, b) => busEtaSeconds(a) - busEtaSeconds(b))
    .map((bus) => {
      const route = routeById(bus.routeId);
      const prediction = predict(bus, currentOptions());
      const status = statusFor(prediction, bus);
      const secs = busEtaSeconds(bus);
      return `
        <tr>
          <td>🚌 ${escapeHTML(bus.number)}</td>
          <td>Route ${route.code}<br><small>${escapeHTML(route.name)}</small></td>
          <td>${escapeHTML(nextStop(bus))}</td>
          <td>${expectedClock(secs)}</td>
          <td><span class="countdown ${secs <= 60 ? "urgent" : ""}"
                data-countdown="${bus.id}">${formatCountdown(secs)}</span></td>
          <td><span class="pill ${status.cls}">${status.label}</span></td>
        </tr>`;
    }).join("");
  document.getElementById("arrivalBoardBody").innerHTML = rows;
}

// tick every 1 second: clock + countdowns
setInterval(() => {
  const clock = document.getElementById("liveClock");
  if (clock) {
    clock.textContent = new Date().toLocaleTimeString("en-IN", { hour12: false });
  }
  buses.forEach((bus) => {
    etaSeconds[bus.id] = busEtaSeconds(bus) - 1;
    if (etaSeconds[bus.id] <= 0) {
      // bus reached the stop -> start countdown for the next stretch
      etaSeconds[bus.id] = Math.max(45, predict(bus, currentOptions()).eta * 60);
      renderArrivalBoard();
    }
    const cell = document.querySelector(`[data-countdown="${bus.id}"]`);
    if (cell) {
      cell.textContent = formatCountdown(etaSeconds[bus.id]);
      cell.classList.toggle("urgent", etaSeconds[bus.id] <= 60);
    }
  });
}, 1000);

// ---------- Arrival Entry register ----------
const ENTRY_KEY = "rtc_bus_entries_v1";
let entries = loadEntries();

function loadEntries() {
  try {
    const saved = JSON.parse(localStorage.getItem(ENTRY_KEY));
    if (Array.isArray(saved)) {
      // Drop old sample buses from earlier versions; keep only the
      // two real buses so the register never shows duplicate/old names.
      const real = saved.filter((e) => ["Cab 28", "Bus 34"].includes(e.bus));
      if (real.length) return real;
    }
  } catch (e) { /* use samples below */ }
  return [
    { id: "entry-sample-1", bus: "Cab 28", stop: "Rathinam College",
      time: "08:40:00", status: "Arrived", by: "Transport Office",
      remarks: "Demo entry · real morning timing", date: new Date().toLocaleDateString("en-IN") },
    { id: "entry-sample-2", bus: "Bus 34", stop: "Rathinam College",
      time: "08:30:00", status: "Arrived", by: "Route Incharge",
      remarks: "Demo entry · real morning timing", date: new Date().toLocaleDateString("en-IN") },
  ];
}
function saveEntries() {
  try { localStorage.setItem(ENTRY_KEY, JSON.stringify(entries)); } catch (e) {}
}

function renderEntryOptions() {
  document.getElementById("entryBus").innerHTML =
    buses.map((b) => `<option>${escapeHTML(b.number)}</option>`).join("");
  const stops = [...new Set(ROUTES.flatMap((r) => r.stops.map((s) => s[0])))];
  document.getElementById("entryStop").innerHTML =
    stops.map((s) => `<option>${escapeHTML(s)}</option>`).join("");
  const now = new Date();
  document.getElementById("entryTime").value =
    now.toTimeString().slice(0, 8);
}

function renderEntries() {
  const list = document.getElementById("entryList");
  document.getElementById("entryCount").textContent =
    entries.length ? `(${entries.length})` : "";
  document.getElementById("entryEmpty").hidden = entries.length > 0;
  list.innerHTML = entries.map((entry) => `
    <article class="entry-item">
      <div class="entry-time">${escapeHTML(entry.time)}</div>
      <div>
        <h4>🚌 ${escapeHTML(entry.bus)}
          <span class="status-chip status-${escapeHTML(entry.status.toLowerCase())}">
            ${escapeHTML(entry.status.toUpperCase())}</span>
        </h4>
        <p>📍 ${escapeHTML(entry.stop)} · ${escapeHTML(entry.date || "")}</p>
        <p>Entered by: ${escapeHTML(entry.by)}${entry.remarks ? " · " + escapeHTML(entry.remarks) : ""}</p>
      </div>
      <button class="entry-delete" type="button" data-delete-entry="${escapeHTML(entry.id)}"
        aria-label="Delete entry">×</button>
    </article>`).join("");
}

document.getElementById("entryForm").addEventListener("submit", (e) => {
  e.preventDefault();
  entries.unshift({
    id: "entry-" + Date.now(),
    bus: document.getElementById("entryBus").value,
    stop: document.getElementById("entryStop").value,
    time: document.getElementById("entryTime").value,
    status: document.getElementById("entryStatus").value,
    by: document.getElementById("entryBy").value.trim(),
    remarks: document.getElementById("entryRemarks").value.trim(),
    date: new Date().toLocaleDateString("en-IN"),
  });
  saveEntries();
  renderEntries();
  showToast("Arrival entry added.");
  e.target.reset();
  renderEntryOptions();
});

document.getElementById("entryList").addEventListener("click", (e) => {
  const btn = e.target.closest("[data-delete-entry]");
  if (!btn) return;
  entries = entries.filter((entry) => entry.id !== btn.dataset.deleteEntry);
  saveEntries();
  renderEntries();
  showToast("Entry deleted.");
});

document.getElementById("clearEntries").addEventListener("click", () => {
  entries = [];
  saveEntries();
  renderEntries();
  showToast("All entries cleared.");
});

document.getElementById("exportCsv").addEventListener("click", () => {
  const header = "Date,Bus,Stop,Arrival Time,Status,Entered By,Remarks";
  const rows = entries.map((e) =>
    [e.date, e.bus, e.stop, e.time, e.status, e.by, e.remarks]
      .map((v) => `"${String(v ?? "").replaceAll('"', '""')}"`).join(","));
  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "rtc-bus-arrival-entries.csv";
  link.click();
  URL.revokeObjectURL(link.href);
  showToast("CSV downloaded.");
});

// first render of the new sections
renderEntryOptions();
renderEntries();
renderArrivalBoard();

// ============================================================
// Opening animation, scroll reveal, notify + voice alert
// ============================================================
function hideSplash() {
  const splash = document.getElementById("splash");
  if (splash) splash.classList.add("hide");
}
// Hide on a timer that does not wait for every image to finish loading,
// so the opening animation can never stop halfway and trap the page.
setTimeout(hideSplash, 6000);
window.addEventListener("load", () => setTimeout(hideSplash, 400));
// Clicking the opening screen skips it immediately.
const splashEl = document.getElementById("splash");
if (splashEl) splashEl.addEventListener("click", hideSplash);

const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("revealed");
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.12 });
document.querySelectorAll("section, .bus-card, .how article, .gallery figure")
  .forEach((el) => { el.classList.add("reveal"); revealObserver.observe(el); });

document.getElementById("predictionResult").addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const bus = buses.find((b) => b.id === selectedBusId) || buses[0];
  const prediction = predict(bus, currentOptions());
  const message =
    `${bus.number} is near ${nextStop(bus)}. ` +
    `It will reach college in about ${prediction.eta} minutes. ` +
    `Crowd level is ${prediction.crowd} percent.`;

  if (btn.dataset.action === "voice") {
    speakTamilGirl(message);
    showToast("Playing Tamil girl voice alert.");
    return;
  }

  // Notify Me: remember favourite bus + browser notification if allowed
  try { localStorage.setItem("rtc_bus_favourite", bus.id); } catch (err) {}
  if ("Notification" in window) {
    const permission = Notification.permission === "default"
      ? await Notification.requestPermission()
      : Notification.permission;
    if (permission === "granted") {
      new Notification("RTC BUS Alert", { body: message, icon: "images/logo.png" });
      showToast("Alert set. We will notify you about this bus.");
      return;
    }
  }
  showToast("Favourite bus saved. Alert: " + message);
});

// ============================================================
// Royal Smart Features: leave alarm, seat map, bus pass, tour
// ============================================================
let leaveAlarmTimer = null;

function selectedBus() {
  return buses.find((b) => b.id === selectedBusId) || buses[0];
}
function leavePlan() {
  const bus = selectedBus();
  const prediction = predict(bus, currentOptions());
  const walk = Math.max(1, Number(document.getElementById("walkMinutes").value) || 8);
  const leaveIn = Math.max(0, prediction.eta - walk);
  const leaveAt = new Date(Date.now() + leaveIn * 60000);
  return { bus, prediction, walk, leaveIn, leaveAt };
}
function renderRoyalFeatures() {
  const plan = leavePlan();
  const timeText = plan.leaveAt.toLocaleTimeString("en-IN", {
    hour: "2-digit", minute: "2-digit"
  });
  document.getElementById("leaveAlarmText").innerHTML =
    `<strong>${escapeHTML(plan.bus.number)}</strong> reaches college in ` +
    `<strong>${plan.prediction.eta} min</strong>. You need ${plan.walk} min to reach your stop, ` +
    `so leave home at <strong>${timeText}</strong> ` +
    `(${plan.leaveIn === 0 ? "leave now!" : `in ${plan.leaveIn} minutes`}).`;

  const totalSeats = 40;
  const taken = Math.round((plan.prediction.crowd / 100) * totalSeats);
  const free = totalSeats - taken;
  document.getElementById("seatMapText").innerHTML =
    `<strong>${escapeHTML(plan.bus.number)}</strong> · ${plan.prediction.crowd}% full · ` +
    `<strong>${free} seats free</strong> out of ${totalSeats}.`;
  document.getElementById("seatMap").innerHTML =
    `<span class="seat driver-seat" title="Driver"></span>` +
    Array.from({ length: totalSeats }, (_, i) =>
      `<span class="seat ${i < taken ? "taken" : "free"}" title="Seat ${i + 1}"></span>`
    ).join("");
}
function drawPassCode() {
  const canvas = document.getElementById("passQr");
  const ctx = canvas.getContext("2d");
  const route = document.getElementById("passRouteSelect").value;
  const seedText = `MANO G|RTC2026BAM047|${route}`;
  let seed = 0;
  for (const ch of seedText) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  ctx.fillStyle = "#fff7dd";
  ctx.fillRect(0, 0, 132, 132);
  ctx.fillStyle = "#160a24";
  const cell = 6;
  for (let y = 0; y < 22; y++) {
    for (let x = 0; x < 22; x++) {
      if (rand() > 0.52) ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  // finder squares like a real QR code
  [[0, 0], [15, 0], [0, 15]].forEach(([x, y]) => {
    ctx.fillStyle = "#160a24";
    ctx.fillRect(x * cell, y * cell, cell * 7, cell * 7);
    ctx.fillStyle = "#fff7dd";
    ctx.fillRect((x + 1) * cell, (y + 1) * cell, cell * 5, cell * 5);
    ctx.fillStyle = "#9b1239";
    ctx.fillRect((x + 2) * cell, (y + 2) * cell, cell * 3, cell * 3);
  });
  document.getElementById("passRoute").textContent = "Route: " + route;
}
document.getElementById("walkMinutes").addEventListener("input", renderRoyalFeatures);
document.getElementById("passRouteSelect").addEventListener("change", drawPassCode);
document.getElementById("setAlarmBtn").addEventListener("click", async () => {
  const plan = leavePlan();
  clearTimeout(leaveAlarmTimer);
  const message =
    `Leave home now for ${plan.bus.number}. It reaches college in about ${plan.prediction.eta} minutes.`;
  if (plan.leaveIn === 0) {
    showToast(message);
  } else {
    leaveAlarmTimer = setTimeout(() => {
      showToast(message);
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("RTC BUS Leave Home Alarm", { body: message, icon: "images/logo.png" });
      }
      speakTamilGirl(message);
    }, plan.leaveIn * 60000);
    showToast(`Alarm set. We will alert you in ${plan.leaveIn} minutes.`);
  }
  if ("Notification" in window && Notification.permission === "default") {
    await Notification.requestPermission();
  }
});
document.getElementById("tamilVoiceBtn").addEventListener("click", () => {
  const plan = leavePlan();
  const text =
    `Vanakkam ANBU. ${plan.bus.number} innum ${plan.prediction.eta} nimishathula college vandhurum. ` +
    `Bus ${plan.prediction.crowd} percent full. ` +
    (plan.leaveIn === 0 ? "Ippo udane kelambunga." : `Neenga ${plan.leaveIn} nimishathula kelambanum.`);
  speakTamilGirl(text);
  showToast(text);
});
document.getElementById("downloadPassBtn").addEventListener("click", () => {
  const route = document.getElementById("passRouteSelect").value;
  const canvas = document.createElement("canvas");
  canvas.width = 900; canvas.height = 520;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 900, 520);
  grad.addColorStop(0, "#160a24"); grad.addColorStop(0.55, "#4a0e2a"); grad.addColorStop(1, "#101a44");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 900, 520);
  ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 8; ctx.strokeRect(18, 18, 864, 484);
  ctx.fillStyle = "#f6e27a";
  ctx.font = "bold 54px Georgia";
  ctx.fillText("RTC BUS", 60, 105);
  ctx.font = "30px Georgia"; ctx.fillStyle = "#fff7dd";
  ctx.fillText("Digital Student Bus Pass", 60, 155);
  ctx.font = "bold 46px Georgia";
  ctx.fillText("MANO G", 60, 250);
  ctx.font = "30px Arial";
  ctx.fillText("Batch 2026-2030", 60, 305);
  ctx.fillText("ID: RTC2026BAM047", 60, 355);
  ctx.fillText(route, 60, 425);
  ctx.drawImage(document.getElementById("passQr"), 700, 300, 150, 150);
  const a = document.createElement("a");
  a.href = canvas.toDataURL("image/png");
  a.download = "MANO-G-RTC-BUS-Pass.png";
  a.click();
  showToast("Digital bus pass downloaded.");
});

// Guided demo tour for presentation day
const tourSteps = [
  ["live", "1. Live Route Map", "Cab 28 and Bus 34 real routes move live on the map. Select a route to see its buses."],
  ["timetable", "2. Real Timetables", "Cab 28 starts Kanakkampalayam 6:50 AM. Bus 34 starts Tirupur Old Bus Stand 6:15 AM."],
  ["arrivals", "3. Live Arrival Board", "Every bus has a seconds countdown, expected time and status, like a railway station board."],
  ["entry", "4. Arrival Entry Register", "Transport office can record arrivals and download the register as CSV."],
  ["predict", "5. AI Prediction", "AI predicts ETA, delay, crowd, confidence, delay reason and the best bus to take."],
  ["royal-features", "6. Royal Smart Features", "Leave-home alarm, live seat map, digital student bus pass and Tamil voice announcement."],
  ["gallery", "7. Campus and Buses", "Rathinam Technical Campus logo, campus photo and college buses complete the project."],
];
let tourIndex = -1;
function showTourStep() {
  const box = document.getElementById("tourBox");
  if (tourIndex < 0 || tourIndex >= tourSteps.length) {
    box.hidden = true;
    tourIndex = -1;
    return;
  }
  const [id, title, text] = tourSteps[tourIndex];
  document.getElementById(id).scrollIntoView({ behavior: "smooth", block: "start" });
  document.getElementById("tourTitle").textContent = title;
  document.getElementById("tourText").textContent = text;
  document.getElementById("tourNextBtn").textContent =
    tourIndex === tourSteps.length - 1 ? "Finish" : "Next";
  box.hidden = false;
}
document.getElementById("demoTourBtn").addEventListener("click", () => {
  tourIndex = 0;
  showTourStep();
});
document.getElementById("tourNextBtn").addEventListener("click", () => {
  tourIndex += 1;
  showTourStep();
});
document.getElementById("tourStopBtn").addEventListener("click", () => {
  tourIndex = -1;
  showTourStep();
});

renderRoyalFeatures();
drawPassCode();
setInterval(renderRoyalFeatures, 3000);

// Driver Mode: publish a live status update students can see
document.getElementById("driverForm").addEventListener("submit", (e) => {
  e.preventDefault();
  if (document.getElementById("driverPin").value !== "28034") {
    document.getElementById("driverNote").textContent =
      "Wrong Driver PIN. Demo PIN is 28034.";
    showToast("Wrong Driver PIN.");
    return;
  }
  const busId = document.getElementById("driverBus").value;
  const [label, cls] = document.getElementById("driverStatus").value.split("|");
  const delay = Number(document.getElementById("driverDelay").value) || 0;
  const message = document.getElementById("driverMessage").value.trim();
  const bus = buses.find((b) => b.id === busId);
  driverOverrides[busId] = { label, cls, delay, message };
  const announcement =
    `📢 ${bus.number}: ${label}` +
    (delay ? ` · ${delay} min delay` : "") +
    (message ? ` · ${message}` : "") +
    ` · Updated ${new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`;
  document.getElementById("announcementText").textContent = announcement;
  document.getElementById("driverNote").textContent = announcement;
  renderAll();
  showToast("Live update published. Arrival board-la paarunga.");
  speakTamilGirl(`${bus.number} update. ${label}. ${message || ""}`);
});
document.getElementById("driverClearBtn").addEventListener("click", () => {
  const busId = document.getElementById("driverBus").value;
  delete driverOverrides[busId];
  document.getElementById("driverNote").textContent = "Driver update cleared. AI prediction status is live again.";
  renderAll();
  showToast("Driver update cleared.");
});

// ============================================================
// Ask RTC AI (Tanglish chat) + Live Analytics + Route Timeline
// ============================================================
function busByName(text) {
  const lower = text.toLowerCase();
  if (lower.includes("34")) return buses.find((b) => b.number === "Bus 34");
  if (lower.includes("28") || lower.includes("cab")) return buses.find((b) => b.number === "Cab 28");
  return selectedBus();
}
function aiAnswer(question) {
  const q = question.toLowerCase();
  const bus = busByName(q);
  const route = routeById(bus.routeId);
  const prediction = predict(bus, currentOptions());
  const freeSeats = Math.round(40 * (1 - prediction.crowd / 100));
  if (q.includes("evening") || q.includes("return") || q.includes("saayangaalam")) {
    return bus.number === "Cab 28"
      ? "Cab 28 evening 5:30 PM Rathinam-la start aagi, Sulur, Mangalam, Tirupur vazhiya 8:20 PM Kanakkampalayam reach aagum."
      : "Bus 34 evening 5:25 PM Rathinam-la start aagi, L&T Bypass, Sulur, Palladam vazhiya 8:00 PM Tirupur Old Bus Stand reach aagum.";
  }
  if (q.includes("seat") || q.includes("crowd") || q.includes("koottam")) {
    return `${bus.number} ippo ${prediction.crowd}% full. Approximately ${freeSeats} seats free irukku. Seat map section-la paakalaam.`;
  }
  if (q.includes("kelamb") || q.includes("leave") || q.includes("poaganum")) {
    const plan = leavePlan();
    return `Neenga ${plan.leaveIn === 0 ? "ippo udane" : plan.leaveIn + " nimishathula"} kelambanum. ` +
      `${plan.bus.number} college reach aaga ${plan.prediction.eta} minutes aagum.`;
  }
  if (q.includes("delay") || q.includes("late") || q.includes("traffic")) {
    return `${bus.number} expected delay ${prediction.delay} minutes. Reason: ${delayReason(currentOptions(), prediction)}.`;
  }
  if (q.includes("route") || q.includes("stop") || q.includes("vazhi")) {
    return `${bus.number} route: ${route.stops.map((s) => s[0]).join(" → ")}.`;
  }
  if (q.includes("time") || q.includes("eppo") || q.includes("varum") || q.includes("when")) {
    const start = bus.number === "Cab 28"
      ? "Morning 6:50 AM Kanakkampalayam start, 8:40 AM college reach."
      : "Morning 6:15 AM Tirupur Old Bus Stand start, 8:30 AM college reach.";
    return `${start} Ippo bus ${nextStop(bus)} pakkathula irukku, college reach aaga AI prediction ${prediction.eta} minutes.`;
  }
  return `Puriyudhu ANBU. ${bus.number} ippo ${nextStop(bus)} pakkathula irukku, ` +
    `college reach aaga ${prediction.eta} minutes, crowd ${prediction.crowd}%. ` +
    `Vera kelvi kelunga: “seat irukka?”, “delay aaguma?”, “evening time enna?”`;
}
function addChatMessage(text, who) {
  const box = document.getElementById("chatBox");
  const div = document.createElement("div");
  div.className = "chat-msg " + who;
  div.textContent = text;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}
function askAi(question) {
  if (!question.trim()) return;
  addChatMessage(question, "user");
  const answer = aiAnswer(question);
  setTimeout(() => addChatMessage(answer, "ai"), 450);
}
document.getElementById("chatForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = document.getElementById("chatInput");
  askAi(input.value);
  input.value = "";
});
document.querySelectorAll("[data-question]").forEach((btn) => {
  btn.addEventListener("click", () => askAi(btn.dataset.question));
});

function renderAnalytics() {
  const options = currentOptions();
  const cards = buses.map((bus) => {
    const prediction = predict(bus, options);
    const freeSeats = Math.round(40 * (1 - prediction.crowd / 100));
    const status = statusFor(prediction, bus);
    return `
      <article class="analytics-card">
        <span class="pill ${status.cls}">${status.label}</span>
        <h3>${escapeHTML(bus.number)}</h3>
        <div class="analytics-numbers">
          <div><strong>${prediction.eta} min</strong><span>ETA to college</span></div>
          <div><strong>${prediction.delay} min</strong><span>Delay</span></div>
          <div><strong>${prediction.crowd}%</strong><span>Crowd</span></div>
          <div><strong>${freeSeats}</strong><span>Free seats</span></div>
          <div><strong>${prediction.confidence}%</strong><span>AI confidence</span></div>
          <div><strong>${Math.round(bus.progress)}%</strong><span>Route completed</span></div>
        </div>
        <div class="progress"><i style="width:${bus.progress}%"></i></div>
        <p>Next stop: <strong>${escapeHTML(nextStop(bus))}</strong></p>
      </article>`;
  }).join("");
  document.getElementById("analyticsGrid").innerHTML = cards;

  const renderTimeline = (bus, elementId) => {
    const route = routeById(bus.routeId);
    const currentIndex = Math.min(
      route.stops.length - 1,
      Math.floor((bus.progress / 100) * route.stops.length));
    document.getElementById(elementId).innerHTML = route.stops.map((stop, i) => `
      <div class="timeline-stop ${i < currentIndex ? "done" : i === currentIndex ? "current" : ""}">
        <span class="timeline-dot">${i === currentIndex ? "🚌" : i < currentIndex ? "✓" : "●"}</span>
        <strong>${escapeHTML(stop[0])}</strong>
      </div>`).join("");
  };
  renderTimeline(buses.find((b) => b.number === "Cab 28"), "timelineCab28");
  renderTimeline(buses.find((b) => b.number === "Bus 34"), "timelineBus34");
}
renderAnalytics();
setInterval(renderAnalytics, 3000);

// ============================================================
// V5 Unique: Immersive Journey Mode + tilt + cursor + theme
// ============================================================
let journeyRunning = false;
let journeyProgress = 0;
let journeyLastTime = null;
let journeyVoice = false;
let journeyLastStop = -1;

function journeyBus() {
  return buses.find((b) => b.id === document.getElementById("journeyRoute").value) || buses[0];
}
function renderJourney() {
  const bus = journeyBus();
  const route = routeById(bus.routeId);
  const prediction = predict(bus, currentOptions());
  const freeSeats = Math.round(40 * (1 - prediction.crowd / 100));
  const stopIndex = Math.min(route.stops.length - 1,
    Math.floor((journeyProgress / 100) * route.stops.length));
  document.getElementById("journeyBus").style.left =
    `calc(${4 + journeyProgress * 0.88}% - 34px)`;
  document.getElementById("journeyStops").innerHTML = route.stops.map((stop, i) => {
    const left = 4 + (i / (route.stops.length - 1)) * 88;
    return `<span class="journey-stop ${i < stopIndex ? "done" : i === stopIndex ? "current" : ""}"
      style="left:${left}%"><i></i><b>${escapeHTML(stop[0])}</b></span>`;
  }).join("");
  const speed = journeyRunning ? Math.round(34 + Math.sin(journeyProgress / 7) * 12) : 0;
  document.getElementById("journeySpeed").textContent = `${speed} km/h`;
  document.getElementById("journeyNext").textContent = route.stops[stopIndex][0];
  document.getElementById("journeyEta").textContent =
    `${Math.max(0, Math.round(prediction.eta * (1 - journeyProgress / 100)))} min`;
  document.getElementById("journeySeat").textContent = freeSeats;
  if (journeyRunning && stopIndex !== journeyLastStop) {
    journeyLastStop = stopIndex;
    const text = stopIndex === route.stops.length - 1
      ? `${bus.number} Rathinam College reach aayiduchu. Journey complete! 🎉`
      : `${bus.number} ippo ${route.stops[stopIndex][0]} pakkam pogudhu. College reach aaga ${document.getElementById("journeyEta").textContent}.`;
    document.getElementById("journeyNarration").textContent = text;
    if (journeyVoice) speakTamilGirl(text);
  }
}
function journeyFrame(timestamp) {
  if (!journeyRunning) return;
  if (journeyLastTime === null) journeyLastTime = timestamp;
  const elapsed = timestamp - journeyLastTime;
  journeyLastTime = timestamp;
  journeyProgress += elapsed / 240; // full journey in about 24 seconds
  if (journeyProgress >= 100) {
    journeyProgress = 100;
    journeyRunning = false;
    document.getElementById("journeyStartBtn").textContent = "↻ Replay Journey";
  }
  renderJourney();
  if (journeyRunning) requestAnimationFrame(journeyFrame);
}
document.getElementById("journeyStartBtn").addEventListener("click", (e) => {
  if (journeyProgress >= 100) {
    journeyProgress = 0;
    journeyLastStop = -1;
  }
  journeyRunning = !journeyRunning;
  journeyLastTime = null;
  e.currentTarget.textContent = journeyRunning ? "⏸ Pause Journey" : "▶ Start Journey";
  if (journeyRunning) requestAnimationFrame(journeyFrame);
  renderJourney();
});
document.getElementById("journeyRoute").addEventListener("change", () => {
  journeyProgress = 0;
  journeyLastStop = -1;
  journeyRunning = false;
  document.getElementById("journeyStartBtn").textContent = "▶ Start Journey";
  renderJourney();
});
document.getElementById("journeyVoiceBtn").addEventListener("click", (e) => {
  journeyVoice = !journeyVoice;
  e.currentTarget.textContent = journeyVoice ? "🔊 Voice: On" : "🔊 Voice: Off";
  showToast(journeyVoice ? "Journey voice on." : "Journey voice off.");
});
renderJourney();

// 3D tilt cards + cursor glow + scroll progress + royal theme
document.querySelectorAll(".bus-card, .royal-card, .analytics-card, .command-item, .timetable-card")
  .forEach((card) => {
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform =
        `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-4px)`;
    });
    card.addEventListener("mouseleave", () => { card.style.transform = ""; });
  });
window.addEventListener("mousemove", (e) => {
  const glow = document.getElementById("cursorGlow");
  glow.style.left = e.clientX + "px";
  glow.style.top = e.clientY + "px";
});
window.addEventListener("scroll", () => {
  const max = document.documentElement.scrollHeight - innerHeight;
  document.getElementById("scrollProgress").style.width =
    `${max > 0 ? (scrollY / max) * 100 : 0}%`;
}, { passive: true });
document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("royal-dark");
  showToast(document.body.classList.contains("royal-dark")
    ? "Royal dark theme on 👑" : "Premium light theme on ✨");
});

// V6 UI/UX: staggered scroll reveal, hero parallax, magnetic buttons
(() => {
  const revealTargets = document.querySelectorAll(
    "main > section, .command-item, .bus-card, .royal-card, .analytics-card, " +
    ".timetable-card, .how article, .gallery figure");
  revealTargets.forEach((el, index) => {
    el.classList.add("reveal-item");
    el.style.transitionDelay = `${Math.min(index % 6, 5) * 70}ms`;
  });
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("revealed");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add("revealed"));
  }

  const hero = document.querySelector(".hero");
  if (hero) {
    hero.addEventListener("mousemove", (e) => {
      const rect = hero.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      hero.style.setProperty("--hero-x", `${x * 18}px`);
      hero.style.setProperty("--hero-y", `${y * 14}px`);
      const card = hero.querySelector(".hero-photo-card");
      if (card) card.style.translate = `${x * -14}px ${y * -10}px`;
    });
  }

  document.querySelectorAll(".btn-primary").forEach((btn) => {
    btn.addEventListener("mousemove", (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.translate = `${x * 0.08}px ${y * 0.16}px`;
    });
    btn.addEventListener("mouseleave", () => { btn.style.translate = ""; });
  });
})();

// V8 Hacker Entry: matrix rain + progress counter
(() => {
  const canvas = document.getElementById("matrixRain");
  const splash = document.getElementById("splash");
  const percent = document.getElementById("splashPercent");
  if (!canvas || !splash) return;
  const ctx = canvas.getContext("2d");
  const chars = "01RTCBUS28 34AI<>/\\|#$%&@";
  let columns = [];
  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    columns = Array.from({ length: Math.floor(canvas.width / 18) },
      () => Math.random() * -40);
  };
  resize();
  addEventListener("resize", resize);
  const draw = () => {
    if (splash.classList.contains("hide")) return;
    ctx.fillStyle = "rgba(0,5,2,.16)";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = "16px monospace";
    columns.forEach((y, i) => {
      const char = chars[Math.floor(Math.random() * chars.length)];
      ctx.fillStyle = Math.random() > .94 ? "#d1fae5" : "#08df9c";
      ctx.fillText(char, i * 18, y * 18);
      columns[i] = y * 18 > canvas.height && Math.random() > .975 ? 0 : y + 1;
    });
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
  const started = performance.now();
  const tick = (now) => {
    const value = Math.min(100, Math.round(((now - started) / 5600) * 100));
    if (percent) percent.textContent = value + "%";
    if (value < 100 && !splash.classList.contains("hide")) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();

// ============================================================
// V9 All-in-One: PWA install, Tamil toggle, Survey chart, SOS
// ============================================================
let deferredInstallPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
});
document.getElementById("installAppBtn").addEventListener("click", async () => {
  if (deferredInstallPrompt) {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
  } else {
    showToast("Chrome menu-la 'Install app' illa 'Add to Home screen' click pannunga.");
  }
});
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}

const tamilText = {
  "Live Buses": "நேரடி பேருந்துகள்",
  "Arrival Board": "வருகை பலகை",
  "Arrival Entry": "வருகை பதிவு",
  "AI Prediction": "AI கணிப்பு",
  "How AI Works": "AI எப்படி வேலை செய்கிறது",
  "Track Bus": "பேருந்தைக் கண்காணி",
  "Your college bus is coming.": "உங்கள் கல்லூரி பேருந்து வருகிறது.",
  "Know exactly when.": "எப்போது என்று சரியாகத் தெரியும்.",
  "Find My College Bus": "என் பேருந்தைக் கண்டுபிடி",
  "College buses live": "நேரடி கல்லூரி பேருந்துகள்",
  "Routes": "வழித்தடங்கள்",
  "Avg. delay": "சராசரி தாமதம்",
  "Live Route Map": "நேரடி வழித்தட வரைபடம்",
  "Bus Arrival Entry": "பேருந்து வருகை பதிவு",
  "When should I leave home?": "நான் எப்போது வீட்டை விட்டு கிளம்ப வேண்டும்?",
  "How the AI works": "AI எப்படி வேலை செய்கிறது",
  "Student Survey Results": "மாணவர் கணக்கெடுப்பு முடிவுகள்",
  "SOS / Transport Help": "SOS / போக்குவரத்து உதவி",
  "Send SOS Alert": "SOS எச்சரிக்கை அனுப்பு",
  "Install App": "ஆப் நிறுவு",
  "Presentation Mode": "விளக்கக்காட்சி முறை",
  "Performance": "செயல்திறன்",
  "Immersive Journey Mode": "பயண அனுபவ முறை",
  "Ask RTC AI": "RTC AI-யிடம் கேளுங்கள்",
  "Live Analytics": "நேரடி பகுப்பாய்வு",
  "Driver Mode": "ஓட்டுநர் முறை",
  "Royal Smart Features": "சிறப்பு அம்சங்கள்",
  "Our College Bus": "எங்கள் கல்லூரி பேருந்து",
  "Our Campus & Buses": "எங்கள் வளாகம் மற்றும் பேருந்துகள்",
  "Real System Architecture": "உண்மையான அமைப்பு கட்டமைப்பு",
  "Start Journey": "பயணத்தைத் தொடங்கு",
  "Publish Live Update": "நேரடி புதுப்பிப்பை வெளியிடு",
  "Clear Update": "புதுப்பிப்பை நீக்கு",
  "Update Survey Chart": "கணக்கெடுப்பு விளக்கப்படத்தைப் புதுப்பி",
  "Select bus": "பேருந்தைத் தேர்ந்தெடுக்கவும்",
  "Status": "நிலை",
  "Delay (minutes)": "தாமதம் (நிமிடங்கள்)",
  "Announcement message": "அறிவிப்பு செய்தி",
  "Driver PIN": "ஓட்டுநர் PIN",
  "Total students surveyed": "கணக்கெடுக்கப்பட்ட மொத்த மாணவர்கள்",
  "Wait more than 10 minutes": "10 நிமிடங்களுக்கு மேல் காத்திருத்தல்",
  "Missed bus at least once": "குறைந்தது ஒரு முறை பேருந்தைத் தவறவிட்டது",
  "Late to class due to bus": "பேருந்தால் வகுப்பிற்கு தாமதம்",
  "Will use live bus tracking": "நேரடி பேருந்து கண்காணிப்பைப் பயன்படுத்துவார்கள்"
};
let tamilMode = false;
document.getElementById("languageToggle").addEventListener("click", () => {
  tamilMode = !tamilMode;
  const reverse = Object.fromEntries(
    Object.entries(tamilText).map(([en, ta]) => [ta, en]));
  const map = tamilMode ? tamilText : reverse;
  document.querySelectorAll("a, button, h1, h2, h3, span, strong, label").forEach((el) => {
    if (el.children.length) return;
    const text = el.textContent.trim();
    if (map[text]) el.textContent = map[text];
    Object.entries(map).forEach(([from, to]) => {
      if (text.includes(from) && text.length < 80) {
        el.textContent = text.replace(from, to);
      }
    });
  });
  document.documentElement.lang = tamilMode ? "ta" : "en";
  showToast(tamilMode ? "தமிழ் mode on." : "English mode on.");
});

function renderSurveyChart() {
  const total = Math.max(1, Number(document.getElementById("surveyTotal").value) || 10);
  const rows = [
    ["Wait more than 10 minutes", "surveyWait"],
    ["Missed bus at least once", "surveyMissed"],
    ["Late to class due to bus", "surveyLate"],
    ["Will use live bus tracking", "surveyUse"]
  ];
  document.getElementById("surveyBars").innerHTML = rows.map(([label, id]) => {
    const value = Math.min(total, Math.max(0, Number(document.getElementById(id).value) || 0));
    const percent = Math.round((value / total) * 100);
    return `<div class="survey-row">
      <div><strong>${label}</strong><span>${value}/${total} students</span></div>
      <div class="survey-track"><i style="width:${percent}%"></i></div>
      <b>${percent}%</b>
    </div>`;
  }).join("");
}
document.getElementById("surveyForm").addEventListener("submit", (e) => {
  e.preventDefault();
  renderSurveyChart();
  const values = ["surveyTotal", "surveyWait", "surveyMissed", "surveyLate", "surveyUse"]
    .map((id) => document.getElementById(id).value);
  localStorage.setItem("rtc_bus_survey_v1", JSON.stringify(values));
  document.getElementById("surveyNote").textContent =
    "Survey chart updated and saved in this browser.";
  showToast("Survey chart ready.");
});
try {
  const savedSurvey = JSON.parse(localStorage.getItem("rtc_bus_survey_v1") || "null");
  if (Array.isArray(savedSurvey)) {
    ["surveyTotal", "surveyWait", "surveyMissed", "surveyLate", "surveyUse"]
      .forEach((id, i) => { if (savedSurvey[i] !== undefined) document.getElementById(id).value = savedSurvey[i]; });
  }
} catch {}
renderSurveyChart();

document.getElementById("sosBtn").addEventListener("click", () => {
  const bus = document.getElementById("sosBus").value;
  const reason = document.getElementById("sosReason").value;
  const time = new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  const message = `🆘 SOS ALERT: ${bus} · ${reason} · ${time} · Transport office informed`;
  document.getElementById("announcementText").textContent = message;
  document.getElementById("sosNote").textContent = message;
  showToast("SOS alert sent to transport office (demo).");
  speakTamilGirl(`SOS alert. ${bus}. ${reason}. Transport office informed.`);
});

// V10: Presentation Mode + Performance Mode
let presentationTimer = null;
let presentationIndex = 0;
const presentationSteps = [
  ["top", "RTC BUS — Your college bus is coming. Know exactly when."],
  ["journey-mode", "Immersive Journey Mode — bus-oda serndhu travel pannalam."],
  ["live", "Cab 28 and Bus 34 live buses, AI ETA and seat prediction."],
  ["arrivals", "Live Arrival Board — seconds countdown-oda expected time."],
  ["ai-chat", "Ask RTC AI — Tanglish-laye kelvi kelunga."],
  ["analytics", "Live Analytics — delay, crowd, free seats, AI confidence."],
  ["driver-mode", "Driver Mode — PIN login-oda live status publish pannalam."],
  ["royal-features", "Leave Home Alarm, Seat Map, Digital Bus Pass, Demo Tour."],
  ["survey-chart", "Student Survey Chart — real replies enter panna graph ready."],
  ["architecture", "Future scope — GPS, cloud backend, authenticated driver accounts."]
];
function stopPresentation() {
  clearInterval(presentationTimer);
  presentationTimer = null;
  document.body.classList.remove("presentation-mode");
  document.getElementById("presentationCaption").textContent = "";
  document.getElementById("presentationBtn").textContent = "🎬 Presentation Mode";
}
document.getElementById("presentationBtn").addEventListener("click", async () => {
  if (presentationTimer) {
    stopPresentation();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    return;
  }
  document.body.classList.add("presentation-mode");
  document.getElementById("presentationBtn").textContent = "⏹ Stop Presentation";
  try { await document.documentElement.requestFullscreen(); } catch {}
  presentationIndex = 0;
  const showStep = () => {
    const [id, caption] = presentationSteps[presentationIndex];
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("presentationCaption").textContent =
      `${presentationIndex + 1}/${presentationSteps.length} · ${caption}`;
    presentationIndex += 1;
    if (presentationIndex >= presentationSteps.length) {
      clearInterval(presentationTimer);
      presentationTimer = setTimeout(stopPresentation, 7000);
    }
  };
  showStep();
  presentationTimer = setInterval(showStep, 7000);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && presentationTimer) stopPresentation();
});
document.getElementById("performanceBtn").addEventListener("click", () => {
  document.body.classList.toggle("performance-mode");
  showToast(document.body.classList.contains("performance-mode")
    ? "Performance mode on. Heavy animations off."
    : "Full animation mode on.");
});

// V11: Hairline-inspired interactive route figure (original vanilla canvas)
(() => {
  const canvas = document.getElementById("routeFigure");
  const readout = document.getElementById("figureReadout");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const stops = ["Kanakkampalayam", "Tirupur", "Mangalam", "Sulur", "Rathinam"];
  let pointer = { x: .5, y: .5, active: false };
  let tick = 0;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const scale = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.max(640, rect.width * scale);
    canvas.height = canvas.width * .56;
  };
  resize();
  addEventListener("resize", resize);
  canvas.addEventListener("pointermove", (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer = {
      x: (e.clientX - rect.left) / rect.width,
      y: (e.clientY - rect.top) / rect.height,
      active: true
    };
    const index = Math.min(4, Math.floor(pointer.x * 5));
    readout.textContent = `Cab 28 · ${stops[index]} · pointer ${Math.round(pointer.x * 100)}%`;
  });
  canvas.addEventListener("pointerleave", () => { pointer.active = false; });
  const draw = () => {
    tick += .016;
    const w = canvas.width, h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#04120c";
    ctx.fillRect(0, 0, w, h);
    const baseY = h * .78;
    const left = w * .08, right = w * .92;
    ctx.strokeStyle = "rgba(161,184,178,.28)";
    ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) {
      const x = left + (right - left) * i / 10;
      ctx.beginPath(); ctx.moveTo(x, h * .18); ctx.lineTo(x - w * .05, baseY); ctx.stroke();
    }
    stops.forEach((stop, i) => {
      const x = left + (right - left) * i / 4;
      const distance = Math.abs(pointer.x - i / 4);
      const lift = pointer.active
        ? Math.max(0, 1 - distance * 2.4) * h * .30
        : Math.sin(tick * 1.4 + i) * h * .025 + h * .08;
      const top = baseY - h * .18 - lift;
      const width = w * .055;
      ctx.strokeStyle = i === Math.min(4, Math.floor(pointer.x * 5)) && pointer.active
        ? "#08df9c" : "#a1b8b2";
      ctx.lineWidth = Math.max(1.4, w * .0018);
      ctx.beginPath();
      ctx.moveTo(x - width, baseY);
      ctx.lineTo(x - width, top);
      ctx.lineTo(x, top - h * .055);
      ctx.lineTo(x + width, top);
      ctx.lineTo(x + width, baseY);
      ctx.lineTo(x, baseY + h * .045);
      ctx.closePath();
      ctx.fillStyle = "rgba(8,223,156,.07)";
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - width, top); ctx.lineTo(x, top + h * .045);
      ctx.lineTo(x + width, top); ctx.stroke();
      ctx.fillStyle = "#e8f1ed";
      ctx.font = `700 ${Math.max(13, w * .016)}px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillText(stop, x, baseY + h * .11);
      ctx.fillStyle = "#08df9c";
      ctx.beginPath(); ctx.arc(x, top - h * .055, Math.max(4, w * .006), 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = "#08df9c";
    ctx.lineWidth = Math.max(2, w * .003);
    ctx.setLineDash([10, 9]);
    ctx.beginPath();
    stops.forEach((_, i) => {
      const x = left + (right - left) * i / 4;
      const y = baseY - h * .24 - Math.sin(tick * 1.4 + i) * h * .025;
      i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
})();

// V14 Effects: particle field, cursor trail, card spotlight
(() => {
  const canvas = document.getElementById("fxCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const colours = ["#38bdf8", "#a78bfa", "#ff6b4a", "#facc15"];
  let particles = [];
  let mouse = { x: -999, y: -999 };
  const resize = () => {
    canvas.width = innerWidth;
    canvas.height = innerHeight;
    particles = Array.from({ length: Math.min(110, Math.floor(innerWidth / 14)) }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2.4 + .7,
      vx: (Math.random() - .5) * .45,
      vy: (Math.random() - .5) * .45,
      colour: colours[Math.floor(Math.random() * colours.length)]
    }));
  };
  resize();
  addEventListener("resize", resize);
  addEventListener("pointermove", (e) => {
    mouse = { x: e.clientX, y: e.clientY };
    const trail = document.createElement("span");
    trail.className = "cursor-trail";
    trail.style.left = e.clientX + "px";
    trail.style.top = e.clientY + "px";
    trail.style.background = colours[Math.floor(Math.random() * colours.length)];
    document.body.appendChild(trail);
    setTimeout(() => trail.remove(), 760);
  }, { passive: true });
  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach((p) => {
      const dx = mouse.x - p.x, dy = mouse.y - p.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 150) {
        p.vx += dx / distance * .018;
        p.vy += dy / distance * .018;
      }
      p.vx *= .985; p.vy *= .985;
      p.x += p.vx; p.y += p.vy;
      if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
      if (p.y < 0 || p.y > canvas.height) p.vy *= -1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.colour;
      ctx.shadowColor = p.colour;
      ctx.shadowBlur = 14;
      ctx.fill();
      ctx.shadowBlur = 0;
    });
    particles.forEach((a, i) => {
      particles.slice(i + 1).forEach((b) => {
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        if (distance < 118) {
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = `rgba(167,139,250,${(1 - distance / 118) * .28})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      });
    });
    requestAnimationFrame(draw);
  };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    requestAnimationFrame(draw);
  }

  document.querySelectorAll(
    ".bus-card, .royal-card, .analytics-card, .timetable-card, .design-bento article, .how article")
    .forEach((card) => {
      card.classList.add("spotlight-card");
      card.addEventListener("pointermove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--spot-x", `${e.clientX - rect.left}px`);
        card.style.setProperty("--spot-y", `${e.clientY - rect.top}px`);
      });
    });
})();

// V17: Clear Tamil girl voice.
// Key fix: a Tamil (ta-IN) voice must be given Tamil-script text.
// Reading Tanglish (Tamil written in English letters) with a Tamil
// voice sounds unclear, so every spoken line is converted to Tamil
// script first. The chat still displays Tanglish as before.
let lastAiAnswer = "வணக்கம் அன்பு. நான் ஆர் டி சி ஏ ஐ. உங்கள் கல்லூரி பேருந்து பற்றி கேளுங்கள்.";
const originalAddChatMessage = addChatMessage;
addChatMessage = function(text, who) {
  originalAddChatMessage(text, who);
  if (who === "ai") {
    lastAiAnswer = text;
    speakTamilGirl(text);
  }
};

function toTamilSpeech(input) {
  let text = " " + String(input || "") + " ";
  text = text.replace(/(.+?) is near (.+?)\./, "$1 $2 அருகில் இருக்கிறது.");
  const phrases = [
    ["evening 5:30 PM", "மாலை ஐந்து முப்பது மணிக்கு"],
    ["evening 5:25 PM", "மாலை ஐந்து இருபத்தி ஐந்து மணிக்கு"],
    ["Morning 6:50 AM", "காலை ஆறு ஐம்பது மணிக்கு"],
    ["Morning 6:15 AM", "காலை ஆறு பதினைந்து மணிக்கு"],
    ["delay aaguma", "தாமதம் ஆகுமா"],
    ["Traffic slow", "போக்குவரத்து நெரிசல், மெதுவாகச் செல்கிறது"],
    ["is near", "அருகில் இருக்கிறது"],
    ["It will reach college in about", "கல்லூரியைச் சென்றடைய சுமார்"],
    ["Crowd level is", "கூட்டம்"],
    ["Leave home now for", "இப்போதே வீட்டிலிருந்து கிளம்புங்கள்,"],
    ["It reaches college in about", "கல்லூரியைச் சென்றடைய சுமார்"],
    ["heavy traffic on the route", "வழித்தடத்தில் அதிகப் போக்குவரத்து நெரிசல்"],
    ["moderate traffic", "மிதமான போக்குவரத்து நெரிசல்"],
    ["rain slowing the bus", "மழையால் பஸ் மெதுவாகச் செல்கிறது"],
    ["heavy rain and waterlogging risk", "கனமழை மற்றும் நீர் தேங்கும் அபாயம்"],
    ["fog reducing visibility", "மூடுபனியால் பார்வை குறைவு"],
    ["peak-hour college crowd", "பரபரப்பு நேரக் கல்லூரிக் கூட்டம்"],
    ["exam-day rush", "தேர்வு நாள் பரபரப்பு"],
    ["road is clear, bus is running normally", "சாலை தெளிவாக உள்ளது, பஸ் வழக்கமாகச் செல்கிறது"],
    // Bus names and places
    ["Cab 28", "கேப் இருபத்தி எட்டு"],
    ["Bus 34", "பஸ் முப்பத்தி நான்கு"],
    ["Rathinam College", "ரத்தினம் கல்லூரி"],
    ["Rathinam-la", "ரத்தினத்தில் இருந்து"],
    ["Rathinam", "ரத்தினம்"],
    ["Kanakkampalayam", "கணக்கம்பாளையம்"],
    ["Tirupur Old Bus Stand", "திருப்பூர் பழைய பேருந்து நிலையம்"],
    ["Old Bus Stand", "பழைய பேருந்து நிலையம்"],
    ["Tirupur", "திருப்பூர்"],
    ["Mangalam", "மங்கலம்"],
    ["Sulur", "சூலூர்"],
    ["Palladam", "பல்லடம்"],
    ["L&T Bypass", "எல் அண்ட் டி பைபாஸ்"],
    ["college", "கல்லூரி"],
    ["College", "கல்லூரி"],
    // Times used in the real timetables
    ["6:50 AM", "காலை ஆறு ஐம்பது மணி"],
    ["8:40 AM", "காலை எட்டு நாற்பது மணி"],
    ["6:15 AM", "காலை ஆறு பதினைந்து மணி"],
    ["8:30 AM", "காலை எட்டு முப்பது மணி"],
    ["5:30 PM", "மாலை ஐந்து முப்பது மணி"],
    ["8:20 PM", "இரவு எட்டு இருபது மணி"],
    ["5:25 PM", "மாலை ஐந்து இருபத்தி ஐந்து மணி"],
    ["8:00 PM", "இரவு எட்டு மணி"],
    // Whole Tanglish phrases from the AI answers
    ["Puriyudhu ANBU", "புரிகிறது அன்பு"],
    ["Vanakkam ANBU", "வணக்கம் அன்பு"],
    ["Naan RTC AI", "நான் ஆர் டி சி ஏ ஐ"],
    ["Indha voice clear-a irukka", "இந்தக் குரல் தெளிவாக இருக்கிறதா"],
    ["evening time enna", "மாலை நேரம் என்ன"],
    ["evening", "மாலை"],
    ["Morning", "காலை"],
    ["start aagi", "புறப்பட்டு"],
    ["start", "புறப்படும்"],
    ["reach aagum", "சென்றடையும்"],
    ["aagum", "ஆகும்"],
    ["reach aaga", "சென்றடைய"],
    ["reach", "சென்றடையும்"],
    ["vazhiya", "வழியாக"],
    ["ippo udane", "இப்போதே உடனே"],
    ["Ippo bus", "இப்போது பஸ்"],
    ["ippo", "இப்போது"],
    ["nimishathula", "நிமிடங்களில்"],
    ["nimisham", "நிமிடம்"],
    ["kelambanum", "கிளம்ப வேண்டும்"],
    ["kelambunga", "கிளம்புங்கள்"],
    ["Neenga", "நீங்கள்"],
    ["neenga", "நீங்கள்"],
    ["pakkathula irukku", "அருகில் இருக்கிறது"],
    ["pakkam pogudhu", "அருகில் செல்கிறது"],
    ["AI prediction", "ஏ ஐ கணிப்பு"],
    ["expected delay", "எதிர்பார்க்கப்படும் தாமதம்"],
    ["Reason:", "காரணம்:"],
    ["Approximately", "சுமார்"],
    ["seats free irukku", "இருக்கைகள் காலியாக உள்ளன"],
    ["Seat map section-la paakalaam", "இருக்கை வரைபடப் பகுதியில் பார்க்கலாம்"],
    ["full", "நிரம்பியுள்ளது"],
    ["crowd", "கூட்டம்"],
    ["route:", "வழித்தடம்:"],
    ["Vera kelvi kelunga", "வேறு கேள்வி கேளுங்கள்"],
    ["seat irukka", "இருக்கை இருக்கிறதா"],
    ["evening time enna", "மாலை நேரம் என்ன"],
    ["Journey complete", "பயணம் முடிந்தது"],
    ["update", "புதிய தகவல்"],
    ["SOS alert", "அவசர எச்சரிக்கை"],
    ["Transport office informed", "போக்குவரத்து அலுவலகத்திற்குத் தெரிவிக்கப்பட்டது"],
    ["minutes", "நிமிடங்கள்"],
    ["minute", "நிமிடம்"],
    ["percent", "சதவீதம்"],
    ["%", " சதவீதம்"],
    ["innum", "இன்னும்"],
    ["vandhurum", "வந்துவிடும்"],
    ["Bus ", "பஸ் "],
    ["ON TIME", "சரியான நேரத்தில்"],
    ["DELAYED", "தாமதம்"],
    ["ARRIVING SOON", "விரைவில் வருகிறது"],
    ["BREAKDOWN", "பழுது"],
    ["Bus breakdown", "பஸ் பழுது"],
    ["Heavy traffic delay", "அதிகப் போக்குவரத்து நெரிசலால் தாமதம்"],
    ["Student emergency", "மாணவர் அவசரம்"],
    ["Route diversion", "வழித்தட மாற்றம்"],
    ["min)", "நிமிடங்கள்)"],
    [" min", " நிமிடங்கள்"],
    ["ANBU", "அன்பு"],
    ["RTC BUS", "ஆர் டி சி பஸ்"],
    ["RTC AI", "ஆர் டி சி ஏ ஐ"],
    ["AI", "ஏ ஐ"],
    ["🎉", ""],
    ["🆘", ""],
    ["→", ", அடுத்து "],
  ];
  for (const [from, to] of phrases) {
    text = text.split(from).join(to);
  }
  // Any remaining clock time: read it as hour + minutes, no AM/PM letters.
  text = text.replace(/(\d{1,2}):(\d{2})\s*(AM|PM)?/g, "$1 மணி $2 நிமிடம்");
  return text.replace(/\s+/g, " ").trim();
}

function preferredGirlVoices() {
  if (!("speechSynthesis" in window)) return [];
  const voices = speechSynthesis.getVoices();
  const femaleHints = [
    "female", "woman", "zira", "samantha", "veena", "lekha",
    "priya", "kavya", "ananya", "deepika", "google தமிழ்",
    "microsoft pallavi", "microsoft heera", "microsoft kalpana"
  ];
  const maleHints = ["male", "ravi", "david", "daniel", "george"];
  const score = (voice) => {
    const name = voice.name.toLowerCase();
    const lang = voice.lang.toLowerCase().replace("_", "-");
    let value = 0;
    if (lang.startsWith("ta")) value += 100;
    if (lang === "en-in") value += 40;
    if (femaleHints.some((hint) => name.includes(hint))) value += 45;
    // "female" contains "male", so only penalise a real male marker.
    if (!name.includes("female") && maleHints.some((hint) => name.includes(hint))) value -= 80;
    return value;
  };
  return [...voices].sort((a, b) => score(b) - score(a));
}

let girlVoiceList = [];
function loadGirlVoices() {
  const select = document.getElementById("voiceSelect");
  if (!select) return;
  const keep = select.value;
  girlVoiceList = preferredGirlVoices().slice(0, 18);
  if (!girlVoiceList.length) {
    select.innerHTML = '<option value="">Default Tamil / Indian voice</option>';
    return;
  }
  select.innerHTML = girlVoiceList.map((voice, index) =>
    `<option value="${index}">${escapeHTML(voice.name)} (${escapeHTML(voice.lang)})</option>`
  ).join("");
  if (keep !== "" && girlVoiceList[Number(keep)]) select.value = keep;
}
function selectedGirlVoice() {
  if (!girlVoiceList.length) girlVoiceList = preferredGirlVoices().slice(0, 18);
  const index = Number(document.getElementById("voiceSelect")?.value || 0);
  return girlVoiceList[index] || girlVoiceList[0] || null;
}
function speakTamilGirl(text) {
  if (!("speechSynthesis" in window)) {
    showToast("Indha browser-la voice support illa.");
    return;
  }
  speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(toTamilSpeech(text));
  const voice = selectedGirlVoice();
  if (voice) utter.voice = voice;
  // Match the language to the chosen voice; Tamil script needs ta-IN.
  utter.lang = voice ? voice.lang : "ta-IN";
  utter.rate = Number(document.getElementById("voiceRate")?.value || 0.88);
  utter.pitch = 1.05;
  utter.volume = 1;
  speechSynthesis.speak(utter);
}
loadGirlVoices();
if ("speechSynthesis" in window) {
  speechSynthesis.onvoiceschanged = loadGirlVoices;
}
document.getElementById("voiceTestBtn").addEventListener("click", () => {
  speakTamilGirl(
    "வணக்கம் அன்பு. நான் ஆர் டி சி ஏ ஐ. கேப் இருபத்தி எட்டு " +
    "கணக்கம்பாளையத்தில் காலை ஆறு ஐம்பது மணிக்குக் கிளம்பி, " +
    "ரத்தினம் கல்லூரிக்கு எட்டு நாற்பது மணிக்கு வரும். " +
    "பஸ் முப்பத்தி நான்கு திருப்பூர் பழைய பேருந்து நிலையத்தில் " +
    "ஆறு பதினைந்து மணிக்குக் கிளம்பும்."
  );
});
document.getElementById("voiceStopBtn").addEventListener("click", () => {
  if ("speechSynthesis" in window) speechSynthesis.cancel();
  showToast("Voice stopped.");
});
document.getElementById("voiceSelect").addEventListener("change", () => {
  speakTamilGirl("வணக்கம் அன்பு. இந்தக் குரல் தெளிவாக இருக்கிறதா?");
});
