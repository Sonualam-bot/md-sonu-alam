// Portfolio behaviour. Plain JS, no dependencies.
// Each feature lives in its own small function so they stay independent.

const CONTACT_EMAIL = "sonualam1599@gmail.com";
const GITHUB_USER = "Sonualam-bot";
const prefersReducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- Theme ---------- */
function setupThemeToggle() {
  const button = document.getElementById("themeToggle");
  button.addEventListener("click", () => {
    const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    document.documentElement.dataset.theme = nextTheme;
    localStorage.setItem("theme", nextTheme);
    document.querySelector('meta[name="theme-color"]').content = nextTheme === "dark" ? "#0f0f0e" : "#f4f2ec";
  });
}

/* ---------- Bengaluru clock ---------- */
function setupClock() {
  const clock = document.getElementById("clock");
  const formatter = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
  const tick = () => { clock.textContent = `BLR ${formatter.format(new Date())}`; };
  tick();
  setInterval(tick, 15000);
}

/* ---------- Top bar border + active section link ---------- */
function setupNavigationState() {
  const topbar = document.querySelector(".topbar");
  const onScroll = () => topbar.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const linksById = new Map([...document.querySelectorAll(".nav a")].map((link) => [link.hash.slice(1), link]));
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      linksById.forEach((link) => link.classList.remove("active"));
      linksById.get(entry.target.id)?.classList.add("active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  linksById.forEach((_, id) => { const section = document.getElementById(id); if (section) observer.observe(section); });
}

/* ---------- Reveal on scroll ---------- */
function setupReveal() {
  const items = document.querySelectorAll(".reveal");
  if (prefersReducedMotion || !("IntersectionObserver" in window)) {
    items.forEach((item) => item.classList.add("in"));
    return;
  }
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("in");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((item, index) => {
    item.style.transitionDelay = `${Math.min(index % 6, 5) * 50}ms`;
    observer.observe(item);
  });
}

/* ---------- Live FPS meter (the page measuring itself) ---------- */
function setupFpsMeter() {
  const canvas = document.getElementById("fpsCanvas");
  const valueLabel = document.getElementById("fpsValue");
  const frameLabel = document.getElementById("fpsFrame");
  const context = canvas.getContext("2d");
  const ratio = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * ratio;
  canvas.height = canvas.clientHeight * ratio;
  context.scale(ratio, ratio);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  const frameTimes = [];         // last N frame durations, newest at the end
  const maxSamples = 80;
  let lastTimestamp = performance.now();
  let lastLabelUpdate = 0;
  let running = true;

  // Pause when the meter is off screen, so it costs nothing while you read the rest.
  new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting;
    if (running) { lastTimestamp = performance.now(); requestAnimationFrame(draw); }
  }).observe(canvas);

  function draw(timestamp) {
    if (!running) return;
    const frameDuration = timestamp - lastTimestamp;
    lastTimestamp = timestamp;
    frameTimes.push(Math.min(frameDuration, 50));
    if (frameTimes.length > maxSamples) frameTimes.shift();

    if (timestamp - lastLabelUpdate > 400) {
      const average = frameTimes.reduce((sum, value) => sum + value, 0) / frameTimes.length;
      valueLabel.textContent = `${Math.round(1000 / average)} fps`;
      frameLabel.textContent = `${average.toFixed(1)} ms`;
      lastLabelUpdate = timestamp;
    }

    const styles = getComputedStyle(document.documentElement);
    context.clearRect(0, 0, width, height);
    // 16.7 ms budget line
    const budgetY = height - (16.7 / 50) * height;
    context.strokeStyle = styles.getPropertyValue("--line");
    context.setLineDash([3, 3]);
    context.beginPath(); context.moveTo(0, budgetY); context.lineTo(width, budgetY); context.stroke();
    context.setLineDash([]);
    // bars
    const barWidth = width / maxSamples;
    frameTimes.forEach((value, index) => {
      const barHeight = (value / 50) * height;
      context.fillStyle = value > 20 ? styles.getPropertyValue("--accent") : styles.getPropertyValue("--ink-3");
      context.fillRect(index * barWidth, height - barHeight, Math.max(barWidth - 1, 1), barHeight);
    });
    requestAnimationFrame(draw);
  }
  requestAnimationFrame(draw);
}

