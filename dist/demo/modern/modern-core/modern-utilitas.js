export function ambilNamaTamu() {
  const params = new URLSearchParams(window.location.search);
  const tamu = params.get("to");
  if (!tamu) return;

  const namaBersih = tamu.trim();

  const elTamu =
    document.getElementById("guest-name") ||
    document.getElementById("nama-tamu");
  if (elTamu) elTamu.textContent = namaBersih;

  const inputRsvp =
    document.getElementById("rsvp-nama") ||
    document.getElementById("input-nama") ||
    document.querySelector('#form-rsvp input[name="nama"]') ||
    document.querySelector('form input[type="text"]');

  if (inputRsvp) {
    inputRsvp.value = namaBersih;
  }
}

export function getFormattedGuestName(defaultText = "") {
  try {
    const params = new URLSearchParams(window.location.search);
    const rawName =
      params.get("to") ||
      params.get("tamu") ||
      params.get("kepada") ||
      params.get("guest");

    if (!rawName) return defaultText;

    const cleanedName = decodeURIComponent(rawName.replace(/\+/g, " "))
      .replace(/\s+/g, " ")
      .trim();

    return cleanedName || defaultText;
  } catch (error) {
    console.warn("Gagal memproses parameter nama tamu:", error);
    return defaultText;
  }
}

export function initGuestSync(options = {}) {
  const {
    guestSelector = "#guest-name, #nama-tamu, .nama-tamu, [data-guest-name]",
    rsvpSelector = "sejoly-rsvp",
    fallbackDisplay = "Tamu Undangan",
  } = options;

  const guestName = getFormattedGuestName("");

  const guestElements = document.querySelectorAll(guestSelector);
  guestElements.forEach((el) => {
    el.textContent = guestName || fallbackDisplay;
  });

  if (guestName) {
    const rsvpElement = document.querySelector(rsvpSelector);
    if (rsvpElement) {
      rsvpElement.setAttribute("guest-name", guestName);

      if (rsvpElement.shadowRoot) {
        const inputNama = rsvpElement.shadowRoot.getElementById("input-nama");
        if (inputNama && !rsvpElement.submittedEntry) {
          inputNama.value = guestName;
        }
      }
    }
  }

  return guestName;
}

/* =========================================================
   MODE 1: NAVIGASI TAB TERKUNCI (TEMA MODERN SAGE)
   ========================================================= */
