const STAGE_MODES = ["build", "design", "renovate", "power"];

startHeroWords();
slideServicePanels();
stageTabs();

// Website animations. Skipped for visitors who turned off motion on their device.
if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) {
  openCardDeck();
  revealOnScroll();
  startSolarFlow();
  fillProjectStages();
  growStage();
  colourStatement();
  countFacts();
  swayHooks();
  driftOrb();
}

// Service cards: one stacked deck -> opens like a hand of cards -> aligns into the grid
function openCardDeck() {
  const grid = document.querySelector("#service-cards");
  if (!grid) return;
  const cards = [...grid.querySelectorAll(".card")];
  const middle = (cards.length - 1) / 2;

  // How far each card is from the point where the deck sits
  const measure = () => {
    const oneColumn = cards[1].offsetLeft === cards[0].offsetLeft;
    const first = cards[0];
    const deckX = oneColumn ? first.offsetLeft + first.offsetWidth / 2 : grid.offsetLeft + grid.offsetWidth / 2;
    const deckY = oneColumn ? first.offsetTop + first.offsetHeight / 2 : grid.offsetTop + grid.offsetHeight / 2;
    return cards.map((card) => ({
      x: deckX - (card.offsetLeft + card.offsetWidth / 2),
      y: deckY - (card.offsetTop + card.offsetHeight / 2),
    }));
  };

  const stack = () => {
    measure().forEach(({ x, y }, i) => {
      cards[i].style.setProperty("--dx", `${x}px`);
      cards[i].style.setProperty("--dy", `${y}px`);
      cards[i].style.setProperty("--tilt", `${(i - middle) * 1.5}deg`);
      cards[i].style.zIndex = cards.length - i;
    });
  };

  const open = () => {
    const spread = Math.min(95, innerWidth * 0.05);
    const moves = measure().map(({ x, y }, i) => {
      const side = i - middle;
      const at = (dx, dy, turn) => `translate(${x + dx}px, ${y + dy}px) rotate(${turn}deg)`;
      const fan = at(side * spread, side * side * 7, side * 7);
      return cards[i].animate(
        [
          { transform: at(0, 0, side * 1.5), offset: 0, easing: "cubic-bezier(.3, 0, .2, 1)" },
          { transform: fan, offset: 0.34 },
          { transform: fan, offset: 0.42 + i * 0.04, easing: "cubic-bezier(.3, 0, .1, 1)" },
          { transform: "none", offset: 0.8 + i * 0.04 },
          { transform: "none", offset: 1 },
        ],
        { duration: 2100 }
      ).finished;
    });
    grid.classList.replace("stacked", "opening");
    Promise.allSettled(moves).then(() => {
      grid.classList.remove("opening");
      cards.forEach((card) => (card.style.zIndex = ""));
    });
  };

  // Open once the deck itself is in view (it sits on the first card on phones, mid-grid otherwise)
  const oneColumn = cards[1].offsetLeft === cards[0].offsetLeft;
  if (oneColumn) return; // on phones the cards slide over each other instead (css)
  const threshold = oneColumn ? 0.1 : Math.min(0.55, (innerHeight * 0.7) / grid.offsetHeight);
  stack();
  grid.classList.add("stacked");
  addEventListener("resize", () => grid.classList.contains("stacked") && stack());
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    open();
  }, { threshold }).observe(grid);
}

// Rows, steps and services appear as the visitor scrolls to them
function revealOnScroll() {
  const observer = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting).forEach((entry, i) => {
      entry.target.style.setProperty("--wait", `${i * 0.12}s`);
      entry.target.classList.add("shown");
      observer.unobserve(entry.target);
    });
  }, { rootMargin: "0px 0px -8% 0px" });

  document.querySelectorAll(".rows > div, .steps li, .service").forEach((item) => {
    // Leave anything already on screen alone, so it does not flash
    if (item.getBoundingClientRect().top < innerHeight) return;
    item.querySelectorAll("svg path").forEach((path) => path.setAttribute("pathLength", "1"));
    item.classList.add("reveal");
    observer.observe(item);
  });
}

