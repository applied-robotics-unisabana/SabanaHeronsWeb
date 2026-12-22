/* Shared by every page: menu, reading options and languages. Load it in <head> without defer. */

/* To add a language: create i18n/<code>.json ({"English text": "Translation"}) and list it here. */
const LANGUAGES = {
  en: "English"
};
const TEXT_SIZES = [100, 115, 130, 150];

const root = document.documentElement;
root.classList.add("js");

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

  if (Object.keys(LANGUAGES).length > 1) {
    const select = document.createElement("select");
    select.className = "tool language";
    select.setAttribute("aria-label", "Language");
    select.translate = false;
    Object.entries(LANGUAGES).forEach(([code, name]) => {
      const option = new Option(name, code, false, code === language);
      option.lang = code;
      select.add(option);
    });
    select.addEventListener("change", () => {
      visit.set("language", select.value);
      const url = new URL(location.href);
      url.searchParams.delete("lang");
      history.replaceState(null, "", url);
      location.reload();
    });
    tools.append(select);
  }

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

document.addEventListener("DOMContentLoaded", () => {
  const header = document.querySelector("header");
  addMenuButton(header.querySelector("nav"));
  addTools(header);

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
