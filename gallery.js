document.addEventListener("DOMContentLoaded", () => {
  const visibleItems = 3;

  document.querySelectorAll(".project-gallery").forEach((gallery) => {
    const items = Array.from(gallery.querySelectorAll(".gallery-item"));
    const toggle = gallery.querySelector(".gallery-toggle");

    if (items.length <= visibleItems) {
      toggle.hidden = true;
      return;
    }

    function show(expanded) {
      items.forEach((item, index) => { item.hidden = !expanded && index >= visibleItems; });
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = t(expanded ? "Show less" : "View more photos");
    }

    toggle.addEventListener("click", () => show(toggle.getAttribute("aria-expanded") !== "true"));
    show(false);
  });
});
