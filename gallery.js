document.addEventListener("DOMContentLoaded", () => {
  const visibleItems = 3;

  document.querySelectorAll(".project-gallery").forEach((gallery) => {
    const items = Array.from(gallery.querySelectorAll(".gallery-item"));
    const toggle = gallery.querySelector(".gallery-toggle");

    if (items.length <= visibleItems) {
      toggle.hidden = true;
      return;
    }

    // Photos that appear on demand arrive one after another
    items.slice(visibleItems).forEach((item, index) => {
      item.classList.add("later");
      item.style.animationDelay = `${index * 60}ms`;
    });

    function show(expanded) {
      items.forEach((item, index) => { item.hidden = !expanded && index >= visibleItems; });
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = t(expanded ? "Show less" : "View more photos");
    }

    toggle.addEventListener("click", () => show(toggle.getAttribute("aria-expanded") !== "true"));
    show(false);
  });
});
