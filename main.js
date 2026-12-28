/* SETTINGS: change the WhatsApp number here once and every button on the site uses it. */
const SETTINGS = {
  whatsapp: "15878389102",               // digits only, with country code
  prices: { interior: 150, full: 200 }   // starting prices for a sedan or coupe
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = (el, fn, margin = "0px") => {
  const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin, threshold: .15 });
  io.observe(el);
};

/* WhatsApp links */
$$('a[href^="https://wa.me/"]').forEach(a => { a.href = a.href.replace(/wa\.me\/\d+/, "wa.me/" + SETTINGS.whatsapp); });

/* menu */
const burger = $(".burger"), nav = $(".nav");
const menu = open => {
  nav.classList.toggle("open", open); document.documentElement.classList.toggle("locked", open);
  burger.setAttribute("aria-expanded", open); $("span", burger).textContent = open ? "Close" : "Menu";
};
burger.addEventListener("click", () => menu(!nav.classList.contains("open")));
document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { menu(false); burger.focus(); } });
matchMedia("(min-width: 1201px)").addEventListener("change", () => menu(false));

/* 3D car: loads after the page is ready, the picture stays if 3D is not available */
$$("[data-car]").forEach(box => {
  const view = $(".car-view", box), canvas = $("canvas", box), range = $("input[type=range]", box), wash = $("[data-wash]", box),
    note = $(".car-note", box), chips = $$("[data-view]", box), paints = $$("[name=paint]", box);
  const VIEW = {
    whole: { yaw: .62, pitch: .2, dist: 1, look: [0, .62, 0] }, front: { yaw: 1.32, pitch: .13, dist: .66, look: [1.2, .6, 0] },
    wheels: { yaw: .42, pitch: .07, dist: .44, look: [1.35, .42, .5] }, glass: { yaw: .8, pitch: .42, dist: .62, look: [.3, 1.05, 0] }, back: { yaw: -2.2, pitch: .2, dist: .72, look: [-1, .72, 0] }
  };
  let car, run = 0;
  const label = () => { wash.textContent = +range.value > 97 ? "Make it dirty" : "Wash the car"; range.style.setProperty("--v", range.value + "%"); };
  const go = (to, ms = 2600) => {
    cancelAnimationFrame(run); const from = +range.value, t0 = performance.now();
    if (calm) { range.value = to; label(); car && car.clean(to / 100); return; }
    const step = t => {
      const k = Math.min(1, (t - t0) / ms), v = from + (to - from) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
      range.value = v; label(); car && car.clean(v / 100); if (k < 1) run = requestAnimationFrame(step);
    };
    run = requestAnimationFrame(step);
  };
  label();
  const start = async () => {
    try {
      const { createCar } = await import("./car.js");
      const checked = paints.find(p => p.checked);
      car = createCar(canvas, { calm, color: checked && checked.value, yaw: calm ? .62 : -.35 });
      car.st.clean = car.st.tClean = range.value / 100; car.view(VIEW.whole);
      requestAnimationFrame(() => requestAnimationFrame(() => box.classList.add("on")));
    } catch (err) { box.classList.add("off"); return; }

    /* turn with finger or mouse; vertical swipes still scroll the page */
    let p = null;
    view.addEventListener("pointerdown", e => { p = { x: e.clientX, y: e.clientY, id: e.pointerId, v: 0 }; car.hold(true); box.classList.add("held"); });
    addEventListener("pointermove", e => {
      if (!p || e.pointerId !== p.id) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; p.v = dx;
      car.spin(-dx * .0085, e.pointerType === "mouse" ? dy * .004 : 0);
    });
    const end = e => { if (p && e.pointerId === p.id) { if (!calm) car.spin(-p.v * .05); p = null; car.hold(false); } };
    addEventListener("pointerup", end); addEventListener("pointercancel", end);
    let sy = scrollY;
    if (!calm) addEventListener("scroll", () => { const d = scrollY - sy; sy = scrollY; if (box.getBoundingClientRect().bottom > 0 && !p) car.spin(d * .0009); }, { passive: true });
    chips.forEach(c => c.addEventListener("click", () => {
      chips.forEach(o => o.setAttribute("aria-pressed", o === c)); note.textContent = c.dataset.note; car.view(VIEW[c.dataset.view]);
      if (c.dataset.view !== "whole" && +range.value < 97) go(100, 1600);
    }));
    paints.forEach(i => i.addEventListener("change", () => car.paint(i.value)));
  };
  range.addEventListener("input", () => { cancelAnimationFrame(run); label(); car && car.clean(range.value / 100); });
  wash.addEventListener("click", () => go(+range.value > 97 ? 0 : 100, +range.value > 97 ? 1400 : 2600));
  const later = window.requestIdleCallback || (f => setTimeout(f, 200));
  seen(box, () => later(start, { timeout: 1500 }), "300px");
});