export function initNavigasiUndangan() {
  const mainViewport = document.querySelector("main");
  const sampul = document.getElementById("section-sampul");
  const panels = document.querySelectorAll("[data-tab-panel]");
  const navButtons = document.querySelectorAll("[data-tab-target]");
  const inlineTriggers = document.querySelectorAll("[data-tab-trigger]");

  if (!panels.length || !navButtons.length) return;

  const DELAY_KONTEN_MS = 1100;
  let timerKonten = null;
  let tabAktif = null;
  let bolehAnimasi = !(sampul && !sampul.classList.contains("hidden"));

  const kunciPosisiAwal = () => {
    if (mainViewport && mainViewport.hasAttribute("data-anim")) {
      mainViewport.style.transition = "none";
      mainViewport.classList.remove("is-visible");
    }
    panels.forEach((panel) => {
      panel.querySelectorAll("[data-anim]").forEach((el) => {
        el.style.transition = "none";
        el.classList.remove("is-visible");
      });
    });
  };

  if (!bolehAnimasi) {
    kunciPosisiAwal();
    requestAnimationFrame(() => {
      if (!bolehAnimasi) kunciPosisiAwal();
    });
  }

  const putarAnimasiCSS = (panel) => {
    if (timerKonten) {
      clearTimeout(timerKonten);
      timerKonten = null;
    }

    const elemenKonten = panel.querySelectorAll("[data-anim]");

    if (mainViewport && mainViewport.hasAttribute("data-anim")) {
      mainViewport.style.transition = "none";
      mainViewport.classList.remove("is-visible");
    }

    elemenKonten.forEach((el) => {
      el.style.transition = "none";
      el.classList.remove("is-visible");
    });

    void (mainViewport || panel).offsetWidth;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (mainViewport && mainViewport.hasAttribute("data-anim")) {
          mainViewport.style.transition = "";
          mainViewport.classList.add("is-visible");
        }

        timerKonten = setTimeout(() => {
          elemenKonten.forEach((el) => {
            el.style.transition = "";
            el.classList.add("is-visible");
          });
        }, DELAY_KONTEN_MS);
      });
    });
  };

  const bukaTab = (targetName) => {
    const targetPanel = document.querySelector(
      `[data-tab-panel="${targetName}"]`,
    );
    if (!targetPanel) return;

    if (tabAktif === targetName && !targetPanel.classList.contains("hidden")) {
      return;
    }

    bolehAnimasi = true;
    tabAktif = targetName;

    panels.forEach((panel) => {
      if (panel !== targetPanel) {
        panel.classList.add("hidden");
        panel.classList.remove("flex");
        panel
          .querySelectorAll("[data-anim].is-visible")
          .forEach((el) => el.classList.remove("is-visible"));
      }
    });

    targetPanel.classList.remove("hidden");
    targetPanel.classList.add("flex");
    targetPanel.scrollTop = 0;

    putarAnimasiCSS(targetPanel);

    navButtons.forEach((btn) => {
      const isAktif = btn.dataset.tabTarget === targetName;
      const label = btn.querySelector("span");

      if (isAktif) {
        btn.setAttribute("aria-selected", "true");
        btn.setAttribute("aria-current", "page");
        btn.disabled = true;

        btn.classList.add(
          "bg-sage-100",
          "text-sage-800",
          "pointer-events-none",
        );
        btn.classList.remove(
          "text-sage-600",
          "hover:bg-sage-50",
          "hover:text-sage-900",
        );
        if (label) {
          label.classList.add("font-semibold");
          label.classList.remove("font-medium");
        }
      } else {
        btn.setAttribute("aria-selected", "false");
        btn.removeAttribute("aria-current");
        btn.disabled = false;

        btn.classList.remove(
          "bg-sage-100",
          "text-sage-800",
          "pointer-events-none",
        );
        btn.classList.add(
          "text-sage-600",
          "hover:bg-sage-50",
          "hover:text-sage-900",
        );
        if (label) {
          label.classList.remove("font-semibold");
          label.classList.add("font-medium");
        }
      }
    });
  };

  if (bolehAnimasi) {
    const panelAwal = document.querySelector("[data-tab-panel]:not(.hidden)");
    if (panelAwal) {
      bukaTab(panelAwal.dataset.tabPanel);
    }
  }

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (btn.dataset.tabTarget === tabAktif) return;
      bukaTab(btn.dataset.tabTarget);
    });
  });

  inlineTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      if (trigger.dataset.tabTrigger === tabAktif) return;
      bukaTab(trigger.dataset.tabTrigger);
    });
  });

  return { bukaTab };
}

/* =========================================================
   MODE 2: SCROLL BEHAVIOUR & REVEAL (TEMA MAROON / SCROLL)
   ========================================================= */
