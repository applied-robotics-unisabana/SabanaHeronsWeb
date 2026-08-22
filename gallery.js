document.addEventListener("DOMContentLoaded", () => {
  const visibleItems = 3;
  const rotationDelay = 5000;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  document.querySelectorAll(".project-gallery").forEach((gallery) => {
    const items = Array.from(gallery.querySelectorAll(".gallery-item"));
    const toggle = gallery.querySelector(".gallery-toggle");
    const grid = gallery.querySelector(".gallery-grid");

    if (!toggle || !grid || items.length <= visibleItems) {
      if (toggle) toggle.hidden = true;
      return;
    }

    let startIndex = 0;
    let isExpanded = false;
    let rotation;

    function updateVisibleItems(animate = false) {
      if (animate) grid.classList.add("gallery-grid--changing");

      window.setTimeout(() => {
        items.forEach((item, index) => {
          const relativeIndex = (index - startIndex + items.length) % items.length;
          item.hidden = !isExpanded && relativeIndex >= visibleItems;
        });
        grid.classList.remove("gallery-grid--changing");
      }, animate ? 180 : 0);
    }

    function startRotation() {
      if (reduceMotion) return;
      rotation = window.setInterval(() => {
        startIndex = (startIndex + 1) % items.length;
        updateVisibleItems(true);
      }, rotationDelay);
    }

    updateVisibleItems();
    startRotation();

    toggle.addEventListener("click", () => {
      isExpanded = !isExpanded;
      window.clearInterval(rotation);
      updateVisibleItems();

      toggle.setAttribute("aria-expanded", String(isExpanded));
      toggle.textContent = isExpanded ? "Show less" : "View more photos";

      if (!isExpanded) startRotation();
    });
  });
});