/* price picker */
const money = (el, to) => {
  const from = +(el.dataset.v || to); el.dataset.v = to;
  if (calm || from === to) { el.textContent = "From $" + to; return; }
  const t0 = performance.now(), id = el.dataset.run = String(t0);
  const step = t => { if (el.dataset.run !== id) return; const k = Math.min(1, Math.max(0, (t - t0) / 420)), e = 1 - Math.pow(1 - k, 3); el.textContent = "From $" + Math.round(from + (to - from) * e); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
};
const picker = $(".picker");
if (picker) {
  const fig = $(".figure", picker), note = $(".note", picker), cta = $(".picker-out .btn", picker);
  const names = { interior: "interior detail", full: "interior and exterior detail" };
  const update = () => {
    const v = $("[name=pv]:checked", picker).value, s = $("[name=ps]:checked", picker).value;
    if (v === "sedan") {
      fig.classList.remove("words"); money(fig, SETTINGS.prices[s]);
      note.textContent = "Starting price for a sedan or coupe " + names[s] + ". Your final price is confirmed from photos before you book.";
    } else {
      fig.dataset.run = ""; fig.textContent = "Priced from your photos"; fig.classList.add("words");
      note.textContent = (v === "suv" ? "SUVs" : "Trucks and vans") + " vary a lot in size, so we quote each one. You get the full price before you book.";
    }
    cta.href = "get-a-quote.html?vehicle=" + v + "&service=" + s;
  };
  picker.addEventListener("change", update); update();
}

/* vacuum the seats */
$$("[data-vac]").forEach(box => {
  const cv = $("canvas", box), g = cv.getContext("2d"), pct = $("[data-pct]", box), bar = $(".meter i", box), btn = $("button", box), done = $(".vac-done", box);
  let W = 0, H = 0, bits = [], mouse = null, raf = 0, total = 0, auto = 0, live = false;
  const COL = ["#e8d2a4", "#c99a5b", "#f3e6c8", "#a8763e", "#d8b98a"];
  const fill = () => {
    const n = W < 500 ? 170 : 300;
    bits = Array.from({ length: n }, (_, i) => {
      const hair = i % 5 === 0;
      return { x: W * (.05 + Math.random() * .9), y: H * (.2 + Math.pow(Math.random(), .75) * .76), r: hair ? 8 + Math.random() * 12 : 1.4 + Math.random() * 3.2, a: Math.random() * 6.3, hair, c: hair ? "#cfc6b6" : COL[i % 5], k: Math.random() - .5, vx: 0, vy: 0 };
    });
    total = n; done.hidden = true; box.classList.remove("clean"); btn.textContent = "Vacuum it for me"; show();
  };
  const show = () => { const p = Math.round((1 - bits.length / total) * 100); pct.textContent = p + "%"; bar.style.width = p + "%"; };
  const size = () => {
    const r = cv.getBoundingClientRect(); if (!r.width) return; const d = Math.min(devicePixelRatio || 1, 2), nw = r.width, nh = r.height;
    bits.forEach(b => { b.x *= nw / (W || nw); b.y *= nh / (H || nh); });
    W = nw; H = nh; cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); if (!total) fill(); kick();
  };
  const draw = () => {
    raf = 0; g.clearRect(0, 0, W, H); let moving = false;
    const R = Math.max(54, W * .085);
    if (auto) {
      auto += .011; const row = Math.floor(auto * 1.0), f = auto - row; const y = H * (.26 + row * .17);
      mouse = { x: W * (row % 2 ? 1 - f : f), y: Math.min(y, H * .95) }; moving = true; if (row > 4) { auto = 0; bits = bits.slice(0, 0); mouse = null; }
    }
    const before = bits.length;
    bits = bits.filter(b => {
      if (mouse) {
        const dx = mouse.x - b.x, dy = mouse.y - b.y, d = Math.hypot(dx, dy);
        if (d < 15) return false;
        if (d < R * 1.35) { const f = (1 - d / (R * 1.35)) * 3.4 + .5; b.vx += dx / d * f; b.vy += dy / d * f; b.a += .2; }
      }
      b.vx *= .8; b.vy *= .8; b.x += b.vx; b.y += b.vy; if (Math.abs(b.vx) + Math.abs(b.vy) > .05) moving = true;
      if (b.hair) { g.strokeStyle = b.c; g.lineWidth = 1.2; g.beginPath(); const c = Math.cos(b.a) * b.r, s = Math.sin(b.a) * b.r; g.moveTo(b.x - c, b.y - s); g.quadraticCurveTo(b.x - s * b.k * 2, b.y + c * b.k * 2, b.x + c, b.y + s); g.stroke(); }
      else { g.fillStyle = b.c; g.beginPath(); g.ellipse(b.x, b.y, b.r, b.r * .7, b.a, 0, 7); g.fill(); }
      return true;
    });
    if (bits.length !== before) show();
    if (mouse) {
      g.save(); g.translate(mouse.x, mouse.y); g.strokeStyle = "#ffd53d"; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 19, 0, 7); g.stroke(); g.fillStyle = "rgba(0,0,0,.75)"; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); g.strokeStyle = "rgba(255,213,61,.35)"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R * .8, 0, 7); g.stroke(); g.restore();
    }
    if (bits.length <= total * .02 && done.hidden) { bits = []; auto = 0; mouse = null; show(); done.hidden = false; box.classList.add("clean"); btn.textContent = "Mess it up again"; moving = true; }
    if (live && (moving || mouse)) kick();
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  const at = e => { const r = cv.getBoundingClientRect(); auto = 0; if (done.hidden) mouse = { x: e.clientX - r.left, y: e.clientY - r.top }; kick(); };
  cv.addEventListener("pointermove", at); cv.addEventListener("pointerdown", at);
  ["pointerleave", "pointercancel", "pointerup"].forEach(n => cv.addEventListener(n, e => { if (n === "pointerup" && e.pointerType === "mouse") return; if (!auto) mouse = null; kick(); }));
  btn.addEventListener("click", () => { if (!bits.length) { fill(); kick(); } else if (calm) { bits = []; kick(); } else { auto = .001; kick(); } });
  new ResizeObserver(size).observe(cv);
  new IntersectionObserver(e => { live = e[0].isIntersecting; if (live) kick(); }).observe(cv);
});