export function initScrollBehaviour() {
  if ("scrollRestoration" in window.history) {
    window.history.scrollRestoration = "manual";
  }

  const paksaScrollAtasInstan = () => {
    const htmlEl = document.documentElement;
    const prevBehavior = htmlEl.style.scrollBehavior;
    htmlEl.style.scrollBehavior = "auto";
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    htmlEl.style.scrollBehavior = prevBehavior;
  };

  paksaScrollAtasInstan();

  const sampul = document.getElementById("section-sampul");
  const gallerySection = document.getElementById("section-gallery");
  const sectionsZoom = Array.from(
    document.querySelectorAll('main > section[data-anim="zoom-in"]'),
  );
  const navButtons = document.querySelectorAll(
    "[data-scroll-target], [data-tab-target]",
  );
  const scrollTriggers = document.querySelectorAll(
    "[data-scroll-trigger], [data-tab-trigger]",
  );
  const childAnimElements = Array.from(
    document.querySelectorAll("[data-anim]"),
  ).filter((el) => !el.matches('main > section[data-anim="zoom-in"]'));

  const SECTION_ZOOM_DELAY_MS = 1000;
  const CHILD_REVEAL_MARGIN = "0px 0px -18% 0px";
  const CHILD_REVEAL_THRESHOLD = 0.22;
  const sectionTimers = new WeakMap();
  const childRevealTimers = new WeakMap();
  const revealedChildren = new WeakSet();
  let revealAktif = !(sampul && !sampul.classList.contains("hidden"));
  let galleryAnimated = false;
  let galleryDebounceTimer = null;
  let galleryRafId = 0;
  let scrollLockUntil = 0;
  let activeNavKey = null;
  let scrollRevealTimer = null;
  let scrollFallbackTimer = null;
  let childObserver = null;
  let galleryObserver = null;

  const getDocTop = (el) => {
    let top = 0;
    let curr = el;
    while (curr) {
      top += curr.offsetTop || 0;
      curr = curr.offsetParent;
    }
    return top;
  };

  const clearChildTimer = (el) => {
    const timerId = childRevealTimers.get(el);
    if (timerId) {
      clearTimeout(timerId);
      childRevealTimers.delete(el);
    }
  };

  const clearGalleryPending = () => {
    if (galleryDebounceTimer) {
      clearTimeout(galleryDebounceTimer);
      galleryDebounceTimer = null;
    }
    if (galleryRafId) {
      cancelAnimationFrame(galleryRafId);
      galleryRafId = 0;
    }
  };

  const sinkronkanGaleriAnim = (isVisible) => {
    if (!gallerySection) return;

    if (!revealAktif || !isVisible) {
      clearGalleryPending();
      galleryAnimated = false;
      gallerySection.classList.remove("gallery-animate");
      gallerySection.removeAttribute("data-gallery-state");
      return;
    }

    if (galleryAnimated || galleryDebounceTimer) return;

    galleryDebounceTimer = setTimeout(() => {
      galleryDebounceTimer = null;
      if (!revealAktif || !gallerySection) return;

      galleryAnimated = true;
      gallerySection.classList.remove("gallery-animate");
      gallerySection.removeAttribute("data-gallery-state");

      galleryRafId = requestAnimationFrame(() => {
        void gallerySection.offsetWidth;
        galleryRafId = requestAnimationFrame(() => {
          galleryRafId = 0;
          if (!revealAktif || !gallerySection) return;
          gallerySection.classList.add("gallery-animate");
          gallerySection.setAttribute("data-gallery-state", "playing");
        });
      });
    }, 80);
  };

  const resetSectionState = (sec) => {
    const prevTimer = sectionTimers.get(sec);
    if (prevTimer) {
      clearTimeout(prevTimer);
      sectionTimers.delete(sec);
    }
    delete sec.dataset.sectionReady;
    sec.removeAttribute("data-section-ready");
    sec.classList.remove("is-visible");
    if (sec.id === "section-gallery") {
      clearGalleryPending();
      sec.classList.remove("gallery-animate");
      sec.removeAttribute("data-gallery-state");
      galleryAnimated = false;
    }
    sec.querySelectorAll("[data-anim]").forEach((el) => {
      clearChildTimer(el);
      el.classList.remove("is-visible");
    });
  };

  if (!revealAktif) {
    document.documentElement.classList.add("overflow-hidden");
    document.body.classList.add("overflow-hidden");
    sectionsZoom.forEach(resetSectionState);
  }

  const isElementInRevealZone = (el) => {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    const rect = el.getBoundingClientRect();
    if (rect.height === 0 && rect.width === 0) return false;
    const triggerBottom = vh * 0.82;
    const triggerTop = vh * 0.06;
    return rect.top <= triggerBottom && rect.bottom >= triggerTop;
  };

  const tampilkanAnak = (el, overrideDelayMs = null) => {
    if (!revealAktif || !el || revealedChildren.has(el)) return;

    const parentSec = el.closest('main > section[data-anim="zoom-in"]');
    if (parentSec && parentSec.dataset.sectionReady !== "true") return;

    if (childRevealTimers.has(el)) return;

    const delayAttr = Number(el.getAttribute("data-anim-delay"));
    const delayMs =
      overrideDelayMs !== null
        ? overrideDelayMs
        : Number.isFinite(delayAttr) && delayAttr > 0
          ? Math.min(delayAttr * 45, 360)
          : 0;

    const commit = () => {
      childRevealTimers.delete(el);
      if (revealedChildren.has(el)) return;
      if (parentSec && parentSec.dataset.sectionReady !== "true") return;
      revealedChildren.add(el);
      el.classList.add("is-visible");
      childObserver?.unobserve(el);
    };

    if (delayMs <= 0) {
      commit();
    } else {
      const id = setTimeout(commit, delayMs);
      childRevealTimers.set(el, id);
    }
  };

  const evaluasiAnakDalamSection = (sec) => {
    if (!sec || sec.dataset.sectionReady !== "true" || !revealAktif) return;
    sec.querySelectorAll("[data-anim]").forEach((child) => {
      if (revealedChildren.has(child)) return;
      if (isElementInRevealZone(child)) {
        tampilkanAnak(child);
      }
    });
  };

  if ("IntersectionObserver" in window) {
    childObserver = new IntersectionObserver(
      (entries) => {
        if (!revealAktif) return;
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          tampilkanAnak(entry.target);
        });
      },
      {
        root: null,
        rootMargin: CHILD_REVEAL_MARGIN,
        threshold: [0, CHILD_REVEAL_THRESHOLD],
      },
    );

    childAnimElements.forEach((el) => childObserver.observe(el));
  }

  const aktifkanSectionLaluIsi = (sec, delayMs = SECTION_ZOOM_DELAY_MS) => {
    if (!sec || !revealAktif) return;

    sec.classList.add("is-visible");

    if (sec.dataset.sectionReady === "true") {
      evaluasiAnakDalamSection(sec);
      return;
    }

    if (sectionTimers.has(sec)) return;

    const timer = setTimeout(() => {
      sec.dataset.sectionReady = "true";
      sec.setAttribute("data-section-ready", "true");
      sectionTimers.delete(sec);
      requestAnimationFrame(() => {
        evaluasiAnakDalamSection(sec);
      });
    }, delayMs);

    sectionTimers.set(sec, timer);
  };

  const tampilkanSemuaDalamLayar = () => {
    if (!revealAktif) return;
    const vh = window.innerHeight || document.documentElement.clientHeight;

    sectionsZoom.forEach((sec) => {
      const rect = sec.getBoundingClientRect();
      if (rect.top <= vh * 0.85 && rect.bottom >= 60) {
        aktifkanSectionLaluIsi(sec);
      } else if (sec.dataset.sectionReady === "true") {
        evaluasiAnakDalamSection(sec);
      }
    });
  };

  window.addEventListener("scroll", tampilkanSemuaDalamLayar, {
    passive: true,
  });
  document.addEventListener("scroll", tampilkanSemuaDalamLayar, {
    passive: true,
    capture: true,
  });
  window.addEventListener("resize", tampilkanSemuaDalamLayar, {
    passive: true,
  });

  const mulaiScrollReveal = () => {
    const sudahAktif = revealAktif;
    revealAktif = true;
    document.documentElement.classList.remove("overflow-hidden");
    document.body.classList.remove("overflow-hidden");
    paksaScrollAtasInstan();

    if (!sudahAktif) {
      sectionsZoom.forEach((sec) => {
        if (sec.id !== "section-home") {
          resetSectionState(sec);
        }
      });
    }

    const firstSection =
      document.getElementById("section-home") || sectionsZoom[0];

    if (firstSection) {
      resetSectionState(firstSection);
      void firstSection.offsetWidth;

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          paksaScrollAtasInstan();
          aktifkanSectionLaluIsi(firstSection, SECTION_ZOOM_DELAY_MS);
        });
      });
    } else {
      requestAnimationFrame(tampilkanSemuaDalamLayar);
    }

    if (gallerySection) {
      const rect = gallerySection.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      sinkronkanGaleriAnim(rect.top < vh * 0.85 && rect.bottom > 60);
    }

    setTimeout(tampilkanSemuaDalamLayar, SECTION_ZOOM_DELAY_MS + 350);
  };

  if (revealAktif) {
    mulaiScrollReveal();
  }

  // Scroll-Spy Navigasi Aktif
  const sectionMap = new Map();
  navButtons.forEach((btn) => {
    const key = btn.dataset.scrollTarget || btn.dataset.tabTarget;
    if (!key) return;
    const sectionEl =
      document.querySelector(`[data-scroll-section="${key}"]`) ||
      document.getElementById(`section-${key}`) ||
      document.getElementById(key);
    if (sectionEl) sectionMap.set(sectionEl, key);
  });

  const setNavAktif = (activeKey) => {
    if (!activeKey) return;
    activeNavKey = activeKey;

    navButtons.forEach((btn) => {
      const key = btn.dataset.scrollTarget || btn.dataset.tabTarget;
      const isAktif = key === activeKey;
      const label = btn.querySelector("span");

      btn.setAttribute("aria-selected", isAktif ? "true" : "false");
      if (isAktif) {
        btn.setAttribute("aria-current", "page");
        btn.classList.add("is-active");
        if (label) {
          label.classList.add("font-semibold");
          label.classList.remove("font-medium");
        }
      } else {
        btn.removeAttribute("aria-current");
        btn.classList.remove("is-active");
        if (label) {
          label.classList.remove("font-semibold");
          label.classList.add("font-medium");
        }
      }
    });
  };

  const scrollKeSection = (targetName) => {
    if (!targetName) return;
    const rawTarget =
      document.querySelector(`[data-scroll-section="${targetName}"]`) ||
      document.getElementById(`section-${targetName}`) ||
      document.getElementById(targetName);

    if (!rawTarget) return;

    // Prioritaskan kontainer section utama agar kalkulasi tengah selalu konsisten
    const targetEl =
      rawTarget.closest('main > section[data-anim="zoom-in"]') || rawTarget;

    revealAktif = true;
    document.documentElement.classList.remove("overflow-hidden");
    document.body.classList.remove("overflow-hidden");

    setNavAktif(targetName);
    scrollLockUntil = performance.now() + 1400;

    if (targetEl.matches('main > section[data-anim="zoom-in"]')) {
      aktifkanSectionLaluIsi(targetEl, 150);
    }

    const hitungFinalTop = () => {
      const bottomNav = document.querySelector(
        "nav.fixed, nav[class*='bottom']",
      );
      const navRect = bottomNav ? bottomNav.getBoundingClientRect() : null;
      const navHeight =
        navRect && navRect.height > 0 && navRect.top < window.innerHeight
          ? window.innerHeight - navRect.top
          : 0;

      const viewportTersedia = Math.max(320, window.innerHeight - navHeight);
      const scrollMarginTop =
        parseFloat(getComputedStyle(targetEl).scrollMarginTop) || 0;

      // Pakai offsetHeight (tidak terdistorsi transform scale) + fallback rect
      const elHeight =
        targetEl.offsetHeight || targetEl.getBoundingClientRect().height;
      const docTop = getDocTop(targetEl);

      const idealTop =
        elHeight >= viewportTersedia
          ? docTop - scrollMarginTop
          : docTop - (viewportTersedia - elHeight) / 2;

      const maxScroll = Math.max(
        0,
        document.documentElement.scrollHeight - window.innerHeight,
      );

      return Math.min(maxScroll, Math.max(0, Math.round(idealTop)));
    };

    const finalTop = hitungFinalTop();

    window.scrollTo({
      top: finalTop,
      behavior: "smooth",
    });

    if (scrollFallbackTimer) clearTimeout(scrollFallbackTimer);
    scrollFallbackTimer = setTimeout(() => {
      const currentY =
        window.scrollY || document.documentElement.scrollTop || 0;
      const correctedTop = hitungFinalTop();

      if (Math.abs(currentY - correctedTop) > 36) {
        window.scrollTo({ top: correctedTop, behavior: "auto" });
      }
      tampilkanSemuaDalamLayar();
    }, 650);

    if (scrollRevealTimer) clearTimeout(scrollRevealTimer);
    scrollRevealTimer = setTimeout(() => {
      const settleTop = hitungFinalTop();
      const currentY =
        window.scrollY || document.documentElement.scrollTop || 0;
      if (
        Math.abs(currentY - settleTop) > 24 &&
        performance.now() < scrollLockUntil
      ) {
        window.scrollTo({ top: settleTop, behavior: "auto" });
      }
      tampilkanSemuaDalamLayar();
      scrollLockUntil = Math.min(scrollLockUntil, performance.now() + 200);
    }, 1150);
  };

  navButtons.forEach((btn) => {
    if (btn.disabled) btn.disabled = false;
    btn.addEventListener("click", (e) => {
      if (btn.tagName === "A") e.preventDefault();
      const key = btn.dataset.scrollTarget || btn.dataset.tabTarget;
      scrollKeSection(key);
    });
  });

  scrollTriggers.forEach((trigger) => {
    if (trigger.disabled) trigger.disabled = false;
    trigger.addEventListener("click", (e) => {
      if (trigger.tagName === "A") e.preventDefault();
      const key = trigger.dataset.scrollTrigger || trigger.dataset.tabTrigger;
      scrollKeSection(key);
    });
  });

  if (sectionMap.size > 0) {
    const updateActiveFromViewport = () => {
      if (performance.now() < scrollLockUntil) return;

      const anchorY = window.innerHeight * 0.35;
      let bestKey = null;
      let bestDistance = Infinity;

      sectionMap.forEach((key, sectionEl) => {
        const rect = sectionEl.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;

        const distance = Math.abs(rect.top - anchorY);
        if (distance < bestDistance) {
          bestDistance = distance;
          bestKey = key;
        }
      });

      if (bestKey && bestKey !== activeNavKey) {
        setNavAktif(bestKey);
      }
    };

    const spyObserver = new IntersectionObserver(
      () => updateActiveFromViewport(),
      { rootMargin: "-15% 0px -35% 0px", threshold: [0, 0.25, 0.5] },
    );

    sectionMap.forEach((_, sectionEl) => spyObserver.observe(sectionEl));
    window.addEventListener("scroll", updateActiveFromViewport, {
      passive: true,
    });
  }

  // Observer khusus animasi pop-up galeri (replay saat keluar & masuk viewport)
  if (gallerySection && "IntersectionObserver" in window) {
    galleryObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.target.id !== "section-gallery") return;
          sinkronkanGaleriAnim(entry.isIntersecting);
        });
      },
      {
        root: null,
        rootMargin: "0px 0px -5% 0px",
        threshold: 0,
      },
    );
    galleryObserver.observe(gallerySection);
  }

  return { scrollKeSection, mulaiScrollReveal, paksaScrollAtasInstan };
}

