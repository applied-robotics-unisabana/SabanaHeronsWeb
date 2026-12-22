/* Shared by every page: menu, reading options, languages and the photo viewer. Load it in <head> without defer. */

/* To add a language: create i18n/<code>.json ({"English text": "Translation"}) and list it here. */
const LANGUAGES = {
  en: "English",
  es: "Español",
  "pt-BR": "Português",
  de: "Deutsch",
  "zh-Hans": "中文",
  ja: "日本語",
  ko: "한국어"
};
const TEXT_SIZES = [100, 115, 130, 150];

const root = document.documentElement;
root.classList.add("js");
const stillness = matchMedia("(prefers-reduced-motion: reduce)");
document.addEventListener("touchstart", () => {}, { passive: true }); // iOS shows :active only with a touch listener

const store = (storage) => ({
  get(key) { try { return window[storage].getItem(key); } catch { return null; } },
  set(key, value) { try { window[storage].setItem(key, value); } catch { /* storage blocked: applies to this page only */ } }
});
const saved = store("localStorage");
const visit = store("sessionStorage");

/* ---------------- Reading options (applied before the first paint) ---------------- */

let textSize = Math.max(0, TEXT_SIZES.indexOf(Number(saved.get("textSize"))));

function applyTextSize() {
  root.style.fontSize = textSize ? `${TEXT_SIZES[textSize]}%` : "";
}

const contrastChoice = saved.get("highContrast");
root.classList.toggle("high-contrast", contrastChoice
  ? contrastChoice === "true"
  : matchMedia("(prefers-contrast: more)").matches);
applyTextSize();

/* ---------------- Languages ---------------- */

/* Every visit starts in English; another choice lasts until the tab is closed. ?lang=es links to a language. */
const requested = new URLSearchParams(location.search).get("lang") ?? visit.get("language");
const language = Object.hasOwn(LANGUAGES, requested) ? requested : "en";
if (requested) visit.set("language", language);

let dictionary = {};

/* Text without a translation stays in English. */
function t(english) {
  return dictionary[english] ?? english;
}

const normalize = (text) => text.replace(/\s+/g, " ").trim();

/* A unit is the outermost element that directly contains text. translate="no" keeps the original. */
function textUnits(element, units = []) {
  if (element.matches("script, style, svg, [translate=no]")) return units;
  const hasText = Array.from(element.childNodes).some((node) => node.nodeType === Node.TEXT_NODE && node.data.trim());
  if (hasText) units.push(element);
  else Array.from(element.children).forEach((child) => textUnits(child, units));
  return units;
}

function translatePage() {
  document.title = t(document.title);
  textUnits(document.body).forEach((unit) => {
    const translation = dictionary[normalize(unit.innerHTML)];
    if (translation) unit.innerHTML = translation;
  });
  ["alt", "aria-label"].forEach((name) => {
    document.querySelectorAll(`[${name}]`).forEach((element) => {
      if (!element.closest("[translate=no]")) element.setAttribute(name, t(element.getAttribute(name)));
    });
  });
}

const dictionaryReady = language === "en" ? Promise.resolve() : fetch(`i18n/${language}.json`)
  .then((response) => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.json();
  })
  .then((entries) => {
    dictionary = entries;
    root.lang = language;
  })
  .catch((error) => console.error(`Language "${language}" could not be loaded; showing English.`, error));

if (language !== "en") {
  root.style.visibility = "hidden";
  setTimeout(() => { root.style.visibility = ""; }, 1500); // never leave the page blank on a slow network
}

/* ---------------- Header controls ---------------- */

function addLanguagePicker(tools) {
  tools.insertAdjacentHTML("beforeend", `
    <button type="button" class="tool language" popovertarget="language-panel" translate="no"><img src="images/globe.svg" alt="" width="22" height="22"><span></span></button>
    <div id="language-panel" class="reading-panel language-panel" role="group" aria-label="Language" popover></div>`);
  const picker = tools.querySelector(".language");
  const panel = tools.querySelector(".language-panel");
  picker.querySelector("span").textContent = LANGUAGES[language];
  dictionaryReady.then(() => picker.setAttribute("aria-label", `${t("Language")}: ${LANGUAGES[language]}`));

  Object.entries(LANGUAGES).forEach(([code, name]) => {
    const choice = document.createElement("button");
    choice.type = "button";
    choice.lang = code;
    choice.translate = false;
    choice.textContent = name;
    if (code === language) choice.setAttribute("aria-current", "true");
    choice.addEventListener("click", () => {
      if (code === language) return panel.hidePopover();
      visit.set("language", code);
      const url = new URL(location.href);
      url.searchParams.delete("lang");
      history.replaceState(null, "", url);
      location.reload();
    });
    panel.append(choice);
  });
}

function addMenuButton(nav) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "menu-button";
  button.setAttribute("aria-label", "Menu");
  button.setAttribute("aria-controls", nav.id);
  button.setAttribute("aria-expanded", "false");
  button.innerHTML = "<span></span><span></span><span></span>";

  function setOpen(open) {
    nav.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  }

  button.addEventListener("click", () => setOpen(!nav.classList.contains("open")));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && nav.classList.contains("open")) {
      setOpen(false);
      button.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest("header")) setOpen(false);
  });
  nav.before(button);
}