// "How rooftop solar works": icons pop in and power flows between them
function startSolarFlow() {
  const flow = document.querySelector(".flow");
  if (!flow) return;
  flow.classList.add("waiting");
  new IntersectionObserver((entries, observer) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    observer.disconnect();
    flow.classList.remove("waiting");
    flow.classList.add("shown");
  }, { threshold: 0.25 }).observe(flow);
}

// "From first visit to handover": the line fills as the visitor scrolls
function fillProjectStages() {
  const list = document.querySelector(".journey-steps");
  if (!list) return;
  const stages = [...list.children];
  const update = () => {
    const box = list.getBoundingClientRect();
    const reached = innerHeight * 0.7 - box.top;
    list.style.setProperty("--done", Math.min(1, Math.max(0, (reached - 26) / (box.height - 86))).toFixed(3));
    stages.forEach((stage) => stage.classList.toggle("todo", stage.offsetTop + 28 > reached));
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

// Service panels: the one you point at, or tab to, slides open
function slideServicePanels() {
  const cards = [...document.querySelectorAll("#service-cards .card")];
  cards.forEach((card, i) => {
    card.style.setProperty("--i", i);
    const open = () => cards.forEach((other) => other.classList.toggle("open", other === card));
    card.addEventListener("pointerenter", open);
    card.addEventListener("focusin", open);
  });
}

function setStageMode(stage, mode) {
  if (stage.dataset.mode === mode) return;
  stage.dataset.mode = mode;
  stage.querySelectorAll(".says > div").forEach((say) => say.classList.toggle("on", say.dataset.for === mode));
  stage.querySelectorAll(".modes button").forEach((tab) => tab.setAttribute("aria-pressed", String(tab.dataset.mode === mode)));
}

// Tabs under the building scene
function stageTabs() {
  const stage = document.querySelector(".build-stage");
  if (!stage) return;
  stage.querySelectorAll(".modes button").forEach((tab, i) => tab.addEventListener("click", () => {
    if (!stage.classList.contains("scrolls")) return setStageMode(stage, tab.dataset.mode);
    const room = stage.offsetHeight - stage.querySelector(".stage-pin").offsetHeight;
    const top = stage.getBoundingClientRect().top + scrollY - 77;
    scrollTo({ top: top + room * ((i + 0.6) / STAGE_MODES.length) });
  }));
}

// The scene grows to full screen, then scrolling moves it from Build to Power
function growStage() {
  const stage = document.querySelector(".build-stage");
  if (!stage) return;
  const pin = stage.querySelector(".stage-pin");
  const tabs = [...stage.querySelectorAll(".modes button")];
  stage.classList.add("scrolls");
  const update = () => {
    const top = stage.getBoundingClientRect().top - 77;
    if (top > innerHeight || top < -stage.offsetHeight) return;
    stage.style.setProperty("--grow", Math.min(1, Math.max(0, 1 - top / (innerHeight * 0.75))).toFixed(3));
    if (top < innerHeight * 0.45) stage.classList.add("play");
    const done = Math.min(0.999, Math.max(0, -top / (stage.offsetHeight - pin.offsetHeight))) * tabs.length;
    tabs.forEach((tab, i) => tab.style.setProperty("--part", Math.min(1, Math.max(0, done - i)).toFixed(3)));
    setStageMode(stage, STAGE_MODES[Math.floor(done)]);
  };
  addEventListener("scroll", update, { passive: true });
  addEventListener("resize", update);
  update();
}

// Big statement: words colour in as you scroll, and the photo below moves slightly
function colourStatement() {
  const statement = document.querySelector(".statement");
  if (!statement) return;
  const words = [...statement.children];
  const photo = document.querySelector(".photo-wide");
  const update = () => {
    const box = statement.getBoundingClientRect();
    const read = (innerHeight * 0.88 - box.top) / (box.height + innerHeight * 0.3);
    words.forEach((word, i) => word.classList.toggle("dim", i / words.length > read));
    const view = photo.getBoundingClientRect();
    photo.style.setProperty("--shift", Math.min(1, Math.max(0, (innerHeight - view.top) / (innerHeight + view.height))).toFixed(3));
  };
  addEventListener("scroll", update, { passive: true });
  update();
}

// Facts count up once, when they come into view
function countFacts() {
  const observer = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    observer.unobserve(target);
    const end = Number(target.textContent);
    const start = performance.now();
    const step = (now) => {
      const part = Math.min(1, (now - start) / 900);
      target.textContent = Math.round(end * part);
      if (part < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 1 });
  document.querySelectorAll(".count").forEach((count) => observer.observe(count));
}

// Crane hooks swing when the page is scrolled, then settle
function swayHooks() {
  const hooks = document.querySelectorAll(".hook");
  if (!hooks.length) return;
  let angle = 7;
  let speed = 0;
  let last = scrollY;
  let running = false;
  const step = () => {
    speed = (speed - angle * 0.006) * 0.985;
    angle += speed;
    running = Math.abs(angle) > 0.05 || Math.abs(speed) > 0.01;
    hooks.forEach((hook) => hook.style.setProperty("--sway", `${running ? angle.toFixed(2) : 0}deg`));
    if (running) requestAnimationFrame(step);
  };
  const start = () => { if (!running) { running = true; requestAnimationFrame(step); } };
  addEventListener("scroll", () => {
    speed = Math.max(-0.7, Math.min(0.7, speed + (scrollY - last) * 0.002));
    last = scrollY;
    start();
  }, { passive: true });
  start();
}

// Round button drifts toward the mouse, but stays easy to click
function driftOrb() {
  const area = document.querySelector(".intro");
  const orb = area && area.querySelector(".orb");
  if (!orb || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  let x = 0, y = 0, toX = 0, toY = 0, running = false;
  const step = () => {
    x += (toX - x) * 0.08;
    y += (toY - y) * 0.08;
    orb.style.setProperty("--ox", `${x.toFixed(1)}px`);
    orb.style.setProperty("--oy", `${y.toFixed(1)}px`);
    running = Math.abs(toX - x) + Math.abs(toY - y) > 0.3;
    if (running) requestAnimationFrame(step);
  };
  const go = (nextX, nextY) => { toX = nextX; toY = nextY; if (!running) { running = true; requestAnimationFrame(step); } };
  area.addEventListener("pointermove", (event) => {
    const box = area.getBoundingClientRect();
    go((event.clientX - box.left - orb.offsetLeft - orb.offsetWidth / 2) * 0.32, (event.clientY - box.top - orb.offsetTop - orb.offsetHeight / 2) * 0.32);
  });
  area.addEventListener("pointerleave", () => go(0, 0));
}

// Home headline: types Build, Design, Renovate, Power
function startHeroWords() {
  const hero = document.querySelector(".intro");
  if (!hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const word = document.querySelector("#typed-word");
  const pause = document.querySelector("#hero-pause");
  const leads = [...hero.querySelectorAll(".leads span")];
  const words = ["Build", "Design", "Renovate", "Power"];
  const HOLD = 3200; // how long each word stays, in milliseconds
  let current = 0;
  let playing = true;
  let onScreen = true;
  let run = 0; // goes up when typing restarts, so an older run stops
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));

  async function loop() {
    const mine = ++run;
    const stopped = () => mine !== run;
    while (true) {
      await wait(HOLD);
      if (stopped()) return;
      current = (current + 1) % words.length;
      while (word.textContent) {
        word.textContent = word.textContent.slice(0, -1);
        await wait(45);
      }
      leads.forEach((lead, i) => lead.classList.toggle("on", i === current));
      while (word.textContent !== words[current]) {
        word.textContent = words[current].slice(0, word.textContent.length + 1);
        await wait(95);
      }
      if (stopped()) return;
    }
  }
  const sync = () => (playing && onScreen ? loop() : run++);

  pause.hidden = false;
  pause.addEventListener("click", () => {
    playing = !playing;
    pause.textContent = playing ? "Pause motion" : "Play motion";
    hero.classList.toggle("paused", !playing);
    sync();
  });
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting === onScreen) return;
    onScreen = entry.isIntersecting;
    sync();
  }).observe(hero);
  sync();
}