export function initBukaUndangan(onSampulTerbuka) {
  const sampul = document.getElementById("section-sampul");
  const doorLeft = document.getElementById("sampul-door-left");
  const doorRight = document.getElementById("sampul-door-right");
  const centerContent = document.getElementById("sampul-center-content");
  const btnBuka = document.getElementById("btn-buka-undangan");

  if (!sampul || !btnBuka) {
    if (typeof onSampulTerbuka === "function") onSampulTerbuka();
    return;
  }

  let sudahDibuka = false;

  const resetAtas = () => {
    const htmlEl = document.documentElement;
    const prevBehavior = htmlEl.style.scrollBehavior;
    htmlEl.style.scrollBehavior = "auto";
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    htmlEl.style.scrollBehavior = prevBehavior;
  };

  btnBuka.addEventListener("click", () => {
    if (sudahDibuka) return;
    sudahDibuka = true;

    resetAtas();
    sampul.classList.add("pointer-events-none");

    if (centerContent) {
      centerContent.classList.add("scale-105", "opacity-0");
    }

    setTimeout(() => {
      doorLeft?.classList.add("-translate-x-full");
      doorRight?.classList.add("translate-x-full");
    }, 100);

    setTimeout(() => {
      resetAtas();
      if (typeof onSampulTerbuka === "function") {
        onSampulTerbuka();
      }
    }, 450);

    setTimeout(() => {
      sampul.classList.add("hidden");
    }, 950);
  });
}