function addTools(header) {
  const tools = document.createElement("div");
  tools.className = "header-tools";

  if (Object.keys(LANGUAGES).length > 1) addLanguagePicker(tools);

  tools.insertAdjacentHTML("beforeend", `
    <button type="button" class="tool" popovertarget="reading-panel" aria-label="Reading options"><span translate="no" aria-hidden="true">Aa</span></button>
    <div id="reading-panel" class="reading-panel" popover>
      <div>
        <span>Text size</span>
        <button type="button" data-step="-1" aria-label="Smaller text"><span translate="no" aria-hidden="true">A−</span></button>
        <output translate="no"></output>
        <button type="button" data-step="1" aria-label="Larger text"><span translate="no" aria-hidden="true">A+</span></button>
      </div>
      <label><input type="checkbox"><span>High contrast</span></label>
    </div>`);

  const steps = tools.querySelectorAll("[data-step]");
  const output = tools.querySelector("output");
  function showTextSize() {
    output.textContent = `${TEXT_SIZES[textSize]}%`;
    steps[0].disabled = textSize === 0;
    steps[1].disabled = textSize === TEXT_SIZES.length - 1;
  }
  steps.forEach((button) => button.addEventListener("click", () => {
    textSize += Number(button.dataset.step);
    saved.set("textSize", TEXT_SIZES[textSize]);
    applyTextSize();
    showTextSize();
    if (!stillness.matches) {
      output.animate({ translate: ["0 0", `0 ${-5 * button.dataset.step}px`, "0 0"] }, { duration: 180, easing: "ease-out" });
    }
  }));
  showTextSize();

  const contrast = tools.querySelector("input");
  contrast.checked = root.classList.contains("high-contrast");
  contrast.addEventListener("change", () => {
    root.classList.toggle("high-contrast", contrast.checked);
    saved.set("highContrast", contrast.checked);
  });

  header.append(tools);
}

/* ---------------- Photo viewer ---------------- */

const largest = (image) => image.srcset.split(",").map((entry) => entry.trim().split(/\s+/))
  .sort((a, b) => parseInt(b[1]) - parseInt(a[1]))[0][0] || image.src;

function addViewer() {
  const photos = document.querySelectorAll(".gallery-item img, .carousel img");
  if (!photos.length) return;

  const viewer = document.createElement("dialog");
  viewer.className = "viewer";
  viewer.classList.toggle("morph", "startViewTransition" in document);
  viewer.innerHTML = '<button type="button"></button>';
  const close = viewer.firstChild;
  let thumbnail;
  let large;

  /* The photo travels from one place to the other; without view transitions the dialog only fades. */
  function travel(from, to, change) {
    if (!document.startViewTransition || stillness.matches) return change();
    from.style.viewTransitionName = "photo";
    const transition = document.startViewTransition(() => {
      from.style.viewTransitionName = "";
      to.style.viewTransitionName = "photo";
      change();
    });
    transition.ready.catch(() => {}); // skipped when another one starts
    transition.finished.finally(() => { to.style.viewTransitionName = ""; });
  }

  function open(image) {
    if (viewer.open) return;
    thumbnail = image;
    large?.remove();
    large = new Image();
    large.alt = image.alt;
    large.src = image.currentSrc || image.src; // already loaded, so there is no wait
    large.style.setProperty("--ratio", image.naturalWidth / image.naturalHeight || 4 / 3);
    const full = new Image();
    full.src = largest(image);
    const shown = large;
    full.decode().then(() => { shown.src = full.src; }, () => {});
    viewer.prepend(large);
    viewer.setAttribute("aria-label", image.alt);
    close.textContent = t("Close");
    travel(image, large, () => viewer.showModal());
  }

  function dismiss() {
    if (viewer.open) travel(large, thumbnail, () => viewer.close());
  }

  viewer.addEventListener("click", (event) => { if (event.target !== large) dismiss(); });
  viewer.addEventListener("cancel", (event) => {
    event.preventDefault();
    dismiss();
  });
  viewer.addEventListener("close", () => thumbnail.parentElement.focus({ preventScroll: true }));

  photos.forEach((image) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "photo";
    image.replaceWith(button);
    button.append(image);
    button.addEventListener("click", () => open(image));
  });
  document.body.append(viewer);
}

document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector("header");
  addMenuButton(header.querySelector("nav"));
  addTools(header);
  addViewer();

  // Runs after the page's own scripts have built their controls, so those get translated too
  setTimeout(async () => {
    await dictionaryReady;
    translatePage();
    document.querySelectorAll('a[target="_blank"]').forEach((link) => {
      link.insertAdjacentHTML("beforeend", '<span class="visually-hidden"></span>');
      link.lastElementChild.textContent = ` ${t("(opens in a new tab)")}`;
    });
    root.style.visibility = "";
  });
});
