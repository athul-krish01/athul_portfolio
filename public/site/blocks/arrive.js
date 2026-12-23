// The arrival reveal (styles in blocks/arrive.css), after julius.fm.
// A scene is a part of the page that plays once: the hero on arrival, the
// rest as each part scrolls into view. Inside a scene, groups play in order;
// a group is split into words, into lines (the words of one line move
// together), or moves whole, and each piece starts a little after the last.
(function () {
  const root = document.documentElement;
  if (!root.classList.contains("k-arrive")) return;
  root.classList.add("rv-live");

  const START = 0.15; // seconds before the first piece
  const STEP = 0.06; // between lines and whole pieces
  const WORD = 0.04; // between the words of the hello

  // Split an element's text into word spans, keeping links and buttons whole
  function words(el) {
    const out = [];
    const walk = (node) => {
      for (const n of [...node.childNodes]) {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          for (const part of n.textContent.split(/(\s+)/)) {
            if (!part) continue;
            if (/^\s+$/.test(part)) {
              frag.append(part);
            } else {
              const w = document.createElement("span");
              w.className = "k-w";
              w.textContent = part;
              frag.append(w);
              out.push(w);
            }
          }
          n.replaceWith(frag);
        } else if (n.nodeType === 1) {
          if (n.matches("a, button")) out.push(n);
          else walk(n);
        }
      }
    };
    walk(el);
    return out;
  }

  // Words on the same line, as one piece per line
  function lines(units) {
    const rows = [];
    let top = null;
    for (const u of units) {
      if (top === null || u.offsetTop - top > 9) {
        rows.push([]);
        top = u.offsetTop;
      }
      rows[rows.length - 1].push(u);
    }
    return rows;
  }

  // Each group: what to find, how to split it, how far apart its pieces start
  const SCENES = [
    {
      el: ".k-hero",
      arrival: true,
      groups: [
        { sel: ".k-hero__me", scale: 0.8 },
        { sel: ".k-hero__hello", split: "words", gap: WORD },
        { sel: ".k-hero__sub:not(.k-hero__sub--more)", split: "lines" },
        { sel: ".k-hero__sub--more", split: "lines" },
        { sel: ".k-hero__actions", each: ".k-hero__btn", scale: 0.82 },
      ],
    },
    { el: ".k-work__head", groups: [{ sel: ".k-work__title", split: "words", show: ".k-work__head" }] },
    ...[...document.querySelectorAll(".k-work__list > li")].map((li) => ({ el: li, groups: [{ node: li, dist: 32 }] })),
    {
      el: ".k-about__inner",
      groups: [
        { sel: ".k-ab-desk", scale: 0.94, dist: 32 },
        { sel: ".k-about__label" },
        { sel: ".k-about__lead", split: "words", gap: WORD },
        { sel: ".k-about__para", split: "lines" },
        { sel: ".k-about__text > :not(.k-about__label, .k-about__lead, .k-about__para)", all: true },
      ],
    },
  ];

  // Prepare a scene: split its groups and work out when each piece starts
  function prepare(scene) {
    const box = typeof scene.el === "string" ? document.querySelector(scene.el) : scene.el;
    if (!box) return null;
    const plan = [];
    let t = 0;
    for (const g of scene.groups) {
      const found = g.node ? [g.node] : g.all ? [...box.querySelectorAll(g.sel)] : [box.querySelector(g.sel) || (box.matches(g.sel) ? box : null)];
      for (const el of found.filter(Boolean)) {
        const shown = g.show ? box.closest(g.show) || box.querySelector(g.show) || box : el;
        let pieces;
        if (g.split) {
          const units = words(el);
          pieces = g.split === "lines" ? lines(units) : units.map((u) => [u]);
        } else if (g.each) {
          pieces = [...el.querySelectorAll(g.each)].map((u) => [u]);
        } else {
          pieces = [[el]];
        }
        for (const p of pieces) {
          plan.push({ units: p, t, g });
          t += g.gap || STEP;
        }
        plan.push({ show: shown });
      }
    }
    return { box, plan, length: t };
  }

  function play(scene, offset) {
    for (const step of scene.plan) {
      if (step.show) {
        step.show.classList.add("rv-on");
        continue;
      }
      for (const u of step.units) {
        u.style.setProperty("--rv-d", (offset + step.t).toFixed(2) + "s");
        if (step.g.dist) u.style.setProperty("--rv-dist", step.g.dist + "px");
        if (step.g.scale) {
          u.style.setProperty("--rv-scale", String(step.g.scale));
          u.classList.add("k-rv--scale");
        }
        u.classList.add("k-rv");
        // Once in place, let go, so nothing holds a transform afterwards
        u.addEventListener(
          "animationend",
          () => {
            u.classList.remove("k-rv", "k-rv--scale");
            u.style.removeProperty("--rv-d");
          },
          { once: true }
        );
      }
    }
  }

  function showNow(scene) {
    scene.plan.forEach((s) => s.show && s.show.classList.add("rv-on"));
  }

  const scenes = SCENES.map((s) => ({ spec: s, ...prepare(s) })).filter((s) => s.box);
  const t0 = performance.now();
  const hero = scenes.find((s) => s.spec.arrival);
  // Scenes in view at arrival wait their turn after the hero
  let heroEnds = hero ? START + hero.length : 0;

  // Arriving part-way down the page: what is already on screen just shows
  const late = window.scrollY >= 4 || !!location.hash;
  if (late) {
    scenes.forEach((s) => {
      if (s.box.getBoundingClientRect().top < window.innerHeight) {
        showNow(s);
        s.done = true;
      }
    });
    heroEnds = 0;
  } else if (hero) {
    play(hero, START);
    hero.done = true;
    // Whatever else is on the first screen (the Selected work title on a
    // laptop) follows straight after, so the page never looks like it ends
    scenes.forEach((s) => {
      if (!s.done && s.box.getBoundingClientRect().top < window.innerHeight) {
        play(s, heroEnds);
        s.done = true;
      }
    });
  }

  const rest = scenes.filter((s) => !s.done);
  if (!("IntersectionObserver" in window)) {
    rest.forEach(showNow);
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const s = rest.find((x) => x.box === e.target);
        io.unobserve(e.target);
        const waited = (performance.now() - t0) / 1000;
        play(s, Math.max(0, heroEnds - waited));
      }
    },
    { rootMargin: "0px 0px -12% 0px" }
  );
  rest.forEach((s) => io.observe(s.box));
})();
