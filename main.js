/* SETTINGS: change these when you get a new number or a Formspree form. */
const SETTINGS = {
  whatsapp: "15878389102",      // digits only, with country code
  formspreeId: "",              // example: "abcdwxyz". Leave empty to use WhatsApp only.
  prices: {                     // starting prices for a sedan or coupe
    interior: 150,
    full: 200
  }
};

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* menu */
const burger = $(".burger"), nav = $(".nav");
if (burger) {
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    burger.setAttribute("aria-expanded", open);
    burger.textContent = open ? "Close" : "Menu";
  });
}
const menus = $$(".nav details");
menus.forEach(d => d.addEventListener("toggle", () => {
  if (d.open) menus.forEach(o => { if (o !== d) o.open = false; });
}));
document.addEventListener("click", e => {
  if (!e.target.closest(".nav details")) menus.forEach(d => { d.open = false; });
});
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  menus.forEach(d => { if (d.open) { d.open = false; $("summary", d).focus(); } });
});

/* hero: wipe the car clean */
const stage = $(".stage");
if (stage) {
  const range = $("input", stage);
  let touched = false;
  const set = v => { stage.style.setProperty("--p", v + "%"); };
  range.addEventListener("input", () => { touched = true; set(range.value); });
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm) set(range.value);
  else {
    const from = 12, to = +range.value, t0 = performance.now(), ms = 1500;
    const step = t => {
      if (touched) return;
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - Math.pow(1 - k, 3);
      set(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(step);
    };
    set(from);
    requestAnimationFrame(step);
  }
}
const paints = {
  red:   ["#ff5a4d", "#c4121f", "#3d0208"],
  blue:  ["#5aa2ff", "#1450c8", "#031340"],
  green: ["#3fd69a", "#067a50", "#012618"],
  silver:["#ffffff", "#9aa3b0", "#2b3038"]
};
$$(".paints input").forEach(i => i.addEventListener("change", () => {
  const [a, b, c] = paints[i.value], s = document.documentElement.style;
  s.setProperty("--paint-hi", a); s.setProperty("--paint", b); s.setProperty("--paint-lo", c);
}));

/* price picker */
const picker = $(".picker");
if (picker) {
  const fig = $(".figure", picker), note = $(".note", picker), cta = $(".picker-out .btn", picker);
  const names = { interior: "interior detail", full: "interior and exterior detail" };
  const update = () => {
    const v = $("[name=pv]:checked", picker).value, s = $("[name=ps]:checked", picker).value;
    if (v === "sedan") {
      fig.textContent = "From $" + SETTINGS.prices[s];
      fig.classList.remove("words");
      note.textContent = "Starting price for a sedan or coupe " + names[s] + ". Your final price is confirmed from photos before you book.";
    } else {
      fig.textContent = "Priced from your photos";
      fig.classList.add("words");
      note.textContent = (v === "suv" ? "SUVs" : "Trucks and vans") + " vary a lot in size, so we quote each one. You get the full price before you book.";
    }
    cta.href = "get-a-quote.html?vehicle=" + v + "&service=" + s;
  };
  picker.addEventListener("change", update);
  update();
}

/* quote form */
const form = $("#quote");
if (form) {
  const q = new URLSearchParams(location.search);
  [["vehicle", "vehicle"], ["service", "service"]].forEach(([p, n]) => {
    const el = $$(`[name=${n}]`, form).find(i => i.value === q.get(p));
    if (el) el.checked = true;
  });
  const city = $("#city");
  if ([...city.options].some(o => o.value === q.get("city"))) city.value = q.get("city");
  const day = $("#day"), d = new Date();
  day.min = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");

  const labels = {
    sedan: "Sedan or coupe", suv: "SUV", truck: "Truck or van",
    interior: "Interior only", full: "Interior and exterior"
  };
  const fail = (id, msg) => {
    const el = $("#" + id), box = $("#" + id + "-err");
    box.textContent = msg; box.hidden = !msg;
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    return !msg;
  };
  const check = {
    car: () => fail("car", $("#car").value.trim() ? "" : "Enter your car's year, make and model."),
    city: () => fail("city", city.value ? "" : "Choose your city."),
    name: () => fail("name", $("#name").value.trim() ? "" : "Enter your name."),
    phone: () => fail("phone", $("#phone").value.replace(/\D/g, "").length >= 10 ? "" : "Enter a phone number with at least 10 digits.")
  };
  Object.keys(check).forEach(k => $("#" + k).addEventListener("change", check[k]));

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const bad = Object.keys(check).filter(k => !check[k]());
    if (bad.length) { $("#" + bad[0]).focus(); return; }
    if ($("#website").value) return;
    const f = new FormData(form), ref = "CG-" + Math.floor(1000 + Math.random() * 9000);
    const lines = [
      "Hi, I'd like a quote for mobile detailing.",
      "Request: " + ref,
      "Name: " + f.get("name").trim(),
      "Phone: " + f.get("phone").trim(),
      "City: " + f.get("city") + (f.get("zip").trim() ? " " + f.get("zip").trim() : ""),
      "Vehicle: " + f.get("car").trim() + " (" + labels[f.get("vehicle")] + ")",
      "Service: " + labels[f.get("service")]
    ];
    const cond = f.getAll("condition");
    if (cond.length) lines.push("Condition: " + cond.join(", "));
    if (f.get("day")) lines.push("Preferred day: " + f.get("day") + (f.get("time") ? ", " + f.get("time") : ""));
    if (f.get("notes").trim()) lines.push("Notes: " + f.get("notes").trim());
    lines.push("I'll attach my car photos here.");
    const text = lines.join("\n"), url = "https://wa.me/" + SETTINGS.whatsapp + "?text=" + encodeURIComponent(text);

    $("#summary").textContent = text;
    $("#send-wa").href = url;
    $("#ref").textContent = ref;
    form.hidden = true;
    const done = $("#done");
    done.hidden = false;
    $("h2", done).focus({ preventScroll: true });
    done.scrollIntoView({ behavior: "instant", block: "start" });

    if (SETTINGS.formspreeId) {
      const body = new FormData();
      body.append("message", text); body.append("_subject", "New detailing request " + ref);
      try {
        await fetch("https://formspree.io/f/" + SETTINGS.formspreeId, { method: "POST", body, headers: { Accept: "application/json" } });
      } catch (err) { /* WhatsApp is still available on screen */ }
    }
  });
  $("#copy").addEventListener("click", async e => {
    try { await navigator.clipboard.writeText($("#summary").textContent); e.target.textContent = "Details copied"; }
    catch (err) { e.target.textContent = "Select the text above to copy it"; }
  });
  $("#edit").addEventListener("click", () => { $("#done").hidden = true; form.hidden = false; $("#name").focus(); });
}