/* example chat plays once when it comes into view */
$$("[data-chat]").forEach(box => {
  if (calm) return;
  const li = $$(".chat li", box); box.classList.add("wait");
  seen(box, () => li.forEach((l, i) => setTimeout(() => l.classList.add("in"), 250 + i * 850)));
});

/* price dots */
$$("[data-range]").forEach(box => {
  const data = JSON.parse(box.dataset.range), plot = $(".plot", box), text = $(".range-text", box), lo = 60, hi = 280, X = v => (v - lo) / (hi - lo) * 100;
  [100, 150, 200, 250].forEach(v => { const t = document.createElement("span"); t.className = "tick"; t.style.left = X(v) + "%"; t.textContent = "$" + v; plot.append(t); });
  const dots = Array.from({ length: 8 }, () => { const d = document.createElement("i"); d.className = "dot"; plot.append(d); return d; });
  const us = document.createElement("b"); us.className = "mark"; plot.append(us);
  const set = k => {
    const n = {}; dots.forEach((d, i) => { const v = data[k][i]; d.style.opacity = v ? 1 : 0; if (!v) return; const key = Math.round(v / 9); n[key] = (n[key] || 0) + 1; d.style.left = X(v) + "%"; d.style.bottom = 34 + (n[key] - 1) * 24 + "px"; });
    const p = SETTINGS.prices[k]; us.style.left = X(p) + "%"; us.textContent = "Us $" + p;
    text.textContent = (k === "full" ? "Interior and exterior" : "Interior") + ": other detailers start at $" + Math.min(...data[k]) + " to $" + Math.max(...data[k]) + ". We start at $" + p + ".";
    $$("[data-k]", box).forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
  };
  $$("[data-k]", box).forEach(b => b.addEventListener("click", () => set(b.dataset.k)));
  set(calm ? "full" : "interior"); if (!calm) seen(box, () => setTimeout(() => set("full"), 350));
});

