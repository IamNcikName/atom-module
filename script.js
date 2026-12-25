(function () {
  "use strict";

  const root = document.documentElement;
  const THEME_KEY = "atom-module-theme";
  const themeToggle = document.getElementById("themeToggle");
  const topBar = document.getElementById("topBar");
  const year = document.getElementById("year");
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Theme ---------- */
  function systemPrefersDark() {
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  }

  function applyTheme(theme) {
    root.dataset.theme = theme;
    const isDark = theme === "dark" || (theme === "auto" && systemPrefersDark());
    document.querySelectorAll(".theme-preview").forEach(function (img) {
      const nextSrc = isDark ? img.dataset.dark : img.dataset.light;
      if (nextSrc && img.getAttribute("src") !== nextSrc) img.src = nextSrc;
    });
    if (themeToggle) {
      themeToggle.setAttribute("aria-label", isDark ? "切换浅色模式" : "切换深色模式");
      themeToggle.setAttribute("title", isDark ? "切换浅色模式" : "切换深色模式");
    }
  }

  const queryTheme = new URLSearchParams(window.location.search).get("theme");
  const savedTheme = localStorage.getItem(THEME_KEY);
  const initialTheme = queryTheme === "light" || queryTheme === "dark"
    ? queryTheme
    : (savedTheme === "light" || savedTheme === "dark" ? savedTheme : "auto");
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      const current = root.dataset.theme;
      const isDark = current === "dark" || (current === "auto" && systemPrefersDark());
      const next = isDark ? "light" : "dark";
      const commit = function () {
        localStorage.setItem(THEME_KEY, next);
        applyTheme(next);
      };
      if (document.startViewTransition && !reduceMotion) {
        document.startViewTransition(commit);
      } else {
        commit();
      }
    });
  }

  if (window.matchMedia) {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = function () {
      if (root.dataset.theme === "auto") applyTheme("auto");
    };
    if (media.addEventListener) media.addEventListener("change", onChange);
    else if (media.addListener) media.addListener(onChange);
  }

  /* ---------- Top app bar state ---------- */
  function updateHeader() {
    if (!topBar) return;
    topBar.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  updateHeader();
  window.addEventListener("scroll", updateHeader, { passive: true });

  /* ---------- Scroll spy for primary tabs & bottom navigation ---------- */
  const navLinks = Array.from(document.querySelectorAll("[data-nav]"));
  const sections = ["highlights", "features", "download", "faq"]
    .map(function (id) { return document.getElementById(id); })
    .filter(Boolean);

  function setActiveNav(id) {
    navLinks.forEach(function (link) {
      const active = link.dataset.nav === id;
      link.classList.toggle("is-active", active);
      if (active) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    });
  }

  setActiveNav("highlights");

  if ("IntersectionObserver" in window && sections.length) {
    const spy = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) setActiveNav(entry.target.id);
        });
      },
      { rootMargin: "-35% 0px -55% 0px", threshold: 0 }
    );
    sections.forEach(function (section) { spy.observe(section); });
  }

  /* ---------- Filter chips ---------- */
  const filterButtons = Array.from(document.querySelectorAll("[data-filter]"));
  const featureCards = Array.from(document.querySelectorAll("#featureGrid [data-category]"));

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      const filter = button.dataset.filter;
      filterButtons.forEach(function (item) {
        const selected = item === button;
        item.classList.toggle("is-selected", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      featureCards.forEach(function (card) {
        const visible = filter === "all" || card.dataset.category === filter;
        card.hidden = !visible;
        if (visible && card.animate && !reduceMotion) {
          card.getAnimations().forEach(function (animation) { animation.cancel(); });
        }
      });
      if (!reduceMotion) {
        let index = 0;
        featureCards.forEach(function (card) {
          if (card.hidden || !card.animate) return;
          card.animate(
            [
              { opacity: 0, transform: "translateY(10px) scale(0.97)" },
              { opacity: 1, transform: "translateY(0) scale(1)" }
            ],
            {
              duration: 320,
              delay: index * 40,
              easing: "cubic-bezier(0.05, 0.7, 0.1, 1)",
              fill: "backwards"
            }
          );
          index++;
        });
      }
    });
  });

  /* ---------- Expansion panel motion (FAQ) ---------- */
  const faqDetails = document.querySelectorAll(".faq details");
  faqDetails.forEach(function (details) {
    const summary = details.querySelector("summary");
    if (!summary) return;
    summary.addEventListener("click", function (event) {
      if (!details.animate || reduceMotion) return;
      event.preventDefault();
      if (details.dataset.animating === "true") return;
      details.dataset.animating = "true";
      details.classList.add("is-animating");

      if (details.open) {
        const startHeight = details.getBoundingClientRect().height;
        const animation = details.animate(
          [
            { height: startHeight + "px", opacity: 1 },
            { height: "0px", opacity: 0.7 }
          ],
          {
            duration: 220,
            easing: "cubic-bezier(0.3, 0, 0.8, 0.15)",
            fill: "forwards"
          }
        );
        animation.onfinish = function () {
          details.open = false;
          details.classList.remove("is-animating");
          animation.cancel();
          details.dataset.animating = "false";
        };
      } else {
        details.open = true;
        const endHeight = details.scrollHeight;
        const animation = details.animate(
          [
            { height: "0px", opacity: 0.6 },
            { height: endHeight + "px", opacity: 1 }
          ],
          {
            duration: 320,
            easing: "cubic-bezier(0.05, 0.7, 0.1, 1)",
            fill: "forwards"
          }
        );
        animation.onfinish = function () {
          details.classList.remove("is-animating");
          animation.cancel();
          details.dataset.animating = "false";
        };
      }
    });
  });

  /* ---------- Reveal on scroll ---------- */
  const reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && reveals.length) {
    const observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -32px 0px" }
    );
    reveals.forEach(function (el) { observer.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- Material state-layer ripple ---------- */
  const rippleTargets = document.querySelectorAll(
    ".m3-button, .icon-button, .chip--filter, .bottom-nav__item"
  );

  rippleTargets.forEach(function (target) {
    target.addEventListener("pointerdown", function (event) {
      if (event.pointerType === "mouse" && event.button !== 0) return;
      if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const rect = target.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2;
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.width = size + "px";
      ripple.style.height = size + "px";
      ripple.style.left = (event.clientX - rect.left - size / 2) + "px";
      ripple.style.top = (event.clientY - rect.top - size / 2) + "px";
      target.appendChild(ripple);
      ripple.addEventListener("animationend", function () { ripple.remove(); });
    });
  });

  /* ---------- Module capsule marquee ---------- */
  function setupMarquees() {
    document.querySelectorAll(".marquee").forEach(function (marquee) {
      if (marquee.dataset.ready === "true") return;
      const track = marquee.querySelector(".marquee__track");
      const base = marquee.querySelector(".marquee__group");
      if (!track || !base) return;

      let guard = 0;
      while (track.scrollWidth < marquee.clientWidth + 240 && guard < 30) {
        const clone = base.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);
        guard++;
      }

      const currentChildren = Array.from(track.children);
      currentChildren.forEach(function (group) {
        const clone = group.cloneNode(true);
        clone.setAttribute("aria-hidden", "true");
        track.appendChild(clone);
      });

      const half = track.scrollWidth / 2;
      const speed = parseFloat(marquee.dataset.speed || "28");
      marquee.style.setProperty("--marquee-duration", (half / speed).toFixed(2) + "s");
      marquee.dataset.ready = "true";
    });
  }

  setupMarquees();
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(setupMarquees);
  }

  /* ---------- QQ channel links: fall back to same-tab when popups are blocked ---------- */
  document.querySelectorAll('a[href="https://pd.qq.com/s/ey1z0t4q5i"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      if (event.defaultPrevented || event.button !== 0 ||
          event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      event.preventDefault();
      let opened = null;
      try {
        opened = window.open(link.href, "_blank");
        if (opened) opened.opener = null;
      } catch (_) {
        opened = null;
      }
      if (!opened) window.location.href = link.href;
    });
  });

  /* ---------- Mobile: QR-scan button opens QQ channel directly ---------- */
  const qqScanButton = document.querySelector(".qq-download .m3-button");
  if (qqScanButton) {
    qqScanButton.addEventListener("click", function () {
      if (window.matchMedia("(max-width: 900px)").matches) {
        const channelPage = "https://pd.qq.com/qqweb/qunpro/share?_wv=3&_wwv=128&appChannel=share&biz=ka&businessType=9&from=246610&inviteCode=2QAXbVS7olD&mainSourceId=share&platformSource=web&subSourceId=others";
        const timestamp = Date.now();
        const qqScheme = "mqqapi://forward/url?" + encodeURIComponent(
          "src_type=web&version=1&url_prefix=" + btoa(channelPage) + "&t=" + timestamp
        );
        let leftPage = false;
        const markLeft = function () {
          if (document.hidden) leftPage = true;
        };
        document.addEventListener("visibilitychange", markLeft);
        window.location.href = qqScheme;
        window.setTimeout(function () {
          document.removeEventListener("visibilitychange", markLeft);
          if (!leftPage && !document.hidden) {
            window.location.href = "https://pd.qq.com/s/ey1z0t4q5i";
          }
        }, 1600);
      }
    });
  }

  /* ---------- Footer year ---------- */
  if (year) year.textContent = String(new Date().getFullYear());
})();
