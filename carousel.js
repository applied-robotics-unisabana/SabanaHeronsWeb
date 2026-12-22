document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".project-carousel").forEach((block) => {
    const carousel = block.querySelector(".carousel");
    const images = Array.from(carousel.querySelectorAll("img"));
    const slides = Array.from(carousel.children);
    const dotsContainer = block.querySelector(".carousel-dots");
    let index = 0;

    const dots = images.map((image, i) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("aria-label", image.alt);
      dot.addEventListener("click", () => goTo(i));
      dotsContainer.append(dot);
      return dot;
    });

    function markCurrent() {
      dots.forEach((dot, i) => {
        if (i === index) dot.setAttribute("aria-current", "true");
        else dot.removeAttribute("aria-current");
      });
    }

    function goTo(i) {
      const next = (i + images.length) % images.length;
      const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
      carousel.scrollTo({
        left: slides[next].offsetLeft - slides[0].offsetLeft,
        behavior: reduceMotion ? "auto" : "smooth"
      });
    }

    // Swiping, the arrows and the dots all move the same scroll position
    carousel.addEventListener("scroll", () => {
      index = Math.round(carousel.scrollLeft / (slides[0].offsetWidth + 20));
      markCurrent();
    }, { passive: true });

    block.querySelector(".prev").addEventListener("click", () => goTo(index - 1));
    block.querySelector(".next").addEventListener("click", () => goTo(index + 1));
    markCurrent();
  });
});
