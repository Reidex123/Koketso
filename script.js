(() => {
  "use strict";

  const EMAIL = "koketsogaowelwe2@gmail.com";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Boot screen ---------- */
  function runBoot() {
    const boot = $("#boot");
    if (!boot) return Promise.resolve();

    let seen = false;
    try { seen = sessionStorage.getItem("boot-seen") === "1"; } catch (_) { /* storage unavailable */ }
    const skipParam = new URLSearchParams(location.search).has("nobootscreen");
    if (seen || reduced || skipParam) {
      boot.remove();
      return Promise.resolve();
    }

    return new Promise((resolve) => {
      const lines = $$(".boot__line", boot);
      const bar = $(".boot__bar span", boot);
      let finished = false;
      const timers = [];

      const finish = () => {
        if (finished) return;
        finished = true;
        timers.forEach(clearTimeout);
        try { sessionStorage.setItem("boot-seen", "1"); } catch (_) { /* ignore */ }
        boot.classList.add("is-done");
        setTimeout(() => boot.remove(), 500);
        window.removeEventListener("keydown", finish);
        boot.removeEventListener("pointerdown", finish);
        resolve();
      };

      lines.forEach((line, i) => timers.push(setTimeout(() => line.classList.add("is-on"), 140 + i * 190)));
      bar.animate([{ transform: "scaleX(0)" }, { transform: "scaleX(1)" }], { duration: 1250, delay: 150, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" });
      timers.push(setTimeout(finish, 1700));
      window.addEventListener("keydown", finish);
      boot.addEventListener("pointerdown", finish);
    });
  }

  /* ---------- Clock (Cape Town) ---------- */
  function startClock() {
    const el = $("#clock");
    if (!el) return;
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Johannesburg", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
    const tick = () => { el.textContent = fmt.format(new Date()); };
    tick();
    setInterval(tick, 1000);
  }

  /* ---------- Mobile menu ---------- */
  function setupMenu() {
    const btn = $("#menuBtn");
    const nav = $("#nav");
    if (!btn || !nav) return;
    const set = (open) => {
      btn.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    };
    btn.addEventListener("click", () => set(btn.getAttribute("aria-expanded") !== "true"));
    nav.addEventListener("click", (e) => { if (e.target.closest("a")) set(false); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") set(false); });
  }

  /* ---------- Active section in nav ---------- */
  function setupScrollSpy() {
    const links = new Map($$("#nav a").map((a) => [a.getAttribute("href").slice(1), a]));
    const sections = $$("main > section[id]");
    const setCurrent = (id) => links.forEach((a, key) => {
      if (key === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) setCurrent(en.target.id); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach((s) => io.observe(s));
    setCurrent("profile");
  }

  /* ---------- Reveal on scroll ---------- */
  function setupReveal() {
    const targets = $$(".reveal, .skill, .card");
    if (reduced || !("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    targets.forEach((t) => io.observe(t));
  }

  /* ---------- Count-up metrics ---------- */
  function setupCounters() {
    const els = $$(".count");
    const render = (el, value) => {
      const dec = Number(el.dataset.dec || 0);
      const group = el.dataset.group !== "false";
      el.textContent = value.toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: group });
    };
    if (reduced || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const el = en.target;
        const to = Number(el.dataset.to);
        const from = to > 1000 ? to - 24 : 0;
        const dur = 1100;
        const t0 = performance.now();
        const step = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          render(el, from + (to - from) * eased);
          if (p < 1) requestAnimationFrame(step); else render(el, to);
        };
        render(el, from);
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  }

  /* ---------- Accordion ---------- */
  function setupAccordion() {
    $$(".acc__btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = btn.closest(".acc__item");
        const open = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", String(open));
        item.classList.toggle("is-open", open);
      });
    });
  }

  /* ---------- Code editor typing ---------- */
  const CODE = [
    'public class Koketso {',
    '    public static void main(String[] args) {',
    '        var stack = List.of("Java", "Spring Boot", "C++");',
    '        var school = "University of Cape Town";',
    '',
    '        System.out.println("Hello, I\'m Koketso");',
    '        System.out.println(stack + " @ " + school);',
    '    }',
    '}',
  ];

  function highlight(line) {
    const parts = [];
    const re = /("(?:[^"\\]|\\.)*")|\b(public|class|static|void|var|new|return)\b|\b(String|List|System|Koketso)\b|\b(main|of|println)\b(?=\()|([{}()\[\];.+=,])/g;
    let last = 0, m;
    while ((m = re.exec(line))) {
      if (m.index > last) parts.push(["", line.slice(last, m.index)]);
      const cls = m[1] ? "tk-s" : m[2] ? "tk-k" : m[3] ? "tk-t" : m[4] ? "tk-f" : "tk-p";
      parts.push([cls, m[0]]);
      last = m.index + m[0].length;
    }
    if (last < line.length) parts.push(["", line.slice(last)]);
    return parts;
  }

  function setupEditor() {
    const out = $("#code-out");
    if (!out) return;

    const nodes = [];
    CODE.forEach((line) => {
      const row = document.createElement("span");
      row.className = "ln";
      highlight(line).forEach(([cls, text]) => {
        const span = document.createElement("span");
        if (cls) span.className = cls;
        span.dataset.full = text;
        span.textContent = reduced ? text : "";
        row.appendChild(span);
        nodes.push(span);
      });
      out.appendChild(row);
    });
    if (reduced || !("IntersectionObserver" in window)) return;

    const caret = document.createElement("span");
    caret.className = "caret";
    out.firstChild.appendChild(caret);

    const total = nodes.reduce((n, s) => n + s.dataset.full.length, 0);
    let typed = 0;
    const draw = () => {
      let left = typed;
      let lastWithText = null;
      nodes.forEach((s) => {
        const full = s.dataset.full;
        const take = Math.max(0, Math.min(full.length, left));
        s.textContent = full.slice(0, take);
        if (take > 0) lastWithText = s;
        left -= full.length;
      });
      const host = lastWithText ? lastWithText.parentNode : out.firstChild;
      host.appendChild(caret);
    };

    const start = () => {
      let last = performance.now();
      const tick = (now) => {
        const budget = Math.floor((now - last) / 22);
        if (budget > 0) { typed = Math.min(total, typed + budget); last = now; draw(); }
        if (typed < total) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); start(); }
    }, { threshold: 0.35 });
    io.observe(out);
  }

  /* ---------- Contact: copy + form ---------- */
  function setupContact() {
    const copy = $("#copyBtn");
    if (copy) {
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(EMAIL);
          copy.textContent = "Copied";
        } catch (_) {
          copy.textContent = "Press Ctrl+C";
          const range = document.createRange();
          range.selectNodeContents(copy.previousElementSibling);
          const sel = getSelection();
          sel.removeAllRanges();
          sel.addRange(range);
        }
        setTimeout(() => { copy.textContent = "Copy"; }, 1800);
      });
    }

    const form = $("#form");
    const note = $("#formNote");
    if (!form) return;

    const rules = {
      name: (v) => (v.trim() ? "" : "Please enter your name."),
      email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? "" : "Please enter a valid email address."),
      message: (v) => (v.trim().length >= 5 ? "" : "Please write a short message."),
    };

    const setError = (input, msg) => {
      const field = input.closest(".field");
      let err = $(".err", field);
      if (msg) {
        if (!err) { err = document.createElement("span"); err.className = "err"; err.id = input.name + "-err"; field.appendChild(err); }
        err.textContent = msg;
        input.setAttribute("aria-describedby", err.id);
        input.setAttribute("aria-invalid", "true");
      } else {
        input.removeAttribute("aria-invalid");
        input.removeAttribute("aria-describedby");
      }
      field.classList.toggle("is-invalid", Boolean(msg));
    };

    Object.keys(rules).forEach((name) => {
      const input = form.elements[name];
      input.addEventListener("blur", () => setError(input, rules[name](input.value)));
      input.addEventListener("input", () => { if (input.getAttribute("aria-invalid")) setError(input, rules[name](input.value)); });
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let firstBad = null;
      Object.keys(rules).forEach((name) => {
        const input = form.elements[name];
        const msg = rules[name](input.value);
        setError(input, msg);
        if (msg && !firstBad) firstBad = input;
      });
      if (firstBad) {
        firstBad.focus();
        note.classList.remove("is-ok");
        note.textContent = "Please fix the highlighted fields.";
        return;
      }
      const data = new FormData(form);
      const company = String(data.get("company") || "").trim();
      const subject = `Message from ${String(data.get("name")).trim()}${company ? " (" + company + ")" : ""}`;
      const body = `${String(data.get("message")).trim()}\n\n--\n${String(data.get("name")).trim()}\n${String(data.get("email")).trim()}`;
      const href = `mailto:${EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      note.classList.add("is-ok");
      note.innerHTML = "";
      note.append("Opening your email app. If nothing opens, write to ");
      const a = document.createElement("a");
      a.href = `mailto:${EMAIL}`;
      a.textContent = EMAIL;
      note.append(a, ".");
      window.location.href = href;
    });
  }

  /* ---------- Globe (wireframe, Cape Town marker) ---------- */
  function setupGlobe() {
    const canvas = $("#globe");
    if (!canvas || !canvas.getContext) return;
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 320;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.scale(dpr, dpr);

    const R = 140, cx = size / 2, cy = size / 2;
    const tilt = -0.32;
    const accent = "82,179,131";
    const rad = (d) => (d * Math.PI) / 180;
    const CT = { lat: -33.92, lon: 18.42 };

    const project = (lat, lon, rot) => {
      const phi = rad(lat), lam = rad(lon) + rot;
      let x = Math.cos(phi) * Math.sin(lam);
      let y = Math.sin(phi);
      let z = Math.cos(phi) * Math.cos(lam);
      const y2 = y * Math.cos(tilt) - z * Math.sin(tilt);
      const z2 = y * Math.sin(tilt) + z * Math.cos(tilt);
      return { x: cx + x * R, y: cy - y2 * R, z: z2 };
    };

    const dots = [];
    for (let lat = -80; lat <= 80; lat += 10) {
      const step = 10 / Math.max(0.25, Math.cos(rad(lat)));
      for (let lon = -180; lon < 180; lon += step) dots.push([lat, lon]);
    }

    let rot = -rad(CT.lon) + 0.2;
    let last = performance.now();
    let visible = true;

    const frame = (now) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (!reduced) rot += dt * 0.00032;
      ctx.clearRect(0, 0, size, size);

      ctx.strokeStyle = `rgba(${accent},0.28)`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.stroke();

      for (const [lat, lon] of dots) {
        const p = project(lat, lon, rot);
        if (p.z <= 0) continue;
        ctx.fillStyle = `rgba(${accent},${0.18 + p.z * 0.6})`;
        ctx.fillRect(p.x - 0.9, p.y - 0.9, 1.8, 1.8);
      }

      const m = project(CT.lat, CT.lon, rot);
      if (m.z > 0) {
        const pulse = reduced ? 0 : (Math.sin(now / 420) + 1) / 2;
        ctx.strokeStyle = `rgba(111,208,160,${0.8 - pulse * 0.5})`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(m.x, m.y, 6 + pulse * 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#6fd0a0";
        ctx.beginPath();
        ctx.arc(m.x, m.y, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      if (visible && !reduced) requestAnimationFrame(frame);
    };

    if (reduced) { frame(performance.now()); return; }
    const io = new IntersectionObserver((entries) => {
      const now = entries[0].isIntersecting;
      if (now && !visible) { visible = true; last = performance.now(); requestAnimationFrame(frame); }
      visible = now;
    });
    io.observe(canvas);
    requestAnimationFrame(frame);
  }

  /* ---------- Init ---------- */
  setupMenu();
  startClock();
  setupAccordion();
  setupContact();
  setupGlobe();
  setupEditor();
  runBoot().then(() => {
    setupReveal();
    setupCounters();
    setupScrollSpy();
  });
})();
