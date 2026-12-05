/* CatchCast prototype – reads data/catchcast_data.json (made by script7_export_app_data.py) */
(() => {
  "use strict";
  const DATA_URL = "data/catchcast_data.json";
  // illustrative weekly order of a demo seafood restaurant, kg per week (editable in the app)
  const DEMO_KG = { "Hake": 15, "Monk": 10, "Sole, common": 6, "Red mullet": 6, "Seabream, gilthead": 10, "Seabass, European": 10,
                    "Sardine": 8, "Anchovy": 8, "Octopus": 8, "Squid": 8, "Cuttlefish": 6, "Lobster, Norway": 4 };
  const JUMPS = [
    { label: "Holy Week 2025", y: 2025, w: 16, holy: true }, { label: "August 2025", y: 2025, w: 33 },
    { label: "Christmas 2025", y: 2025, w: 52 }, { label: "Holy Week 2026", y: 2026, w: 14, holy: true }, { label: "Latest week", latest: true },
  ];
  const $ = (id) => document.getElementById(id);
  const eur = (v) => "€" + v.toFixed(2);
  const eur0 = (v) => (v < 0 ? "−€" : "€") + Math.abs(Math.round(v)).toLocaleString("en-GB");
  const pct = (v, plus = true) => (v > 0 && plus ? "+" : v < 0 ? "−" : "") + Math.abs(v * 100).toFixed(0) + "%";
  const pct1 = (v) => (v * 100).toFixed(1) + "%";
  const wk = (y, w) => `${y}-W${String(w).padStart(2, "0")}`;
  function isoMonday(y, w) {
    const jan4 = new Date(Date.UTC(y, 0, 4));
    const day = (jan4.getUTCDay() + 6) % 7;
    return new Date(jan4.getTime() + ((w - 1) * 7 - day) * 86400000);
  }
  const fmtDay = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  function weekDates(y, w) {
    const m = isoMonday(y, w), s = new Date(m.getTime() + 6 * 86400000);
    return `${fmtDay(m)} – ${fmtDay(s)} ${s.getUTCFullYear()}`;
  }

  let D, SP, TARGETS, IDX;
  const S = { ti: 0, k: 3, sel: "Monk", reveal: false, kg: Object.assign({}, DEMO_KG) };

  fetch(DATA_URL).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(init).catch((e) => {
    const L = $("loading"); L.classList.add("err");
    L.innerHTML = "Could not load " + DATA_URL + " (" + e.message + ").<br>Open the site through GitHub Pages or a local web server (see README), not by double-clicking index.html.";
  });

  function init(json) {
    D = json; SP = {}; IDX = {};
    D.species.forEach((s) => (SP[s.key] = s));
    const f = D.fields, tset = new Map();
    D.rows.forEach((a) => {
      const r = {}; f.forEach((name, i) => (r[name] = a[i]));
      r.change = r.forecast / r.last_price - 1; r.actual_change = r.actual / r.last_price - 1;
      r.alert = Math.round(r.change * 1e6) / 1e6 >= D.meta.alert_threshold;
      r.spike = Math.round(r.actual_change * 1e6) / 1e6 >= D.meta.spike_threshold;
      r.inside = r.actual >= r.q10 && r.actual <= r.q90;
      IDX[`${r.species}|${r.t_year}|${r.t_week}|${r.k}`] = r;
      tset.set(r.t_year * 100 + r.t_week, [r.t_year, r.t_week]);
    });
    TARGETS = [...tset.keys()].sort((a, b) => a - b).map((k) => tset.get(k));
    const slider = $("weekSlider"); slider.max = TARGETS.length - 1;
    S.ti = findTarget(2026, 14);
    slider.addEventListener("input", () => { S.ti = +slider.value; render(); });
    $("prevWeek").addEventListener("click", () => { S.ti = Math.max(0, S.ti - 1); render(); });
    $("nextWeek").addEventListener("click", () => { S.ti = Math.min(TARGETS.length - 1, S.ti + 1); render(); });
    document.querySelectorAll("#horizon button").forEach((b) => b.addEventListener("click", () => { S.k = +b.dataset.k; render(); }));
    $("reveal").addEventListener("change", (e) => { S.reveal = e.target.checked; render(); });
    $("jumps").innerHTML = JUMPS.map((j, i) => `<button class="chip${j.holy ? " holy" : ""}" data-i="${i}">${j.label}</button>`).join("");
    $("jumps").querySelectorAll("button").forEach((b) => b.addEventListener("click", () => {
      const j = JUMPS[+b.dataset.i]; S.ti = j.latest ? TARGETS.length - 1 : findTarget(j.y, j.w); render();
    }));
    document.addEventListener("keydown", (e) => {
      if (e.target.tagName === "INPUT" && e.target.type !== "range") return;
      if (e.key === "ArrowLeft") { S.ti = Math.max(0, S.ti - 1); render(); }
      if (e.key === "ArrowRight") { S.ti = Math.min(TARGETS.length - 1, S.ti + 1); render(); }
      if (e.key.toLowerCase() === "r") { S.reveal = !S.reveal; $("reveal").checked = S.reveal; render(); }
    });
    $("loading").remove();
    render();
  }
  function findTarget(y, w) { const i = TARGETS.findIndex(([a, b]) => a === y && b === w); return i < 0 ? TARGETS.length - 1 : i; }
  function rowsNow() {
    const [y, w] = TARGETS[S.ti];
    return D.species.map((s) => IDX[`${s.key}|${y}|${w}|${S.k}`]).filter(Boolean);
  }

  function render() {
    const [y, w] = TARGETS[S.ti], rows = rowsNow();
    $("weekSlider").value = S.ti;
    const jumpHit = JUMPS.find((j) => j.y === y && j.w === w);
    $("weekLabel").textContent = wk(y, w) + (jumpHit && jumpHit.holy ? " · Holy Week" : "");
    $("weekDates").textContent = weekDates(y, w);
    document.querySelectorAll("#jumps .chip").forEach((b) => {
      const j = JUMPS[+b.dataset.i]; b.classList.toggle("on", j.latest ? S.ti === TARGETS.length - 1 : j.y === y && j.w === w);
    });
    document.querySelectorAll("#horizon button").forEach((b) => { const on = +b.dataset.k === S.k; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    const o = rows[0];
    $("madeWith").innerHTML = o ? `Using auction data published up to <strong>${wk(o.o_year, o.o_week)}</strong> (${S.k} weeks before the week you plan for).` : "";
    renderSummary(rows);
    renderGrid(rows);
    renderDetail(rows);
  }

  function renderSummary(rows) {
    const alerts = rows.filter((r) => r.alert).length;
    const extra = rows.reduce((a, r) => a + (S.kg[r.species] || 0) * (r.forecast - r.last_price), 0);
    const bill = rows.reduce((a, r) => a + (S.kg[r.species] || 0) * r.last_price, 0);
    let html = `
      <div class="stat"><div class="big ${alerts ? "coral" : ""}">${alerts} of ${rows.length}</div><div class="small">species with an alert (expected rise of 5% or more)</div></div>
      <div class="stat"><div class="big ${extra > 0 ? "coral" : "green"}">${extra >= 0 ? "+" : ""}${eur0(extra)}</div><div class="small">expected change in this week's fish bill (demo order, ${eur0(bill)} at the latest prices)</div></div>`;
    if (S.reveal) {
      const mCC = rows.reduce((a, r) => a + Math.abs(r.forecast / r.actual - 1), 0) / rows.length;
      const mLast = rows.reduce((a, r) => a + Math.abs(r.last_price / r.actual - 1), 0) / rows.length;
      const inside = rows.filter((r) => r.inside).length, spikes = rows.filter((r) => r.spike), caught = spikes.filter((r) => r.alert).length;
      html += `
      <div class="stat"><div class="big ${mCC <= mLast ? "green" : "coral"}">${pct1(mCC)} <small style="font-size:15px;color:#5E7C85">vs ${pct1(mLast)}</small></div><div class="small">average error: CatchCast vs "same as the latest price"</div></div>
      <div class="stat"><div class="big">${inside} of ${rows.length}</div><div class="small">actual prices inside the range · ${caught} of ${spikes.length} spikes (rise ≥ 10%) had an alert</div></div>`;
    } else {
      html += `
      <div class="stat"><div class="big">${rows.filter((r) => r.change < 0).length}</div><div class="small">species expected to get cheaper: candidates for the dish of the week</div></div>
      <div class="stat"><div class="big">?</div><div class="small">tick "Show what actually happened" to compare with the real auction prices</div></div>`;
    }
    $("summary").innerHTML = html;
  }

  function rangeBar(r, big) {
    const lo = Math.min(r.q10, r.last_price, S.reveal ? r.actual : Infinity, r.forecast);
    const hi = Math.max(r.q90, r.last_price, S.reveal ? r.actual : -Infinity, r.forecast);
    const pad = (hi - lo) * 0.08 || 0.1, a = lo - pad, b = hi + pad, x = (v) => ((v - a) / (b - a)) * 100;
    return `<div class="rbar${big ? " big" : ""}" aria-hidden="true"><div class="track"></div>
      <div class="band" style="left:${x(r.q10)}%;width:${x(r.q90) - x(r.q10)}%"></div>
      <div class="last" style="left:${x(r.last_price)}%"></div><div class="fc" style="left:${x(r.forecast)}%"></div>
      ${S.reveal ? `<div class="act" style="left:${x(r.actual)}%"></div>` : ""}</div>`;
  }
  function chgSpan(v) { return `<span class="chg ${v >= 0.005 ? "up" : v <= -0.005 ? "down" : ""}">${v >= 0.005 ? "▲" : v <= -0.005 ? "▼" : "■"} ${pct(v)}</span>`; }

  function renderGrid(rows) {
    const sorted = rows.slice().sort((p, q) => q.change - p.change);
    $("grid").innerHTML = sorted.map((r) => {
      const s = SP[r.species];
      return `<button class="card${r.alert ? " alert" : ""}${r.species === S.sel ? " sel" : ""}" data-sp="${r.species}">
        ${r.alert ? `<span class="flag pill up">ALERT</span>` : ""}
        <div class="name">${s.name}</div><div class="group">${s.group}</div>
        <div class="price">${eur(r.forecast)} <small>/kg expected</small></div>
        <div>${chgSpan(r.change)} <small style="color:#5E7C85">vs ${eur(r.last_price)} latest</small></div>
        ${rangeBar(r, false)}
        <div class="group">range ${eur(r.q10)} – ${eur(r.q90)}</div>
        ${S.reveal ? `<div class="actual">Actual <strong>${eur(r.actual)}</strong> (${pct(r.actual_change)}) · ${r.inside ? '<span class="ok">✓ in range</span>' : '<span class="miss">✗ outside</span>'}</div>` : ""}
      </button>`;
    }).join("");
    $("grid").querySelectorAll(".card").forEach((c) => c.addEventListener("click", () => { S.sel = c.dataset.sp; renderGrid(rows); renderDetail(rows); }));
  }

  function renderDetail(rows) {
    const r = rows.find((x) => x.species === S.sel) || rows[0];
    if (!r) { $("detail").innerHTML = ""; return; }
    const s = SP[r.species], kg = S.kg[r.species] || 0;
    const peers = rows.filter((x) => SP[x.species].group === s.group && x.species !== r.species).sort((p, q) => p.change - q.change);
    const swap = peers.length && r.change - peers[0].change >= 0.05 ? peers[0] : null;
    $("detail").innerHTML = `
      <h2>${s.name}</h2><div class="sub">${s.group} · coast-wide auction price, Spanish Mediterranean ports</div>
      <div class="headline"><span class="big">${eur(r.forecast)}</span>${chgSpan(r.change)}${r.alert ? '<span class="pill up">ALERT</span>' : ""}</div>
      ${rangeBar(r, true)}
      <div class="legend"><span><i style="background:#5E7C85"></i>latest ${eur(r.last_price)}</span><span><i style="background:#0E4D5C;border-radius:1px;width:4px"></i>forecast ${eur(r.forecast)}</span>
        <span><i style="background:#8FB8BF"></i>range ${eur(r.q10)} – ${eur(r.q90)}</span>${S.reveal ? `<span><i style="background:#E2583E"></i>actual ${eur(r.actual)}</span>` : ""}</div>
      <p>From a latest published price of <strong>${eur(r.last_price)}/kg</strong> (${wk(r.o_year, r.o_week)}), CatchCast expects <strong>${eur(r.forecast)}/kg</strong> in ${wk(r.t_year, r.t_week)}, ${pct(r.change)}.
        In 8 cases out of 10 the price should end between ${eur(r.q10)} and ${eur(r.q90)}. Market mood: <strong>${r.regime}</strong>.</p>
      ${S.reveal ? `<div class="box actual"><div class="title">What actually happened</div>The auction paid <strong>${eur(r.actual)}/kg</strong> (${pct(r.actual_change)} vs the latest price) –
        ${r.inside ? "inside the range." : "outside the range: ranges are not promises."} Forecast error ${pct1(Math.abs(r.forecast / r.actual - 1))}; "same as the latest price" was ${pct1(Math.abs(r.last_price / r.actual - 1))} off.</div>` : ""}
      <div class="box swap"><div class="title">Swap idea</div>${swap ? `${SP[swap.species].name} is expected at ${eur(swap.forecast)}/kg (${pct(swap.change)}): consider it for the dish of the week instead of ${s.name.toLowerCase()}.`
        : `No cheaper alternative in the ${s.group.toLowerCase()} group this week.`}</div>
      <div class="box order"><div class="title">Your order</div>
        <div class="order-row"><label for="kg">Kg per week</label><input id="kg" type="number" min="0" step="1" value="${kg}">
          <span>Expected cost <strong>${eur0(kg * r.forecast)}</strong> (${kg * (r.forecast - r.last_price) >= 0 ? "+" : ""}${eur0(kg * (r.forecast - r.last_price))} vs latest price)</span></div></div>
      <div class="chart"><div class="ctitle">Auction price and CatchCast range (${S.k} weeks before), 2025–2026</div>${chart(r.species)}</div>`;
    const inp = $("kg");
    inp.addEventListener("change", () => { S.kg[r.species] = Math.max(0, +inp.value || 0); renderSummary(rows); renderDetail(rows); });
  }

  function chart(sp) {
    const W = 380, H = 170, L = 38, R = 8, T = 8, B = 22;
    const ser = TARGETS.map(([y, w]) => IDX[`${sp}|${y}|${w}|${S.k}`]);
    const vals = ser.flatMap((r) => (r ? [r.q10, r.q90, r.actual] : []));
    const lo = Math.min(...vals), hi = Math.max(...vals), pad = (hi - lo) * 0.06;
    const ya = lo - pad, yb = hi + pad, n = ser.length;
    const X = (i) => L + (i / (n - 1)) * (W - L - R), Y = (v) => T + (1 - (v - ya) / (yb - ya)) * (H - T - B);
    const up = ser.map((r, i) => `${X(i).toFixed(1)},${Y(r.q90).toFixed(1)}`).join(" ");
    const dn = ser.map((r, i) => `${X(i).toFixed(1)},${Y(r.q10).toFixed(1)}`).reverse().join(" ");
    const known = S.reveal ? n - 1 : Math.max(0, S.ti - S.k); // without "reveal", only prices published by then
    const act = ser.slice(0, known + 1).map((r, i) => `${X(i).toFixed(1)},${Y(r.actual).toFixed(1)}`).join(" ");
    const cur = ser[S.ti];
    const ticks = TARGETS.map(([y, w], i) => (w === 1 || (w === 27) ? i : -1)).filter((i) => i >= 0);
    const yt = [lo, (lo + hi) / 2, hi];
    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Price chart">
      ${yt.map((v) => `<line x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}" stroke="#D9E3E5" stroke-width="0.6"/><text x="${L - 4}" y="${Y(v) + 3}" font-size="9" text-anchor="end" fill="#5E7C85">€${v.toFixed(1)}</text>`).join("")}
      <polygon points="${up} ${dn}" fill="#8FB8BF" opacity="0.55"/>
      <polyline points="${act}" fill="none" stroke="#13262B" stroke-width="1.3"/>
      <line x1="${X(S.ti)}" x2="${X(S.ti)}" y1="${T}" y2="${H - B}" stroke="#E2583E" stroke-width="1.2" stroke-dasharray="3,2"/>
      <circle cx="${X(S.ti)}" cy="${Y(cur.forecast)}" r="3.5" fill="#0E4D5C"/>
      ${S.reveal ? `<circle cx="${X(S.ti)}" cy="${Y(cur.actual)}" r="4" fill="#E2583E" stroke="#fff" stroke-width="1.2"/>` : ""}
      ${ticks.map((i) => `<text x="${X(i)}" y="${H - 6}" font-size="9" text-anchor="middle" fill="#5E7C85">${wk(...TARGETS[i])}</text>`).join("")}
    </svg>
    <div class="legend"><span><i style="background:#13262B"></i>actual auction price${S.reveal ? "" : " (published so far)"}</span><span><i style="background:#8FB8BF"></i>CatchCast 10–90% range</span><span><i style="background:#E2583E"></i>selected week</span></div>`;
  }
})();
