// BLOCK: stickers · option K
// The clay stickers beside the portrait. hero.css opens them on hover and
// focus; this plays each one's small move as they come out (the ball rolls,
// the coffee sloshes, the MacBook opens, the egg flips) and opens them on a
// tap, where there is no hover. Without it, or with reduced motion, they
// slide out as still pictures.
(function () {
  const me = document.querySelector(".k-hero__me");
  if (!me) return;
  const things = [...me.querySelectorAll(".k-hero__sticker")];
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const FRAMES = 24; // a sheet of 6 by 4, the last one is the rest pose
  const MS = { football: 900, coffee: 1100, laptop: 1050, pan: 950 };
  const keys = Array.from({ length: FRAMES + 1 }, (_, i) => {
    const f = Math.min(i, FRAMES - 1);
    return { backgroundPosition: `${(f % 6) * 20}% ${(Math.floor(f / 6) * 100) / 3}%`, offset: i / FRAMES, easing: "step-end" };
  });

  // The moves load once the page is settled, or as soon as someone reaches for them
  let asked = false;
  function load() {
    if (asked || still.matches || (navigator.connection && navigator.connection.saveData)) return;
    asked = true;
    things.forEach((li) => {
      const src = li.dataset.move;
      const sheet = new Image();
      sheet.src = src;
      sheet.decode().then(() => {
        const art = document.createElement("span");
        art.className = "k-hero__art";
        art.style.backgroundImage = `url("${src}")`;
        li.append(art);
        li.classList.add("has-move");
        li.art = art;
      }, () => {});
    });
  }
  const settle = () => ("requestIdleCallback" in window ? requestIdleCallback(load, { timeout: 3000 }) : setTimeout(load, 1200));
  if (document.readyState === "complete") settle();
  else window.addEventListener("load", settle, { once: true });

  function play(li, delay) {
    if (!li.art || still.matches || (li.run && li.run.playState === "running")) return;
    li.run = li.art.animate(keys, { duration: MS[li.dataset.thing], delay, fill: "backwards" });
  }

  let open = false;
  let over = false; // a mouse is on it; phones can leave :hover behind after a tap
  function sync() {
    const now = over || me.matches(".is-open, :focus-visible");
    if (now && !open) things.forEach((li, k) => play(li, 60 + k * 55));
    if (!now && open) things.forEach((li) => li.run && li.run.cancel());
    open = now;
  }
  let touch = false;
  me.addEventListener("pointerdown", (e) => (touch = e.pointerType !== "mouse"));
  me.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    over = true;
    load();
    sync();
  });
  me.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    over = false;
    sync();
  });
  me.addEventListener("focusin", () => { load(); sync(); });
  me.addEventListener("focusout", () => setTimeout(sync));
  me.addEventListener("click", (e) => {
    const li = e.target.closest(".k-hero__sticker");
    if (li && open) return play(li, 0); // one of them: play it again
    if (!touch) return things.forEach((s, k) => play(s, k * 55));
    load();
    me.classList.toggle("is-open");
    sync();
  });
  // and one at a time when pointed at
  things.forEach((li) => li.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && open && play(li, 0)));
})();
