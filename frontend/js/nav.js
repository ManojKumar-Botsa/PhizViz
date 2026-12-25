/* Shared navigation behavior for PhishViz subpages */
document.addEventListener("DOMContentLoaded", () => {
  const header = document.getElementById("siteHeader");
  if (header) {
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  const btn = document.querySelector(".menu-toggle");
  const drawer = document.getElementById("mobileDrawer");
  if (btn && drawer) {
    const setOpen = (open) => {
      btn.setAttribute("aria-expanded", String(open));
      drawer.hidden = !open;
    };

    btn.addEventListener("click", () => {
      setOpen(btn.getAttribute("aria-expanded") !== "true");
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
        setOpen(false);
        btn.focus();
      }
    });
  }
});
