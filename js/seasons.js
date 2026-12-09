(() => {
  "use strict";

  const stylesheetUrl = new URL("../css/christmas.css" + new URL(document.currentScript.src).search, document.currentScript.src).href;
  const root = document.documentElement;
  let stylesheet;
  let lights;
  let snow;
  let midnightTimer;

  function decoration(className) {
    const element = document.createElement("div");
    element.className = className;
    element.setAttribute("aria-hidden", "true");
    return element;
  }

  function enableChristmas() {
    root.dataset.season = "christmas";
    stylesheet = document.createElement("link");
    stylesheet.rel = "stylesheet";
    stylesheet.href = stylesheetUrl;
    document.head.appendChild(stylesheet);

    lights = decoration("season-lights");
    for (let i = 0; i < 40; i++) {
      lights.appendChild(decoration("season-light"));
    }
    document.querySelector("header").appendChild(lights);

    snow = decoration("season-snow");
    for (let i = 0; i < 36; i++) {
      const flake = decoration("season-flake");
      flake.style.setProperty("--x", `${Math.random() * 100}%`);
      flake.style.setProperty("--s", `${2 + Math.random() * 4}px`);
      flake.style.setProperty("--dur", `${22 + Math.random() * 20}s`);
      flake.style.setProperty("--delay", `${-Math.random() * 42}s`);
      flake.style.setProperty("--drift", `${Math.random() * 120 - 60}px`);
      snow.appendChild(flake);
    }
    document.body.appendChild(snow);
  }

  function updateSeason() {
    const now = new Date();
    const year = now.getFullYear();
    // US Thanksgiving is the fourth Thursday in November; start the following day.
    const novemberFirst = new Date(year, 10, 1);
    const start = new Date(year, 10, 23 + (4 - novemberFirst.getDay() + 7) % 7);
    // The end is exclusive: midnight at the beginning of December 26, local time.
    const end = new Date(year, 11, 26);
    const active = now >= start && now < end;

    if (active && !stylesheet) {
      enableChristmas();
    } else if (!active && stylesheet) {
      delete root.dataset.season;
      stylesheet.remove();
      lights.remove();
      snow.remove();
      stylesheet = lights = snow = null;
    }

    if (active) {
      lights.classList.toggle("is-paused", document.hidden);
      snow.classList.toggle("is-paused", document.hidden);
    }

    clearTimeout(midnightTimer);
    midnightTimer = setTimeout(updateSeason, new Date(year, now.getMonth(), now.getDate() + 1) - now);
  }

  document.addEventListener("visibilitychange", updateSeason);
  window.addEventListener("pageshow", updateSeason);
  window.addEventListener("focus", updateSeason);
  updateSeason();
})();
