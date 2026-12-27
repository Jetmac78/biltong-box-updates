// Smart Biltong Box dashboard v1.5 (26 Dec 2026): time left from the box's drying curve (firmware 3.5);
// smoother temperature and humidity lines on the history chart; shows when the box runs cooler or warmer than the
// chosen temperature to hold the humidity (firmware 3.5 "Humidity Adjusts Heat").
// v1.4 (25 Dec 2026): Droëwors start button; Smart Biltong Box name, kudu badge and tab icon,
// "Amper daar!" near the end and "Lekker! Klaar." when done.
// v1.3 (24 Dec 2026): adds the drying-cycle history card (chart, CSV download, past batches)
// from the box's /log.json and /log.csv (firmware v3.4).
// v1.2: this script is now the box's main page (web_server js_url: /0.js).
// ESPHome's own page loads from oi.esphome.io when you open "Service page" (needs internet).
// Served by the box itself (web_server js_include), so it needs no internet.
// It draws a simple dashboard over ESPHome's own page and reads the same live
// data stream (/events). "Service page" shows ESPHome's full page underneath.
(function () {
  "use strict";
  if (window.__biltongDash) return;
  window.__biltongDash = true;

  // ---------- data from the box ----------
  var S = {};
  var lastMsg = 0;
  function norm(s) { return String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, ""); }
  function keyOf(d) {
    var id = d.name_id || d.id || "";
    var dom, obj;
    if (id.indexOf("/") >= 0) {
      var p = id.split("/");
      dom = p[0];
      obj = norm(d.name || p.slice(1).join("/"));
    } else {
      var i = id.indexOf("-");
      dom = id.slice(0, i);
      obj = d.name ? norm(d.name) : id.slice(i + 1);
    }
    return dom + ":" + obj;
  }
  function g(dom, name) { return S[dom + ":" + norm(name)]; }
  function num(dom, name) {
    var d = g(dom, name);
    if (!d) return NaN;
    var v = d.value;
    if (typeof v === "string") v = parseFloat(v);
    return typeof v === "number" ? v : NaN;
  }
  function on(name) {
    var d = g("binary_sensor", name);
    return !!d && (d.value === true || d.state === "ON");
  }
  function txt(dom, name) { var d = g(dom, name); return d ? String(d.value != null ? d.value : d.state) : ""; }
  function cToF(c) { return c * 1.8 + 32; }
  function fToC(f) { return (f - 32) / 1.8; }
  function fmt(v, dp) { return isNaN(v) ? "--" : v.toLocaleString(undefined, { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 }); }

  async function act(dom, name, action, params) {
    var q = params ? "?" + new URLSearchParams(params).toString() : "";
    try {
      var r = await fetch("/" + dom + "/" + encodeURIComponent(name) + "/" + action + q, { method: "POST" });
      if (!r.ok) r = await fetch("/" + dom + "/" + norm(name) + "/" + action + q, { method: "POST" });
      if (!r.ok) throw new Error(r.status);
      toast("Sent");
    } catch (e) { toast("Could not reach the box"); }
  }

  // ---------- look ----------
  var css = "" +
    "#bd{position:fixed;inset:0;z-index:9999;overflow:auto;background:#101418;color:#E8ECEF;font:15px/1.4 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;-webkit-text-size-adjust:100%}" +
    "#bd *{box-sizing:border-box}" +
    "#bd header{background:#1B232B;border-bottom:1px solid #26313B}" +
    "#bd .bar{max-width:1200px;margin:0 auto;padding:12px 20px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}" +
    "#bd .brand{display:flex;align-items:center;gap:10px;font-weight:700;font-size:19px}" +
    "#bd .word{font-family:Anton,Impact,'Arial Narrow',sans-serif;font-weight:400;text-transform:uppercase;letter-spacing:1px;color:#F5E8C8;font-size:22px}" +
    "#bd .tag{font-style:italic;font-weight:700;color:#E8A33D}" +
    "#bd .live{display:inline-flex;align-items:center;gap:6px;font-size:13px;color:#9FB0BE;font-weight:400}" +
    "#bd .dot{width:8px;height:8px;border-radius:50%;background:#3FA34D}" +
    "#bd main{max-width:1200px;margin:0 auto;padding:20px;display:flex;flex-direction:column;gap:16px}" +
    "#bd .card{background:#161D24;border:1px solid #26313B;border-radius:16px;padding:20px}" +
    "#bd h1{margin:0;font-size:clamp(36px,7vw,56px);line-height:1.05;font-weight:700}" +
    "#bd h1 small{font-size:clamp(16px,3vw,22px);color:#8A99A6;font-weight:500}" +
    "#bd h2{margin:0;font-size:17px;font-weight:600}" +
    "#bd .muted{color:#8A99A6;font-size:13px}" +
    "#bd .sub{color:#B8C4CE;font-size:14px}" +
    "#bd .pill{display:inline-block;font-weight:700;font-size:12px;letter-spacing:1px;padding:5px 11px;border-radius:999px;color:#0B1A0E}" +
    "#bd .track{height:12px;background:#26313B;border-radius:999px;overflow:hidden}" +
    "#bd .fill{height:100%;width:0;border-radius:999px;background:#3FA34D;transition:width .6s}" +
    "#bd .row{display:flex;flex-wrap:wrap;gap:12px;align-items:center}" +
    "#bd .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}" +
    "#bd .two{display:grid;grid-template-columns:1fr 1fr;gap:10px}" +
    "#bd .tile{background:#1B232B;border-radius:12px;padding:10px 12px}" +
    "#bd .big{font-size:38px;font-weight:700;line-height:1.1}" +
    "#bd .mid{font-size:32px;font-weight:700;line-height:1.1}" +
    "#bd .ok{display:flex;gap:10px;align-items:center;background:#13261A;border:1px solid #23502F;color:#9BE0A8;border-radius:12px;padding:12px 14px;font-weight:500}" +
    "#bd .bad{background:#3A1416;border:1px solid #8C2A2E;border-radius:14px;padding:14px 16px;color:#F2B8BB}" +
    "#bd .bad b{display:block;color:#FFD3D5;font-size:16px;margin-bottom:2px}" +
    "#bd .bad p{margin:0 0 10px}#bd .bad p:last-child{margin:0}" +
    "#bd button{font:inherit;cursor:pointer;border-radius:12px;min-height:48px}" +
    "#bd .tex{border:0;color:#fff;font-weight:600;font-size:17px;min-width:118px;height:64px;padding:0 14px}" +
    "#bd .tex span{display:block;font-size:12px;font-weight:500;opacity:.85}" +
    "#bd .ghost{background:transparent;border:1px solid #3A4651;color:#B8C4CE;padding:0 18px}" +
    "#bd .ghost:hover{border-color:#5A6875;color:#E8ECEF}" +
    "#bd details summary{cursor:pointer;list-style:none;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:center}" +
    "#bd details summary::-webkit-details-marker{display:none}" +
    "#bd .set{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:12px;margin-top:16px}" +
    "#bd .set label{display:flex;flex-direction:column;gap:6px;background:#1B232B;border-radius:12px;padding:12px;font-size:13px;color:#8A99A6}" +
    "#bd .set .in{display:flex;gap:8px}" +
    "#bd .set input{flex:1;min-width:0;background:#101418;border:1px solid #3A4651;border-radius:10px;color:#E8ECEF;font:600 17px system-ui,sans-serif;padding:10px}" +
    "#bd .set button{background:#2B5C9E;border:0;color:#fff;padding:0 16px;font-weight:600}" +
    "#bd .svc{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}" +
    "#bd a{color:#8FC1FF}" +
    "#bd .lost{background:#3A2A10;border:1px solid #8C6420;color:#F5D9A8;border-radius:12px;padding:12px 14px;display:none}" +
    "#bdtoast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#E8ECEF;color:#101418;padding:10px 18px;border-radius:999px;font:600 14px system-ui,sans-serif;z-index:10001;opacity:0;transition:opacity .2s;pointer-events:none}" +
    "#bdback{position:fixed;right:16px;bottom:16px;z-index:10000;display:none;background:#2B5C9E;color:#fff;border:0;border-radius:999px;padding:12px 18px;font:600 15px system-ui,sans-serif;cursor:pointer;box-shadow:0 4px 16px rgba(0,0,0,.3)}" +
    "@media (max-width:760px){#bd .side{flex:1 1 100%!important}}" +
    "@media (prefers-reduced-motion: reduce){#bd .fill{transition:none}}";

  var BADGE = "data:image/png;base64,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";
  var icon = '<img src="' + BADGE + '" width="30" height="30" alt="" style="border-radius:50%">';
  var check = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/></svg>';

  function rod(n, label) {
    return '<section class="card" style="display:flex;flex-direction:column;gap:10px">' +
      '<div class="row" style="justify-content:space-between"><h2>' + label + '</h2><span class="muted" id="bd-s' + n + '"></span></div>' +
      '<div class="big" id="bd-w' + n + '">--</div>' +
      '<div class="track"><div class="fill" id="bd-f' + n + '"></div></div>' +
      '<div class="sub" id="bd-l' + n + '"></div></section>';
  }
  function field(id, label, unit) {
    return '<label for="bd-' + id + '">' + label + '<span class="in"><input id="bd-' + id + '" type="number" inputmode="decimal" step="0.5" aria-label="' + label + ' (' + unit + ')"><button type="button" data-set="' + id + '">Set</button></span></label>';
  }

  var html = "" +
    '<header><div class="bar"><div class="brand">' + icon + '<span class="word">Smart Biltong Box</span> <span class="live"><span class="dot" id="bd-dot"></span><span id="bd-live">Connecting…</span></span></div>' +
    '<button type="button" class="ghost" id="bd-svc" style="min-height:40px">Service page ›</button></div></header>' +
    '<main>' +
    '<div class="lost" id="bd-lost" role="status">No data from the box for a while. Check it has power and is on Wi‑Fi; this page reconnects by itself.</div>' +
    '<div id="bd-faults" role="status" aria-live="polite"></div>' +
    '<div class="card row" id="bd-upd" style="display:none;justify-content:space-between;border-color:#2B5C9E"><div style="flex:1 1 240px"><h2 id="bd-updt">Update available</h2><div class="muted" id="bd-upds"></div></div>' +
    '<button type="button" class="tex" id="bd-updb" style="background:#2B5C9E">Install update</button></div>' +
    '<section class="card row" style="gap:28px;align-items:center">' +
    '<div style="flex:1 1 480px;min-width:0;display:flex;flex-direction:column;gap:12px">' +
    '<div class="row" style="gap:10px"><span class="pill" id="bd-phase">IDLE</span><span class="sub" id="bd-batch"></span></div>' +
    '<h1><span id="bd-loss">--</span> <small id="bd-target"></small></h1>' +
    '<div class="track" style="height:16px"><div class="fill" id="bd-fill"></div></div>' +
    '<div class="row muted" style="justify-content:space-between"><span id="bd-steps"></span><span id="bd-eta"></span></div></div>' +
    '<div class="side" style="flex:0 1 280px;display:flex;flex-direction:column;gap:10px">' +
    '<div class="two"><div class="tile"><div class="muted">Heat</div><div id="bd-heat" style="font-weight:600">--</div></div>' +
    '<div class="tile"><div class="muted">Fans</div><div id="bd-fans" style="font-weight:600">--</div></div></div>' +
    '<div class="tile"><div class="muted">Temperature target</div><div id="bd-sp" style="font-weight:600">--</div></div></div></section>' +
    '<div class="grid">' + rod(1, "Front rod") + rod(2, "Back rod") +
    '<section class="card" style="display:flex;flex-direction:column;gap:12px"><h2>Inside the box</h2>' +
    '<div class="two"><div><div class="muted">Temperature</div><div class="mid" id="bd-t">--</div><div class="muted" id="bd-tt"></div></div>' +
    '<div><div class="muted">Humidity</div><div class="mid" id="bd-h">--</div><div class="muted" id="bd-ht"></div></div></div>' +
    '<div class="sub" id="bd-rpm" style="border-top:1px solid #26313B;padding-top:10px"></div></section></div>' +
    '<section class="card" id="bd-hist" style="display:flex;flex-direction:column;gap:12px">' +
    '<div class="row" style="justify-content:space-between"><h2>This batch</h2>' +
    '<span class="row" style="gap:8px"><span class="muted" id="bd-hinfo"></span><a class="ghost" id="bd-csv" href="/log.csv" download="biltong-batch.csv" style="display:inline-flex;align-items:center;min-height:40px;padding:0 14px;border-radius:10px;text-decoration:none">Download CSV</a></span></div>' +
    '<div id="bd-chart" class="muted" style="min-height:60px">Loading history…</div>' +
    '<div class="row muted" style="gap:16px;font-size:13px"><span><b style="color:#E8A33D">━</b> Temperature °F</span><span><b style="color:#4FA3E0">━</b> Humidity %</span><span><b style="color:#3FA34D">━</b> Front rod loss %</span><span><b style="color:#B98BE0">━</b> Back rod loss %</span><span><b style="color:#9C2B2E">▮</b> Heat on</span></div>' +
    '<details><summary class="muted">Past batches ▾</summary><div id="bd-past" class="sub" style="margin-top:8px">No finished batches yet.</div></details></section>' +
    '<section class="card row" style="justify-content:space-between">' +
    '<div style="flex:1 1 240px"><h2 style="margin-bottom:4px">Start a new batch</h2><div class="muted">Hang the meat or wors, then pick how you like it. The box does the rest.</div></div>' +
    '<div class="row">' +
    '<button type="button" class="tex" style="background:#9C2B2E" data-start="Wet">Wet<span>50% loss</span></button>' +
    '<button type="button" class="tex" style="background:#B26A00" data-start="Medium">Medium<span>55% loss</span></button>' +
    '<button type="button" class="tex" style="background:#5D4037" data-start="Dry">Dry<span>62% loss</span></button>' +
    '<button type="button" class="tex" style="background:#6A3D8F" data-start="Droewors">Droëwors<span>58% · snaps</span></button>' +
    '<button type="button" class="ghost" id="bd-end" style="height:64px">End batch</button></div></section>' +
    '<details class="card"><summary><h2>Advanced settings &amp; service</h2><span class="muted">Targets, tare scales, self test ▾</span></summary>' +
    '<div class="set">' + field("sp", "Temperature target (°F)", "°F") + field("loss", "Target weight loss (%)", "%") +
    field("rhe", "Humidity target, first day (%)", "%") + field("rhl", "Humidity target, after (%)", "%") + field("cut", "Over-temperature cutoff (°F)", "°F") +
    '<label>Fan control<span class="in"><button type="button" class="ghost" id="bd-auto" style="flex:1">--</button></span></label></div>' +
    '<div class="svc"><button type="button" class="ghost" id="bd-tare">Tare scales</button><button type="button" class="ghost" id="bd-test">Run self test</button>' +
    '<button type="button" class="ghost" id="bd-relay">Relay test 10 s</button><button type="button" class="ghost" id="bd-restart">Restart box</button></div>' +
    '<p class="sub" id="bd-testres" style="margin:12px 0 0"></p>' +
    '<h2 style="margin:18px 0 8px">Change login</h2><div class="set">' +
    '<label for="bd-nu">New username<span class="in"><input id="bd-nu" type="text" autocomplete="username" maxlength="32" placeholder="biltong"></span></label>' +
    '<label for="bd-np">New password<span class="in"><input id="bd-np" type="password" autocomplete="new-password" maxlength="64" placeholder="at least 8 characters"></span></label>' +
    '<label for="bd-np2">Type the password again<span class="in"><input id="bd-np2" type="password" autocomplete="new-password" maxlength="64"></span></label>' +
    '<label>&nbsp;<span class="in"><button type="button" class="ghost" id="bd-login" style="flex:1">Save new login</button></span></label></div>' +
    '<p class="sub" id="bd-loginres" style="margin:8px 0 0">Forgot it? On the door screen: Settings, then press and hold Reset login. That puts back the login from the manual.</p></details>' +
    '<p class="muted" style="text-align:center;margin:4px 0 24px">Smart Biltong Box · <span class="tag">Automatically Lekker</span> · works without internet · <span id="bd-fw"></span></p>' +
    '</main>';

  var FAULTS = [
    ["Heat Not Reaching Target", "Heat not reaching target", "Heat has been on for 30+ minutes and the box is still 5 °F or more below target. Shut the door; check the bulb is lit and tight, and the KSD301 cutout."],
    ["Over-Temperature Cutoff Active", "Over-temperature cutoff", "The box went above the cutoff. Heat stays off until it is 5 °F below the cutoff. Check the target and cutoff settings."],
    ["Exhaust Fan Fault", "Exhaust fan fault", "Set to run but under 200 rpm. Heat is locked off. Check the fan plug and that the blades turn."],
    ["Circulation Fan Fault", "Circulation fan fault", "Set to run but under 200 rpm. Check the fan plug and that the blades turn."],
    ["Climate Sensor Fault", "Climate sensor fault", "A probe is not reading, or probes A and B disagree by more than 4 °F or 5 % for 5 minutes. Check the probe plugs."]
  ];
  var PHASES = {
    "idle": ["IDLE", "#8A99A6"], "surface drying": ["SURFACE", "#4FA3F7"], "drying": ["DRYING", "#3FA34D"],
    "finishing": ["FINISHING", "#5BD16A"], "done": ["DONE", "#E8A33D"]
  };

  var root, $ = function (id) { return document.getElementById("bd-" + id); };
  function set(id, t) { var e = $(id); if (e && e.textContent !== t) e.textContent = t; }
  function width(id, pct) { var e = $(id); if (e) e.style.width = Math.max(0, Math.min(100, isNaN(pct) ? 0 : pct)) + "%"; }

  var toastEl, toastT;
  function toast(t) {
    if (!toastEl) return;
    toastEl.textContent = t; toastEl.style.opacity = "1";
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.style.opacity = "0"; }, 1600);
  }

  function render() {
    // phase and batch
    var ph = txt("text_sensor", "Drying Phase").toLowerCase();
    var P = PHASES[ph] || PHASES.idle;
    var pill = $("phase"); pill.textContent = P[0]; pill.style.background = P[1];
    var running = ph && ph !== "idle" && ph !== "done";
    var tex = txt("select", "Texture"); if (tex === "Droewors") tex = "Droëwors";
    var hrs = num("sensor", "Batch Hours");
    var loss = num("sensor", "Weight Loss"), target = num("number", "Target Weight Loss");
    set("batch", (ph === "idle" || !ph) ? "No batch running" :
      (tex ? tex + " batch" : "Batch") + (isNaN(hrs) ? "" : " · Day " + (Math.floor(hrs / 24) + 1) + " (" + Math.round(hrs) + " h)"));
    set("loss", isNaN(loss) ? "--" : fmt(loss) + "% lost");
    set("target", isNaN(target) ? "" : "of " + fmt(target) + "% target");
    width("fill", loss / target * 100);
    $("fill").style.background = P[1] === "#8A99A6" ? "#3FA34D" : P[1];
    var steps = ["Surface", "Drying", "Finishing", "Done"], idx = ["surface drying", "drying", "finishing", "done"].indexOf(ph);
    var se = $("steps"), sk = String(idx);
    if (se.getAttribute("data-k") !== sk) {
      se.setAttribute("data-k", sk);
      se.innerHTML = steps.map(function (s, i) { return i === idx ? '<b style="color:#E8ECEF">' + s + "</b>" : s; }).join(" → ");
    }
    // v1.5: time left comes from the box's drying-curve estimate (firmware 3.5); older boxes: straight line
    var rate = num("sensor", "Drying Rate"), eta = "";
    var left = num("sensor", "Time Left"), mode = num("sensor", "Time Left Mode");
    function dur(h) { return h < 36 ? Math.max(1, Math.round(h)) + " h" : fmt(h / 24, 1) + " days"; }
    if (running && rate > 0.02 && !isNaN(loss) && !isNaN(target) && target > loss) {
      var pre = (ph === "finishing" ? "Amper daar! " : "") + "Losing " + fmt(rate, 2) + "% an hour · ";
      if (mode === 3) eta = pre + "drying is slowing, may not reach " + fmt(target) + "% at these settings. Check it by feel.";
      else if (!isNaN(left) && mode === 2) eta = pre + "about " + dur(left) + " to go";
      else if (!isNaN(left) && mode === 1) eta = pre + "roughly " + dur(left) + " to go (early guess)";
      else if (isNaN(mode)) eta = pre + "about " + dur((target - loss) / rate) + " to go";
      else eta = pre + "working out time left…";
    } else if (ph === "done") eta = "Lekker! Klaar. Target reached, take it out when you're ready.";
    set("eta", eta);

    // heat, fans, setpoint
    var heat = on("Heat On"); var he = $("heat"); he.textContent = heat ? "● On" : "Off"; he.style.color = heat ? "#E8A33D" : "#E8ECEF";
    var auto = g("switch", "Auto Fan Control"); var isAuto = !!auto && (auto.value === true || auto.state === "ON");
    set("fans", auto ? (isAuto ? "Auto" : "Manual") : "--");
    set("auto", auto ? (isAuto ? "Automatic (tap for manual)" : "Manual (tap for automatic)") : "--");
    var cl = g("climate", "Thermostat"), sp = cl ? parseFloat(cl.target_temperature != null ? cl.target_temperature : cl.target_temperature_low) : NaN;
    // v1.5: the box may run cooler or warmer than the chosen temperature to keep the humidity on target
    var chosen = num("sensor", "Chosen Temperature"), adj = num("sensor", "Humidity Heat Offset");
    var spTxt = isNaN(sp) ? "--" : fmt(cToF(sp)) + "°F";
    if (!isNaN(sp) && !isNaN(adj) && Math.abs(adj) >= 0.4 && !isNaN(chosen))
      spTxt += " (you picked " + fmt(cToF(chosen)) + "°F; " + (adj < 0 ? "cooler to keep the air damper" : "warmer to dry the air") + ")";
    set("sp", spTxt);

    // rods
    [[1, "Rod 1"], [2, "Rod 2"]].forEach(function (r) {
      var w = num("sensor", r[1] + " Weight"), st = num("sensor", r[1] + " Starting Weight"), l = num("sensor", r[1] + " Weight Loss");
      set("w" + r[0], isNaN(w) ? "--" : fmt(w) + " g");
      set("s" + r[0], st > 0 ? "started " + fmt(st) + " g" : "");
      set("l" + r[0], st > 0 && !isNaN(l) ? fmt(l) + "% lost" + (isNaN(target) ? "" : " · target " + fmt(target) + "%") + (on(r[1] + " Done") ? " · done" : "") : (running ? "Empty rod (ignored)" : "Not in a batch"));
      width("f" + r[0], st > 0 ? l / target * 100 : 0);
    });

    // climate
    var t = num("sensor", "Temperature"), rh = num("sensor", "Humidity"), rht = num("sensor", "Humidity Target");
    set("t", isNaN(t) ? "--" : fmt(cToF(t)) + "°F");
    var tt = $("tt");
    if (!isNaN(sp) && !isNaN(t) && running) {
      var diff = cToF(t) - cToF(sp);
      tt.textContent = Math.abs(diff) <= 2 ? "on target (" + fmt(cToF(sp)) + "°F)" : "target " + fmt(cToF(sp)) + "°F";
      tt.style.color = Math.abs(diff) <= 2 ? "#9BE0A8" : "#F5D9A8";
    } else { tt.textContent = running ? "" : "heat off (no batch)"; tt.style.color = ""; }
    set("h", isNaN(rh) ? "--" : fmt(rh) + "%");
    set("ht", isNaN(rht) ? "" : "target " + fmt(rht) + "%");
    var er = num("sensor", "Exhaust Fan RPM"), cr = num("sensor", "Circulation Fan RPM");
    set("rpm", "Exhaust fan " + fmt(er) + " rpm · Circulation " + fmt(cr) + " rpm");

    // faults
    var f = FAULTS.filter(function (x) { return on(x[0]); });
    var fe = $("faults"), key = f.map(function (x) { return x[0]; }).join("|") || "ok";
    if (fe.getAttribute("data-k") !== key) {
      fe.setAttribute("data-k", key);
      fe.className = f.length ? "bad" : "ok";
      fe.innerHTML = f.length ? f.map(function (x) { return "<p><b>" + x[1] + "</b>" + x[2] + "</p>"; }).join("") : check + "No faults. Everything is working.";
    }

    // settings fields: fill once, and again when not being edited
    fillField("sp", !isNaN(chosen) ? Math.round(cToF(chosen)) : (isNaN(sp) ? NaN : Math.round(cToF(sp))));
    fillField("loss", target);
    fillField("rhe", num("number", "Humidity Target Early"));
    fillField("rhl", num("number", "Humidity Target Late"));
    var cut = num("number", "Over-Temperature Cutoff");
    fillField("cut", isNaN(cut) ? NaN : Math.round(cToF(cut)));
    // firmware update (v3.3c)
    var u = g("update", "Firmware Update"), ust = u ? String(u.state || "").toUpperCase() : "";
    // v1.4: only offer an update that is NEWER than what's running (never a downgrade)
    function vnum(v) { return String(v || "").split(".").map(function (x) { return parseInt(x, 10) || 0; }); }
    function newer(a, b) { a = vnum(a); b = vnum(b); for (var i = 0; i < Math.max(a.length, b.length); i++) { if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0); } return false; }
    var installing = ust.indexOf("INSTALLING") >= 0;
    var avail = installing || (ust.indexOf("AVAILABLE") >= 0 && u && newer(u.latest_version, u.current_version));
    $("upd").style.display = avail ? "flex" : "none";
    if (u) {
      set("updt", ust.indexOf("INSTALLING") >= 0 ? "Installing update… don't unplug the box" : "Update available: version " + (u.latest_version || u.value || ""));
      set("upds", (u.summary || "") + (u.current_version ? " (now running " + u.current_version + ")" : ""));
    }
    set("fw", u && u.current_version ? "Firmware " + u.current_version : "");
    set("testres", txt("text_sensor", "Self Test Result") ? "Self test: " + txt("text_sensor", "Self Test Result") : "");
  }
  function fillField(id, v) {
    var e = $(id);
    if (!e || document.activeElement === e || e.getAttribute("data-dirty")) return;
    e.value = isNaN(v) ? "" : String(Math.round(v * 10) / 10);
  }

  function confirmRun(msg, fn) { if (window.confirm(msg)) fn(); }

  function wire() {
    root.addEventListener("click", function (ev) {
      var b = ev.target.closest("button");
      if (!b) return;
      var st = b.getAttribute("data-start");
      if (st) {
        var ph = txt("text_sensor", "Drying Phase").toLowerCase();
        var running = ph && ph !== "idle" && ph !== "done";
        confirmRun((running ? "A batch is running. Start a new " : "Start a ") + st + " batch now? Hang the meat first: the box weighs it as it is now.",
          function () { act("button", "Start " + st, "press"); });
        return;
      }
      var sid = b.getAttribute("data-set");
      if (sid) {
        var inp = $(sid), v = parseFloat(inp.value);
        if (isNaN(v)) { toast("Enter a number"); return; }
        inp.removeAttribute("data-dirty");
        if (sid === "sp") act("climate", "Thermostat", "set", { target_temperature: fToC(v).toFixed(1) });
        else if (sid === "loss") act("number", "Target Weight Loss", "set", { value: v });
        else if (sid === "rhe") act("number", "Humidity Target Early", "set", { value: v });
        else if (sid === "rhl") act("number", "Humidity Target Late", "set", { value: v });
        else if (sid === "cut") act("number", "Over-Temperature Cutoff", "set", { value: fToC(v).toFixed(1) });
        return;
      }
      switch (b.id) {
        case "bd-end": confirmRun("End this batch? The heat turns off.", function () { act("button", "End Batch", "press"); }); break;
        case "bd-tare": confirmRun("Tare the scales? Both rods must be EMPTY. This also ends any batch.", function () { act("button", "Tare Scales", "press"); }); break;
        case "bd-test": act("button", "Run Self Test", "press"); set("testres", "Self test: running… (about 75 s)"); break;
        case "bd-relay": act("button", "Relay Test 10 s", "press"); break;
        case "bd-restart": confirmRun("Restart the box? It takes about 20 seconds.", function () { act("button", "Restart", "press"); }); break;
        case "bd-auto":
          var a = g("switch", "Auto Fan Control"), isA = !!a && (a.value === true || a.state === "ON");
          act("switch", "Auto Fan Control", isA ? "turn_off" : "turn_on"); break;
        case "bd-svc": showDash(false); break;
        case "bd-login": saveLogin(); break;
        case "bd-updb": confirmRun("Install the update now? The box restarts when it's done (about 2 minutes). Leave it plugged in.", function () { act("update", "Firmware Update", "install"); }); break;
      }
    });
    root.addEventListener("input", function (ev) { if (ev.target.tagName === "INPUT") ev.target.setAttribute("data-dirty", "1"); });
  }

  // v1.4: change the web page login (the box stores it; the door screen can reset it)
  function saveLogin() {
    var u = $("nu").value.trim(), p1 = $("np").value, p2 = $("np2").value;
    var bad = /[\s:"\\]/;
    if (!u || u.length > 32 || bad.test(u)) { set("loginres", "Username: 1 to 32 characters, no spaces, colons, quotes or backslashes."); return; }
    if (p1.length < 8 || p1.length > 64 || bad.test(p1)) { set("loginres", "Password: 8 to 64 characters, no spaces, colons, quotes or backslashes."); return; }
    if (p1 !== p2) { set("loginres", "The two passwords don't match."); return; }
    confirmRun("Change the login to username \"" + u + "\"? The page will ask you to log in again with the new details.", function () {
      fetch("/login", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: "user=" + encodeURIComponent(u) + "&pass=" + encodeURIComponent(p1) })
        .then(function (r) { return r.text().then(function (t) { return [r.ok, t]; }); })
        .then(function (x) {
          if (!x[0]) { set("loginres", x[1] || "The box didn't accept that login."); return; }
          $("np").value = ""; $("np2").value = "";
          set("loginres", "Saved. Log in again with the new username and password.");
          setTimeout(function () { location.reload(); }, 2500);
        })
        .catch(function () { set("loginres", "Couldn't reach the box. Try again."); });
    });
  }

  var svcLoaded = false;
  function loadService() {
    if (svcLoaded || document.querySelector("esp-app script, script[data-esp]")) return;
    svcLoaded = true;
    if (!document.querySelector("esp-app")) document.body.appendChild(document.createElement("esp-app"));
    var sc = document.createElement("script");
    sc.type = "module"; sc.src = "https://oi.esphome.io/v3/www.js"; sc.setAttribute("data-esp", "1");
    sc.onerror = function () { svcLoaded = false; toast("The service page needs internet"); showDash(true); };
    document.head.appendChild(sc);
  }
  function showDash(yes) {
    if (!yes) loadService();
    root.style.display = yes ? "block" : "none";
    document.getElementById("bdback").style.display = yes ? "none" : "block";
    try { localStorage.setItem("bd-service", yes ? "" : "1"); } catch (e) {}
  }

  var queued = false;
  // ---------- v1.3: drying-cycle history ----------
  var TEX = ["Wet", "Medium", "Dry", "Droëwors"], WHY = ["", "Done", "Ended", "Restarted", "Tared"];
  function dateOf(ep) { return ep ? new Date(ep * 1000).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "date unknown"; }
  function chart(rows) {
    if (!rows.length) return '<span class="muted">The first point is saved 15 minutes after a batch starts.</span>';
    // v1.4: a narrower drawing on phones so the labels stay readable; left axis now 20..100 so dry-room humidity shows
    var phone = (window.innerWidth || 900) < 640, FS = phone ? 13 : 11;
    var W = phone ? 420 : 900, H = phone ? 300 : 260, L = 34, R = 38, T = 10, B = 26, iw = W - L - R, ih = H - T - B;
    var maxH = Math.max(6, rows[rows.length - 1][0] / 60);
    function X(min) { return L + (min / 60) / maxH * iw; }
    function Yl(v) { return T + ih - (v - 20) / 80 * ih; }        // left axis: 20..100 (°F and RH %)
    function Yr(v) { return T + ih - v / 70 * ih; }               // right axis: 0..70 % loss
    var out = ['<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto" role="img" aria-label="Batch history chart">'];
    for (var g = 20; g <= 100; g += 20) out.push('<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Yl(g) + '" y2="' + Yl(g) + '" stroke="#26313B"/><text x="' + (L - 6) + '" y="' + (Yl(g) + 4) + '" fill="#8A99A6" font-size="' + FS + '" text-anchor="end">' + g + '</text>');
    for (var r2 = 0; r2 <= 70; r2 += 35) out.push('<text x="' + (W - R + 6) + '" y="' + (Yr(r2) + 4) + '" fill="#8A99A6" font-size="' + FS + '">' + r2 + '%</text>');
    var step = maxH > 72 ? 24 : (maxH > 24 ? 12 : 6);
    for (var hh = 0; hh <= maxH; hh += step) out.push('<text x="' + X(hh * 60) + '" y="' + (H - 6) + '" fill="#8A99A6" font-size="' + FS + '" text-anchor="middle">' + hh + ' h</text>');
    var bw = Math.max(1, iw / maxH / 4);
    rows.forEach(function (r) { if (r[4] > 0) out.push('<rect x="' + (X(r[0]) - bw) + '" y="' + (T + ih - 6) + '" width="' + bw + '" height="6" fill="#9C2B2E" opacity="' + (0.25 + r[4] / 133) + '"/>'); });
    // v1.5: smooth each line with a centred moving average (k samples each side, 15 min apart) so the
    // heater's on/off ripple doesn't hide the trend. Gaps (null) stay gaps.
    function line(color, pick, k) {
      var vals = rows.map(pick), d = "", pen = false;
      if (k) vals = vals.map(function (v, i) {
        if (v == null) return null;
        var s = 0, n = 0;
        for (var j = Math.max(0, i - k); j <= Math.min(vals.length - 1, i + k); j++) if (vals[j] != null) { s += vals[j]; n++; }
        return s / n;
      });
      rows.forEach(function (r, i) { var v = vals[i]; if (v == null) { pen = false; return; } d += (pen ? "L" : "M") + X(r[0]).toFixed(1) + " " + v.toFixed(1); pen = true; });
      if (d) out.push('<path d="' + d + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round"/>');
    }
    line("#E8A33D", function (r) { return r[1] === 1023 ? null : Yl(Math.max(20, Math.min(100, r[1] / 10 * 1.8 + 32))); }, 4);   // temperature: 2 h average
    line("#4FA3E0", function (r) { return r[2] === 127 ? null : Yl(Math.max(20, Math.min(100, r[2]))); }, 4);                   // humidity: 2 h average
    line("#3FA34D", function (r) { return r[7] === 1023 ? null : Yr(Math.max(0, Math.min(70, r[7] / 10 - 20))); }, 1);
    line("#B98BE0", function (r) { return r[8] === 1023 ? null : Yr(Math.max(0, Math.min(70, r[8] / 10 - 20))); }, 1);
    out.push("</svg>");
    return out.join("");
  }
  function loadHistory() {
    fetch("/log.json", { cache: "no-store" }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      var rows = j.rows || [];
      $("chart").innerHTML = chart(rows);
      set("hinfo", (j.active ? "Started " : "Last batch started ") + dateOf(j.start) + (rows.length ? " · " + rows.length + " points" : ""));
      var b = j.batches || [];
      $("past").innerHTML = b.length ? '<table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="color:#8A99A6;text-align:left"><th>Started</th><th>Texture</th><th>Meat</th><th>Lost</th><th>Hours</th><th>End</th></tr>' +
        b.map(function (x) {
          return "<tr><td>" + dateOf(x[0]) + "</td><td>" + (TEX[x[5]] || "") + "</td><td>" + Math.round((x[1] + x[2]) / 10) / 100 + " kg</td><td>" +
            (x[3] / 10).toFixed(1) + "% (aim " + x[9] + "%)</td><td>" + (x[4] / 10).toFixed(1) + "</td><td>" + (WHY[x[6]] || "") + "</td></tr>";
        }).join("") + "</table>" : "No finished batches yet.";
    }).catch(function () { $("chart").innerHTML = '<span class="muted">History needs box firmware 3.4 or newer.</span>'; });
  }

  function schedule() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; render(); }); } }

  function connect() {
    var es = new EventSource("/events");
    es.addEventListener("state", function (e) {
      try { var d = JSON.parse(e.data); S[keyOf(d)] = d; lastMsg = Date.now(); schedule(); } catch (x) {}
    });
    ["ping", "log", "message"].forEach(function (t) { es.addEventListener(t, function () { lastMsg = Date.now(); }); });
    es.onerror = function () { /* the browser retries by itself */ };
  }

  function health() {
    var age = Date.now() - lastMsg, ok = lastMsg && age < 25000;
    $("dot").style.background = ok ? "#3FA34D" : "#E8A33D";
    set("live", ok ? "Online" : (lastMsg ? "Reconnecting…" : "Connecting…"));
    $("lost").style.display = lastMsg && age > 45000 ? "block" : "none";
  }

  function start() {
    if (!document.querySelector('meta[name="viewport"]')) {
      var m = document.createElement("meta"); m.name = "viewport"; m.content = "width=device-width, initial-scale=1"; document.head.appendChild(m);
    }
    document.title = "Smart Biltong Box";
    var fav = document.querySelector('link[rel~="icon"]') || document.createElement("link");
    fav.rel = "icon"; fav.href = BADGE; document.head.appendChild(fav);
    var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    root = document.createElement("div"); root.id = "bd"; root.innerHTML = html; document.body.appendChild(root);
    toastEl = document.createElement("div"); toastEl.id = "bdtoast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl);
    var back = document.createElement("button"); back.id = "bdback"; back.type = "button"; back.textContent = "‹ Back to dashboard";
    back.onclick = function () { showDash(true); }; document.body.appendChild(back);
    wire();
    var svc = false; try { svc = localStorage.getItem("bd-service") === "1"; } catch (e) {}
    showDash(!svc);
    render();
    connect();
    setInterval(health, 2000);
    loadHistory(); setInterval(loadHistory, 5 * 60 * 1000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