/* ---------- Snake preview: a doubly linked list, drawn ---------- */
function setupSnakePreview() {
  const canvas = document.querySelector(".snake-canvas");
  if (!canvas) return;
  const context = canvas.getContext("2d");
  const cell = 10;
  const columns = canvas.width / cell;
  const rows = canvas.height / cell;

  // Each tick: add a new head, remove the tail. Same idea as the real game.
  let body = [{ x: 6, y: 7 }, { x: 5, y: 7 }, { x: 4, y: 7 }, { x: 3, y: 7 }, { x: 2, y: 7 }];
  let direction = { x: 1, y: 0 };
  let food = { x: 18, y: 7 };

  function step() {
    const head = body[0];
    // steer toward the food, one axis at a time, never reversing
    const wantX = Math.sign(food.x - head.x);
    const wantY = Math.sign(food.y - head.y);
    if (wantX !== 0 && wantX !== -direction.x) direction = { x: wantX, y: 0 };
    else if (wantY !== 0 && wantY !== -direction.y) direction = { x: 0, y: wantY };

    const newHead = { x: (head.x + direction.x + columns) % columns, y: (head.y + direction.y + rows) % rows };
    body.unshift(newHead);
    if (newHead.x === food.x && newHead.y === food.y) {
      food = { x: 2 + Math.floor(Math.random() * (columns - 4)), y: 2 + Math.floor(Math.random() * (rows - 4)) };
      if (body.length > 22) body = body.slice(0, 6);
    } else {
      body.pop();
    }
    render();
  }

  function render() {
    context.fillStyle = "#141413";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#ff4f00";
    context.fillRect(food.x * cell + 2, food.y * cell + 2, cell - 4, cell - 4);
    body.forEach((segment, index) => {
      context.fillStyle = index === 0 ? "#f1efe8" : `rgba(241, 239, 232, ${1 - index / (body.length + 4)})`;
      context.fillRect(segment.x * cell + 1, segment.y * cell + 1, cell - 2, cell - 2);
    });
  }

  render();
  if (prefersReducedMotion) return;
  let timer = null;
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && !timer) timer = setInterval(step, 110);
    if (!entry.isIntersecting && timer) { clearInterval(timer); timer = null; }
  }).observe(canvas);
}

/* ---------- In-page browser window ---------- */
function setupBrowserWindow() {
  const dialog = document.getElementById("browser");
  const frame = document.getElementById("browserFrame");
  const urlLabel = document.getElementById("browserUrl");
  const openLink = document.getElementById("bOpen");
  const loading = document.getElementById("bLoading");
  const note = document.getElementById("bNote");
  let slowTimer = null;
  let lastTrigger = null;

  function open(url, title, extraNote) {
    const absoluteUrl = new URL(url, location.href).href;
    urlLabel.textContent = absoluteUrl.replace(/^https?:\/\//, "");
    openLink.href = absoluteUrl;
    dialog.setAttribute("aria-label", `Live preview: ${title}`);
    note.textContent = extraNote ? `Loading ${title}… ${extraNote}` : `Loading ${title}…`;
    loading.classList.remove("hidden");
    frame.src = absoluteUrl;
    dialog.showModal();
    document.body.style.overflow = "hidden";

    clearTimeout(slowTimer);
    slowTimer = setTimeout(() => {
      note.textContent = "Still loading. If this stays blank, the site may block embedding. Use “Open in new tab”.";
    }, 9000);
  }

  function close() {
    dialog.close();
  }

  frame.addEventListener("load", () => {
    if (frame.src === "about:blank" || !frame.src) return;
    clearTimeout(slowTimer);
    loading.classList.add("hidden");
  });

  dialog.addEventListener("close", () => {
    clearTimeout(slowTimer);
    frame.src = "about:blank";   // stop audio, timers and sockets inside the preview
    dialog.classList.remove("max");
    document.body.style.overflow = "";
    lastTrigger?.focus({ preventScroll: true });
  });

  // Click on the dimmed backdrop closes the window.
  dialog.addEventListener("click", (event) => { if (event.target === dialog) close(); });
  dialog.querySelectorAll("[data-close]").forEach((button) => button.addEventListener("click", close));
  document.getElementById("bMax").addEventListener("click", () => dialog.classList.toggle("max"));
  document.getElementById("bReload").addEventListener("click", () => {
    loading.classList.remove("hidden");
    const current = frame.src;
    frame.src = "about:blank";
    requestAnimationFrame(() => { frame.src = current; });
  });

  document.querySelectorAll("[data-preview]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      lastTrigger = trigger;
      // Small screens get a better experience in a real tab.
      if (window.innerWidth < 520) { window.open(trigger.dataset.preview, "_blank", "noopener"); return; }
      open(trigger.dataset.preview, trigger.dataset.title || "project", trigger.dataset.note);
    });
  });
}

