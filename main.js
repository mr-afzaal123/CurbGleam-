/* SETTINGS: change the WhatsApp number here once and every button on the site uses it. */
const SETTINGS = {
  whatsapp: "15878389102",               // digits only, with country code
  ga: "",                                // Google Analytics ID, like G-ABC1234567. Empty = no analytics
  leads: "https://script.google.com/macros/s/AKfycbxizAc5BPQO6rahOMu0Xc2OXaXB5zN0p-Myhygi2nAGHvEjtMKurE6kl6YmcHvM_PTq/exec",                             // Google Sheet web address (ends in /exec). Empty = requests go by WhatsApp only
  prices: { interior: 199, full: 250 }   // starting prices for a sedan or coupe
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const seen = (el, fn, margin = "0px") => {
  const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin, threshold: .15 });
  io.observe(el);
};

/* counts visits and button taps, only when an analytics ID is set above */
if (SETTINGS.ga) {
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date()); gtag("config", SETTINGS.ga, { allow_google_signals: false, allow_ad_personalization_signals: false });
  addEventListener("load", () => setTimeout(() => { const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + SETTINGS.ga; document.head.append(s); }, 1200));
}
const track = (name, more) => { try { if (window.gtag) gtag("event", name, Object.assign({ page_path: location.pathname }, more)); } catch (e) { /* never break the page */ } };
document.addEventListener("click", e => {
  const a = e.target.closest && e.target.closest('a[href*="wa.me/"]');
  if (a) track(a.id === "send-wa" ? "quote_form_whatsapp_open" : "whatsapp_click", { link_text: (a.textContent || a.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 60) || "Floating button", city: city(), service: page.service || "" });
}, true);

/* remember the city on this device, and name it in every WhatsApp message */
const page = document.body.dataset;
const city = pick => { try { if (pick) localStorage.setItem("curbgleam-city", pick); return page.city || localStorage.getItem("curbgleam-city") || ""; } catch (e) { return page.city || pick || ""; } };
if (page.city) city(page.city);
if (page.service) track("view_service", { service: page.service });
const ask = (service, car) => "https://wa.me/" + SETTINGS.whatsapp + "?text=" + encodeURIComponent("Hi, I'd like a quote for " + (service || "mobile car") + " detailing" + (city() ? " in " + city() : "") + ".\nCar (year, make, model): " + (car ? car + ", " : "") + "\nAddress or ZIP code: ");
const links = () => $$('a[href^="https://wa.me/"]:not(#send-wa):not([data-pick])').forEach(a => { a.href = ask(page.service); });
links();

/* remember which site or advert brought the visitor, for this visit only */
const source = () => { try { return sessionStorage.getItem("curbgleam-from") || ""; } catch (e) { return ""; } };
try {
  const u = new URLSearchParams(location.search), utm = ["utm_source", "utm_medium", "utm_campaign"].map(k => u.get(k)).filter(Boolean).join(" / ");
  const ref = document.referrer && new URL(document.referrer).host !== location.host ? new URL(document.referrer).host : "";
  if (utm || (ref && !source())) sessionStorage.setItem("curbgleam-from", (utm || ref).slice(0, 120));
} catch (e) { /* private mode */ }

/* menu */
const burger = $(".burger"), nav = $(".nav");
const menu = open => {
  nav.classList.toggle("open", open); document.documentElement.classList.toggle("locked", open);
  burger.setAttribute("aria-expanded", open); $("span", burger).textContent = open ? "Close" : "Menu";
};
burger.addEventListener("click", () => menu(!nav.classList.contains("open")));
document.addEventListener("keydown", e => { if (e.key === "Escape" && nav.classList.contains("open")) { menu(false); burger.focus(); } });
matchMedia("(min-width: 1201px)").addEventListener("change", () => menu(false));

