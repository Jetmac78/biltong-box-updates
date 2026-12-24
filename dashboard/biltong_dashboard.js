// Biltong Box dashboard v1.2 (24 Dec 2026): this script is now the box's main page (web_server js_url: /0.js).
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

  var icon = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#E8A33D" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16"/><path d="M8 4v4"/><path d="M12 4v6"/><path d="M16 4v4"/><path d="M7 8c-1 3 0 8 1 12"/><path d="M11 10c-1 3 0 6 1 10"/><path d="M15 8c-1 3 0 8 1 12"/></svg>';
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
    '<header><div class="bar"><div class="brand">' + icon + 'Biltong Box <span class="live"><span class="dot" id="bd-dot"></span><span id="bd-live">Connecting…</span></span></div>' +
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
    '<section class="card row" style="justify-content:space-between">' +
    '<div style="flex:1 1 240px"><h2 style="margin-bottom:4px">Start a new batch</h2><div class="muted">Hang the meat, then pick how you like it. The box does the rest.</div></div>' +
    '<div class="row">' +
    '<button type="button" class="tex" style="background:#9C2B2E" data-start="Wet">Wet<span>50% loss</span></button>' +
    '<button type="button" class="tex" style="background:#B26A00" data-start="Medium">Medium<span>55% loss</span></button>' +
    '<button type="button" class="tex" style="background:#5D4037" data-start="Dry">Dry<span>62% loss</span></button>' +
    '<button type="button" class="ghost" id="bd-end" style="height:64px">End batch</button></div></section>' +
    '<details class="card"><summary><h2>Advanced settings &amp; service</h2><span class="muted">Targets, tare scales, self test ▾</span></summary>' +
    '<div class="set">' + field("sp", "Temperature target (°F)", "°F") + field("loss", "Target weight loss (%)", "%") +
    field("rhe", "Humidity target, first day (%)", "%") + field("rhl", "Humidity target, after (%)", "%") + field("cut", "Over-temperature cutoff (°F)", "°F") +
    '<label>Fan control<span class="in"><button type="button" class="ghost" id="bd-auto" style="flex:1">--</button></span></label></div>' +
    '<div class="svc"><button type="button" class="ghost" id="bd-tare">Tare scales</button><button type="button" class="ghost" id="bd-test">Run self test</button>' +
    '<button type="button" class="ghost" id="bd-relay">Relay test 10 s</button><button type="button" class="ghost" id="bd-restart">Restart box</button></div>' +
    '<p class="sub" id="bd-testres" style="margin:12px 0 0"></p></details>' +
    '<p class="muted" style="text-align:center;margin:4px 0 24px">Biltong Box dashboard · works without internet · <span id="bd-fw"></span></p>' +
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
    var tex = txt("select", "Texture");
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
    var rate = num("sensor", "Drying Rate"), eta = "";
    if (running && rate > 0.02 && !isNaN(loss) && !isNaN(target) && target > loss) {
      var h = (target - loss) / rate;
      eta = "Losing " + fmt(rate, 1) + "% an hour · about " + (h < 36 ? Math.round(h) + " h" : fmt(h / 24, 1) + " days") + " to go";
    } else if (ph === "done") eta = "Target reached. Take it out when you're ready.";
    set("eta", eta);

    // heat, fans, setpoint
    var heat = on("Heat On"); var he = $("heat"); he.textContent = heat ? "● On" : "Off"; he.style.color = heat ? "#E8A33D" : "#E8ECEF";
    var auto = g("switch", "Auto Fan Control"); var isAuto = !!auto && (auto.value === true || auto.state === "ON");
    set("fans", auto ? (isAuto ? "Auto" : "Manual") : "--");
    set("auto", auto ? (isAuto ? "Automatic (tap for manual)" : "Manual (tap for automatic)") : "--");
    var cl = g("climate", "Thermostat"), sp = cl ? parseFloat(cl.target_temperature != null ? cl.target_temperature : cl.target_temperature_low) : NaN;
    set("sp", isNaN(sp) ? "--" : fmt(cToF(sp)) + "°F");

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
    fillField("sp", isNaN(sp) ? NaN : Math.round(cToF(sp)));
    fillField("loss", target);
    fillField("rhe", num("number", "Humidity Target Early"));
    fillField("rhl", num("number", "Humidity Target Late"));
    var cut = num("number", "Over-Temperature Cutoff");
    fillField("cut", isNaN(cut) ? NaN : Math.round(cToF(cut)));
    // firmware update (v3.3c)
    var u = g("update", "Firmware Update"), ust = u ? String(u.state || "").toUpperCase() : "";
    var avail = ust.indexOf("AVAILABLE") >= 0 || ust.indexOf("INSTALLING") >= 0;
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
        case "bd-updb": confirmRun("Install the update now? The box restarts when it's done (about 2 minutes). Leave it plugged in.", function () { act("update", "Firmware Update", "install"); }); break;
      }
    });
    root.addEventListener("input", function (ev) { if (ev.target.tagName === "INPUT") ev.target.setAttribute("data-dirty", "1"); });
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
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