/* ---------- X (Twitter) embeds, loaded only when the logbook is near ---------- */
function setupTweets() {
  const strip = document.getElementById("logStrip");
  const theme = () => document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  let loaded = false;

  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || loaded) return;
    loaded = true;
    observer.disconnect();
    strip.querySelectorAll("blockquote.twitter-tweet").forEach((quote) => quote.setAttribute("data-theme", theme()));
    const script = document.createElement("script");
    script.src = "https://platform.twitter.com/widgets.js";
    script.async = true;
    document.body.appendChild(script);
  }, { rootMargin: "600px 0px" });
  observer.observe(strip);

  document.querySelectorAll("[data-strip]").forEach((button) => {
    button.addEventListener("click", () => {
      const step = strip.querySelector(".log")?.getBoundingClientRect().width || 360;
      strip.scrollBy({ left: Number(button.dataset.strip) * (step + 18), behavior: prefersReducedMotion ? "auto" : "smooth" });
    });
  });
}

/* ---------- GitHub: live stats and recent repos ---------- */
async function setupGitHub() {
  const list = document.getElementById("ghRepos");
  try {
    const [user, repos] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USER}`).then((response) => response.ok ? response.json() : Promise.reject(response.status)),
      fetch(`https://api.github.com/users/${GITHUB_USER}/repos?sort=pushed&per_page=12`).then((response) => response.ok ? response.json() : Promise.reject(response.status)),
    ]);
    document.querySelector('[data-gh="public_repos"]').textContent = user.public_repos;
    // Exact calendar date of the last push, in Indian time. Rounded "x days ago"
    // drifted from what GitHub shows, so a real date is clearer.
    const dayKey = (date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(date);
    const ago = (isoDate) => {
      const date = new Date(isoDate);
      const today = new Date();
      const yesterday = new Date(Date.now() - 86400000);
      if (dayKey(date) === dayKey(today)) return "today";
      if (dayKey(date) === dayKey(yesterday)) return "yesterday";
      const sameYear = date.getFullYear() === today.getFullYear();
      return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: sameYear ? undefined : "numeric", timeZone: "Asia/Kolkata" }).format(date);
    };
    const ownRepos = repos.filter((repo) => !repo.fork).slice(0, 5);
    if (ownRepos[0]) document.querySelector('[data-gh="latest"]').textContent = ago(ownRepos[0].pushed_at);
    list.innerHTML = "";
    ownRepos.forEach((repo) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = repo.html_url;
      link.target = "_blank";
      link.rel = "noopener";
      const name = document.createElement("span");
      name.textContent = repo.name;
      const meta = document.createElement("span");
      meta.textContent = `${repo.language || "code"} · ${ago(repo.pushed_at)}`;
      link.append(name, meta);
      item.append(link);
      list.append(item);
    });
  } catch {
    // Rate limited or offline: the static numbers in the HTML stay.
    list.innerHTML = `<li><a href="https://github.com/${GITHUB_USER}?tab=repositories" target="_blank" rel="noopener"><span>Browse all repositories</span><span>↗</span></a></li>`;
  }
}

/* ---------- Contact form: opens a prefilled Gmail draft ---------- */
function setupContactForm() {
  const form = document.getElementById("contactForm");
  const message = document.getElementById("formMsg");
  const mailtoLink = document.getElementById("mailtoLink");

  const readFields = () => {
    const data = new FormData(form);
    const name = data.get("name").trim();
    const subject = data.get("subject").trim();
    const body = data.get("message").trim();
    return { name, subject, body: name ? `${body}\n\n${name}` : body };
  };

  // Keep the fallback mailto link in sync with what was typed.
  form.addEventListener("input", (event) => {
    event.target.removeAttribute("aria-invalid");
    const { subject, body } = readFields();
    mailtoLink.href = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const missing = [...form.querySelectorAll("[required]")].filter((field) => !field.value.trim());
    missing.forEach((field) => field.setAttribute("aria-invalid", "true"));
    if (missing.length) {
      message.textContent = "Please fill in every field.";
      missing[0].focus();
      return;
    }
    const { subject, body } = readFields();
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(CONTACT_EMAIL)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(gmailUrl, "_blank", "noopener");
    message.textContent = "Gmail opened in a new tab. Just press send.";
  });
}

/* ---------- Boot ---------- */
setupThemeToggle();
setupClock();
setupNavigationState();
setupReveal();
setupFpsMeter();
setupSnakePreview();
setupBrowserWindow();
setupTweets();
setupGitHub();
setupContactForm();