/* before and after: one dirty picture, one clean one on top, and an edge to drag. Only transforms move, so it stays smooth on any phone */
$$("[data-car]").forEach(box => {
  const view = $(".car-view", box), clean = $(".clean", box), inner = clean.firstElementChild, edge = $(".edge", box), range = $("input[type=range]", box), wash = $("[data-wash]", box);
  let at = 50, raf = 0, touched = false, held = null;
  const set = v => {
    at = Math.max(0, Math.min(100, v)); const off = at - 100;
    clean.style.transform = "translate3d(" + off + "%,0,0)"; inner.style.transform = "translate3d(" + -off + "%,0,0)"; edge.style.transform = "translate3d(" + off + "%,0,0)";
  };
  const label = () => { range.value = at; wash.textContent = at > 97 ? "Make it dirty" : "Wash the car"; };
  const glide = (stops, ms) => {
    cancelAnimationFrame(raf); if (calm) { set(stops[stops.length - 1]); return label(); }
    const from = [at, ...stops], n = stops.length; let t0 = 0;
    const step = t => {
      t0 = t0 || t; const all = Math.min(n, (t - t0) / ms * n), i = Math.min(n - 1, Math.floor(all)), k = all - i, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      set(from[i] + (from[i + 1] - from[i]) * e); if (all < n) raf = requestAnimationFrame(step); else label();
    };
    raf = requestAnimationFrame(step);
  };
  const stop = () => { touched = true; cancelAnimationFrame(raf); };
  const follow = e => { const r = view.getBoundingClientRect(); set((e.clientX - r.left) / r.width * 100); };
  /* a mouse grabs it anywhere; a finger must move sideways first, so scrolling past still works */
  view.addEventListener("pointerdown", e => {
    if (e.button) return; held = { id: e.pointerId, x: e.clientX, on: e.pointerType === "mouse" };
    if (held.on) { stop(); follow(e); view.setPointerCapture(e.pointerId); }
  });
  view.addEventListener("pointermove", e => {
    if (!held || e.pointerId !== held.id) return;
    if (!held.on) { if (Math.abs(e.clientX - held.x) < 5) return; held.on = true; stop(); view.setPointerCapture(e.pointerId); }
    follow(e);
  });
  const end = e => {
    if (!held || e.pointerId !== held.id) return;
    if (!held.on && e.type === "pointerup") { stop(); const r = view.getBoundingClientRect(); glide([(e.clientX - r.left) / r.width * 100], 350); }
    held = null; label();
  };
  ["pointerup", "pointercancel"].forEach(n => view.addEventListener(n, end));
  range.addEventListener("input", () => { stop(); set(+range.value); label(); });
  wash.addEventListener("click", () => { stop(); at > 97 ? glide([0], 1100) : glide([100], 1700); });
  $$("[name=paint]", box).forEach(i => i.addEventListener("change", async () => {
    const pics = $$("img", view), next = pics.map((im, k) => { const n = new Image(), f = "car-" + i.value + (k ? "-clean" : "-dirty"); n.sizes = im.sizes; n.srcset = f + "-small.webp 800w, " + f + ".webp 1400w"; n.src = f + ".webp"; return n; });
    try { await Promise.all(next.map(n => n.decode())); } catch (e) { return; }
    if (i.checked) pics.forEach((im, k) => { im.srcset = next[k].srcset; im.src = next[k].src; });
  }));
  label();
  /* one small sweep, so people see that it moves */
  if (!calm) { const show = () => setTimeout(() => seen(view, () => { if (!touched) glide([88, 50], 2600); }), 500); document.readyState === "complete" ? show() : addEventListener("load", show); }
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
  const fig = $(".figure", picker), note = $(".note", picker), cta = $(".picker-out .btn-main", picker);
  const names = { interior: "interior detail", full: "interior and exterior detail" };
  const update = () => {
    const v = $("[name=pv]:checked", picker).value, s = $("[name=ps]:checked", picker).value;
    if (v === "sedan") {
      fig.classList.remove("words"); money(fig, SETTINGS.prices[s]);
      note.textContent = "Starting price for a sedan or coupe " + names[s] + ". This is not a fixed price. We confirm yours after we see your address, photos and the condition of the car.";
    } else {
      fig.dataset.run = ""; fig.textContent = "Priced from your photos"; fig.classList.add("words");
      note.textContent = (v === "suv" ? "SUVs" : "Trucks and vans") + " vary a lot in size, so we quote each one. You get the full price before you book.";
    }
    cta.href = "get-a-quote.html?vehicle=" + v + "&service=" + s;
    $("[data-pick]", picker).href = ask(s === "full" ? "interior and exterior" : "interior", { sedan: "sedan or coupe", suv: "SUV", truck: "truck or van" }[v]);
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
    const r = cv.getBoundingClientRect(); if (!r.width) return; const d = Math.min(devicePixelRatio || 1, 1.5), nw = r.width, nh = r.height;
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
  seen(box, () => new ResizeObserver(size).observe(cv), "300px");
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
  ["car", "zip", "day", "time", "name", "phone", "email", "notes"].forEach(n => { if (saved[n]) $("#" + n).value = saved[n]; });
  ["vehicle", "service", "city", "reply"].forEach(n => { if (saved[n]) pick(n, saved[n]); });
  (saved.condition || []).forEach(v => pick("condition", v));
  ["vehicle", "service", "city"].forEach(n => { if (q.get(n)) pick(n, q.get(n)); });
  if (!val("city")) pick("city", city());
  const d = new Date(), day = $("#day"); day.min = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
  if (day.value && day.value < day.min) day.value = "";

  /* no sheet connected yet: only WhatsApp can receive requests */
  if (!SETTINGS.leads) { pick("reply", "whatsapp"); $(".reach", form).hidden = true; }
  /* WhatsApp number: country code from the list, then only the digits that belong after it */
  const land = $("#country"), tel = $("#phone"), dial = () => land.selectedOptions[0].dataset;
  const right = (n, d) => d.l.split(",").includes(String(n.length)) && !/^(\d)\1+$/.test(n) && (d.c !== "1" || /^[2-9]\d\d[2-9]\d{6}$/.test(n));
  const trunk = (n, d) => d.t && n.startsWith(d.t) && (d.t === "0" || !d.l.split(",").includes(String(n.length))) ? n.slice(d.t.length) : n;
  const local = (v, d) => {
    const n = trunk(v.replace(/\D/g, ""), d), rest = n.startsWith(d.c) ? trunk(n.slice(d.c.length), d) : "";
    return !right(n, d) && rest && right(rest, d) ? rest : n;
  };
  /* a number pasted with + or 00 already names its country, so pick it in the list */
  const MAIN = ["US", "GB", "RU", "IT", "AU", "NO", "FI", "MA", "GP", "RE"];
  const detect = () => {
    const v = tel.value.trim(); if (!/^(\+|00)/.test(v)) return;
    const n = v.replace(/\D/g, "").replace(/^00/, ""), size = o => o.dataset.c.length, main = o => MAIN.includes(o.value);
    const hit = n.startsWith(dial().c) ? land.selectedOptions[0] : [...land.options].filter(o => n.startsWith(o.dataset.c)).sort((a, b) => size(b) - size(a) || main(b) - main(a))[0];
    if (!hit) return;
    land.value = hit.value; tel.value = trunk(n.slice(size(hit)), hit.dataset);
  };
  const intl = v => { const d = dial(), n = local(v, d); return right(n, d) ? "+" + d.c + n : ""; };
  const phoneError = () => {
    const d = dial(), n = local(tel.value, d), want = d.l.split(",");
    if (!n) return "Enter your WhatsApp number.";
    if (!want.includes(String(n.length))) return "This number should have " + want.join(" or ") + " digits after +" + d.c + ". You entered " + n.length + ".";
    return right(n, d) ? "" : "Check this number. It is not a valid number for this country.";
  };
  const showNumber = () => {
    const full = intl(tel.value), c = dial().c, n = full.slice(c.length + 1);
    $("#dial-code").textContent = "+" + c;
    $("#phone-hint").textContent = full ? "We will message +" + c + " " + (n.length === 10 ? n.slice(0, 3) + " " + n.slice(3, 6) + " " + n.slice(6) : n) + ". Please check that it is right." : "Pick the country, then type the number without the country code.";
  };
  if (saved.country) land.value = saved.country;
  if (!land.value) land.value = "US";

  const message = () => {
    const f = new FormData(form), out = ["Hi, I'd like a quote for mobile detailing."];
    if (val("name")) out.push("Name: " + val("name"));
    out.push("Car: " + (val("car") ? val("car") + " (" + L[val("vehicle")] + ")" : L[val("vehicle")]), "Clean: " + L[val("service")]);
    const c = f.getAll("condition"); if (c.length) out.push("Condition: " + c.join(", "));
    if (val("city") || val("zip")) out.push("Where: " + [val("city"), val("zip")].filter(Boolean).join(", "));
    if (val("day") || val("time")) out.push("When: " + [val("day"), val("time")].filter(Boolean).join(", "));
    if (val("notes")) out.push("Notes: " + val("notes"));
    return out;
  };
  const refresh = () => {
    $("[data-live]").textContent = message().join("\n");
    const p = $("[data-price]"), s = val("service");
    if (val("vehicle") === "sedan") { money(p, SETTINGS.prices[s]); $("[data-pnote]").textContent = "Starting price, not a fixed price. We confirm yours after your address and photos."; }
    else { p.dataset.run = ""; p.textContent = "Priced from photos"; $("[data-pnote]").textContent = "You get the full price before you book."; }
    $("[data-ext]").hidden = s !== "full";
    showNumber();
    $$("[data-for]", form).forEach(d => { d.hidden = d.dataset.for !== val("reply"); });
    store.set({ car: $("#car").value, zip: $("#zip").value, day: day.value, time: $("#time").value, name: $("#name").value, notes: $("#notes").value, vehicle: val("vehicle"), service: s, city: val("city"), reply: val("reply"), country: land.value, phone: tel.value, email: $("#email").value, condition: new FormData(form).getAll("condition") });
  };
  const fail = (id, msg) => { const e = $("#" + id + "-err"), f = $("#" + id); e.textContent = msg; e.hidden = !msg; if (id !== "city") f.setAttribute("aria-invalid", !!msg); return msg ? id : ""; };
  const rules = [
    () => fail("car", $("#car").value.trim() ? "" : "Enter your car's year, make and model."),
    () => "",
    () => fail("city", val("city") ? "" : "Pick a city.") || fail("zip", /^\d{5}(-\d{4})?$/.test($("#zip").value.trim()) ? "" : "Enter a 5-digit ZIP code."),
    () => fail("name", $("#name").value.trim() ? "" : "Enter your name.") || (val("reply") === "email"
      ? fail("email", /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($("#email").value.trim()) ? "" : "Enter an email address like name@example.com.")
      : fail("phone", (detect(), phoneError())))
  ];
  const show = (i, focus = true) => {
    const dir = i >= at ? 1 : -1; at = i; reach = Math.max(reach, i);
    panes.forEach((p, k) => { p.hidden = k !== i; p.style.setProperty("--dir", dir); });
    prog.forEach((b, k) => { b.disabled = k > reach; b.classList.toggle("ok", k < reach && k !== i); if (k === i) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current"); });
    back.hidden = i === 0; next.textContent = i === 3 ? "Send my request" : "Next"; refresh();
    if (focus) { $("h2", panes[i]).focus({ preventScroll: true }); if (form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: "start" }); }
  };
  back.addEventListener("click", () => show(at - 1));
  prog.forEach((b, k) => b.addEventListener("click", () => { if (k > at) { const bad = rules[at](); if (bad) return aim(bad); } show(k); }));
  form.addEventListener("input", refresh);
  /* a ZIP code far from the chosen city gets a friendly note, but never blocks the request */
  const AREAS = { Houston: /^77[0-57]/, Chicago: /^60[0-8]/, "San Antonio": /^78[0-2]/, Austin: /^78[679]/, Tampa: /^(33[5-7]|346)/ };
  const zipNote = document.createElement("p"); zipNote.className = "zip-note"; zipNote.setAttribute("role", "status"); $("#zip").after(zipNote);
  const nearby = () => {
    const z = $("#zip").value.trim(), c = val("city");
    zipNote.textContent = /^\d{5}/.test(z) && AREAS[c] && !AREAS[c].test(z) ? "This ZIP code does not look close to " + c + ". Please check it. You can still continue if it is right." : "";
  };
  form.addEventListener("input", nearby); nearby();
  const checkNumber = () => { detect(); refresh(); if (tel.value.trim()) fail("phone", phoneError()); };
  tel.addEventListener("change", checkNumber);
  tel.addEventListener("paste", () => setTimeout(checkNumber));
  land.addEventListener("change", checkNumber);
  ["car", "zip", "name", "phone", "email"].forEach((id, k) => $("#" + id).addEventListener("input", () => { if ($("#" + id).getAttribute("aria-invalid") !== "true") return;
    if (id === "phone") fail(id, phoneError()); else rules[[0, 2, 3, 3, 3][k]](); }));
  $$("[name=city]", form).forEach(c => c.addEventListener("change", () => { fail("city", ""); city(c.value); links(); }));
  form.addEventListener("input", () => track("quote_form_start"), { once: true });
  const aim = id => id === "city" ? $("[name=city]", form).focus() : $("#" + id).focus();
  form.addEventListener("submit", e => {
    e.preventDefault();
    const bad = rules[at](); if (bad) return aim(bad);
    if (at < 3) return show(at + 1);
    const miss = rules.findIndex(r => r()); if (miss > -1) { show(miss); return; }
    if (busy) return;
    send();
  });
  let busy = false, sent = "";
  const save = async () => {
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      const f = new FormData(form), email = val("reply") === "email";
      const res = await fetch(SETTINGS.leads, { method: "POST", signal: stop.signal, body: JSON.stringify({
        key: sent = sent || Date.now().toString(36) + Math.random().toString(36).slice(2, 10), website: val("website"), name: val("name"), phone: email ? "" : intl(val("phone")), email: email ? val("email") : "",
        city: val("city"), zip: val("zip"), vehicle: L[val("vehicle")], car: val("car"), service: L[val("service")], condition: f.getAll("condition").join(", "), day: val("day"), time: val("time"), notes: val("notes"), from: source() }) });
      const out = await res.json(); return out.ok ? out.id : "";
    } catch (err) { return ""; } finally { clearTimeout(timer); }
  };
  const send = async () => {
    const email = val("reply") === "email", oops = $("#send-err"); let id = ""; oops.hidden = true;
    if (SETTINGS.leads) { busy = true; next.disabled = true; next.textContent = "Sending"; id = await save(); busy = false; next.disabled = false; next.textContent = "Send my request"; }
    if (!id && email) { oops.textContent = "We could not send your request. Check your connection and try again. Your answers are still here."; oops.hidden = false; return; }
    const text = message().concat(id ? "Request: " + id : [], "I'll send my car photos here.").join("\n"), box = $("h2", done);
    $("#summary").textContent = text; $("#send-wa").href = "https://wa.me/" + SETTINGS.whatsapp + "?text=" + encodeURIComponent(text);
    box.textContent = id ? "We have your request" : "Now press send in WhatsApp";
    $("#done-text").innerHTML = !id ? "Your message is ready. After you send it, attach four photos in the same chat. <strong>We don't have your request until you send it.</strong>"
      : email ? "We will email you to ask for photos and send your price. Check your spam folder if you don't see it."
      : "Send your photos on WhatsApp now for the quickest price. If you can't, we will message you there and ask for them.";
    $("#done-ref").hidden = !id; $("#done-ref strong").textContent = id;
    $("#send-wa span").textContent = id ? "Send photos on WhatsApp" : "Open WhatsApp";
    $("#send-wa").hidden = $("#copy").hidden = $("#summary").hidden = email; $("#edit").hidden = !!id;
    if (id) track("quote_sent", { city: val("city"), service: val("service") });
    if (id) { try { sessionStorage.removeItem(KEY); } catch (e) { /* private mode */ } }
    form.hidden = aside.hidden = true; done.hidden = false; box.focus({ preventScroll: true }); done.scrollIntoView({ block: "start" });
  };
  $("#copy").addEventListener("click", async e => {
    try { await navigator.clipboard.writeText($("#summary").textContent); e.target.textContent = "Copied"; } catch (err) { e.target.textContent = "Select the text to copy it"; }
  });
  $("#edit").addEventListener("click", () => { done.hidden = true; form.hidden = aside.hidden = false; show(0); });
  show(0, false);
}