async function salinTeksKeClipboard(teks) {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(teks);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = teks;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  textarea.style.pointerEvents = "none";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  textarea.setSelectionRange(0, teks.length);

  const berhasil = document.execCommand("copy");
  document.body.removeChild(textarea);

  if (!berhasil) {
    throw new Error("Perintah salin ditolak browser");
  }
}

export function initAmplopDigital() {
  const btnToggle = document.getElementById("btn-toggle-amplop");
  const wadahAmplop = document.getElementById("wadah-amplop");
  const timerTombol = new WeakMap();

  if (btnToggle && wadahAmplop) {
    btnToggle.addEventListener("click", () => {
      wadahAmplop.classList.toggle("hidden");
    });
  }

  document.addEventListener("click", async (event) => {
    const btn = event.target.closest(
      "[data-copy-text], [data-bind-copy], .btn-copy",
    );
    if (!btn) return;

    const targetId = btn.getAttribute("data-copy-target");
    const teksSalin = (
      btn.getAttribute("data-copy-text") ||
      (targetId ? document.getElementById(targetId)?.textContent : "") ||
      ""
    ).trim();

    if (!teksSalin) return;

    try {
      await salinTeksKeClipboard(teksSalin);

      if (!btn.dataset.originalText) {
        btn.dataset.originalText = btn.textContent.trim();
      }

      btn.textContent = "✓ Berhasil Disalin";
      btn.classList.add("ring-2", "ring-champagne");

      const timerLama = timerTombol.get(btn);
      if (timerLama) clearTimeout(timerLama);

      const timerBaru = setTimeout(() => {
        btn.textContent = btn.dataset.originalText;
        btn.classList.remove("ring-2", "ring-champagne");
        timerTombol.delete(btn);
      }, 2000);

      timerTombol.set(btn, timerBaru);
    } catch {
      alert("Gagal menyalin otomatis. Silakan salin manual: " + teksSalin);
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initGuestSync();
  ambilNamaTamu();
  initAmplopDigital();

  const isScrollMode =
    document.body.dataset.layout === "scroll" ||
    !document.querySelector("[data-tab-panel]");

  if (isScrollMode) {
    const scrollCtrl = initScrollBehaviour();
    initBukaUndangan(() => {
      scrollCtrl.mulaiScrollReveal();
    });
  } else {
    const navigasi = initNavigasiUndangan();
    initBukaUndangan(() => {
      navigasi?.bukaTab("home");
    });
  }
});