/* FAQ search */
$$("[data-faq]").forEach(box => {
  const input = $("#find", box), out = $("p", box);
  input.addEventListener("input", () => {
    const q = input.value.trim().toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
    $$(".fgroup", box).forEach(gr => {
      let any = false;
      $$("details", gr).forEach(d => { const t = d.textContent.toLowerCase(), ok = q.every(w => t.includes(w)); d.hidden = !ok; d.open = ok && q.length > 0 && q.join("").length > 2; if (ok) { any = true; n++; } });
      gr.hidden = !any;
    });
    out.textContent = !q.length ? "" : n ? n + (n === 1 ? " answer" : " answers") : "No match. Try another word, or ask us on WhatsApp.";
  });
});

/* quote in four steps */
const form = $("#quote");
if (form) {
  const panes = $$("[data-pane]", form), prog = $$(".prog button", form), back = $("[data-back]", form), next = $("[data-next]", form), aside = $(".live"), done = $("#done");
  const L = { sedan: "Sedan or coupe", suv: "SUV", truck: "Truck or van", interior: "Interior only", full: "Interior and exterior" };
  const KEY = "curbgleam-quote"; let at = 0, reach = 0;
  const store = { get() { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }, set(v) { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* private mode */ } } };
  const val = n => { const f = new FormData(form); return (f.get(n) || "").toString().trim(); };
  const pick = (n, v) => { const el = $$(`[name=${n}]`, form).find(i => i.value === v); if (el) el.checked = true; };

  const saved = store.get(), q = new URLSearchParams(location.search);
  ["car", "zip", "day", "time", "name", "notes"].forEach(n => { if (saved[n]) $("#" + n).value = saved[n]; });
  ["vehicle", "service", "city"].forEach(n => { if (saved[n]) pick(n, saved[n]); });
  (saved.condition || []).forEach(v => pick("condition", v));
  ["vehicle", "service"].forEach(n => { if (q.get(n)) pick(n, q.get(n)); });
  const d = new Date(), day = $("#day"); day.min = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  if (day.value && day.value < day.min) day.value = "";

  const message = () => {
    const f = new FormData(form), out = ["Hi, I'd like a quote for mobile detailing."];
    if (val("name")) out.push("Name: " + val("name"));
    out.push("Car: " + (val("car") ? val("car") + " (" + L[val("vehicle")] + ")" : L[val("vehicle")]), "Clean: " + L[val("service")]);
    const c = f.getAll("condition"); if (c.length) out.push("Condition: " + c.join(", "));
    if (reach > 1) out.push("Where: " + val("city") + (val("zip") ? ", " + val("zip") : ""));
    if (val("day") || val("time")) out.push("When: " + [val("day"), val("time")].filter(Boolean).join(", "));
    if (val("notes")) out.push("Notes: " + val("notes"));
    return out;
  };
  const refresh = () => {
    $("[data-live]").textContent = message().join("\n");
    const p = $("[data-price]"), s = val("service");
    if (val("vehicle") === "sedan") { money(p, SETTINGS.prices[s]); $("[data-pnote]").textContent = "Starting price. We confirm yours from photos."; }
    else { p.dataset.run = ""; p.textContent = "Priced from photos"; $("[data-pnote]").textContent = "You get the full price before you book."; }
    $("[data-ext]").hidden = s !== "full";
    store.set({ car: $("#car").value, zip: $("#zip").value, day: day.value, time: $("#time").value, name: $("#name").value, notes: $("#notes").value, vehicle: val("vehicle"), service: s, city: val("city"), condition: new FormData(form).getAll("condition") });
  };
  const fail = (id, msg) => { const e = $("#" + id + "-err"); e.textContent = msg; e.hidden = !msg; $("#" + id).setAttribute("aria-invalid", !!msg); return msg ? id : ""; };
  const rules = [
    () => fail("car", $("#car").value.trim() ? "" : "Enter your car's year, make and model."),
    () => "",
    () => fail("zip", /^\d{5}(-\d{4})?$/.test($("#zip").value.trim()) ? "" : "Enter a 5-digit ZIP code."),
    () => fail("name", $("#name").value.trim() ? "" : "Enter your name.")
  ];
  const show = (i, focus = true) => {
    const dir = i >= at ? 1 : -1; at = i; reach = Math.max(reach, i);
    panes.forEach((p, k) => { p.hidden = k !== i; p.style.setProperty("--dir", dir); });
    prog.forEach((b, k) => { b.disabled = k > reach; b.classList.toggle("ok", k < reach && k !== i); if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    back.hidden = i === 0; next.textContent = i === 3 ? "Review and send" : "Next"; refresh();
    if (focus) { $("h2", panes[i]).focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: "start" }); }
  };
  back.addEventListener("click", () => show(at - 1));
  prog.forEach((b, k) => b.addEventListener("click", () => { if (k > at) { const bad = rules[at](); if (bad) return $("#" + bad).focus(); } show(k); }));
  form.addEventListener("input", refresh);
  ["car", "zip", "name"].forEach((id, k) => $("#" + id).addEventListener("input", () => { if ($("#" + id).getAttribute("aria-invalid") === "true") rules[[0, 2, 3][k]](); }));
  form.addEventListener("submit", e => {
    e.preventDefault();
    const bad = rules[at](); if (bad) return $("#" + bad).focus();
    if (at < 3) return show(at + 1);
    const miss = rules.findIndex(r => r()); if (miss > -1) { show(miss); return; }
    if ($("#website").value) return;
    const text = message().concat("I'll send my car photos here.").join("\n");
    $("#summary").textContent = text; $("#send-wa").href = "https://wa.me/" + SETTINGS.whatsapp + "?text=" + encodeURIComponent(text);
    form.hidden = aside.hidden = true; done.hidden = false; $("h2", done).focus({ preventScroll: true }); done.scrollIntoView({ block: "start" });
  });
  $("#copy").addEventListener("click", async e => {
    try { await navigator.clipboard.writeText($("#summary").textContent); e.target.textContent = "Copied"; } catch (err) { e.target.textContent = "Select the text to copy it"; }
  });
  $("#edit").addEventListener("click", () => { done.hidden = true; form.hidden = aside.hidden = false; show(0); });
  show(0, false);
}
