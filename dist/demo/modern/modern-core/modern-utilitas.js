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
  window.scrollTo(0, 0);

  const sampul = document.getElementById("section-sampul");
  const navButtons = document.querySelectorAll(
    "[data-scroll-target], [data-tab-target]",
  );
  const scrollTriggers = document.querySelectorAll(
    "[data-scroll-trigger], [data-tab-trigger]",
  );
  const animElements = document.querySelectorAll("[data-anim]");

  let revealAktif = !(sampul && !sampul.classList.contains("hidden"));

  if (!revealAktif) {
    document.documentElement.classList.add("overflow-hidden");
    document.body.classList.add("overflow-hidden");
  }

  const tampilkanSemuaDalamLayar = () => {
    if (!revealAktif) return;
    const tinggiLayar =
      window.innerHeight || document.documentElement.clientHeight;

    animElements.forEach((el) => {
      if (el.classList.contains("is-visible")) return;
      const rect = el.getBoundingClientRect();
      if (rect.top <= tinggiLayar + 40 && rect.bottom >= -40) {
        el.classList.add("is-visible");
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
    revealAktif = true;
    document.documentElement.classList.remove("overflow-hidden");
    document.body.classList.remove("overflow-hidden");

    // Kunci posisi awal tepat di atas #section-home (hindari efek smooth scroll dari <html>)
    const htmlEl = document.documentElement;
    const prevScrollBehavior = htmlEl.style.scrollBehavior;
    htmlEl.style.scrollBehavior = "auto";
    window.scrollTo(0, 0);
    document.getElementById("section-home")?.scrollIntoView({
      behavior: "instant",
      block: "start",
    });
    htmlEl.style.scrollBehavior = prevScrollBehavior;

    requestAnimationFrame(() => {
      tampilkanSemuaDalamLayar();
    });
    setTimeout(tampilkanSemuaDalamLayar, 200);
    setTimeout(tampilkanSemuaDalamLayar, 600);
  };

  if (revealAktif) {
    mulaiScrollReveal();
  }
  // ... sisa kode initScrollBehaviour tetap sama

  const scrollKeSection = (targetName) => {
    if (!targetName) return;
    const targetEl =
      document.querySelector(`[data-scroll-section="${targetName}"]`) ||
      document.getElementById(`section-${targetName}`) ||
      document.getElementById(targetName);

    if (!targetEl) return;
    targetEl.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(tampilkanSemuaDalamLayar, 450);
  };

  navButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      scrollKeSection(btn.dataset.scrollTarget || btn.dataset.tabTarget);
    });
  });

  scrollTriggers.forEach((trigger) => {
    trigger.addEventListener("click", () => {
      scrollKeSection(
        trigger.dataset.scrollTrigger || trigger.dataset.tabTrigger,
      );
    });
  });

  // Scroll-Spy Navigasi Aktif
  const sectionMap = new Map();
  navButtons.forEach((btn) => {
    const key = btn.dataset.scrollTarget || btn.dataset.tabTarget;
    if (!key) return;
    const sectionEl =
      document.querySelector(`[data-scroll-section="${key}"]`) ||
      document.getElementById(`section-${key}`);
    if (sectionEl) sectionMap.set(sectionEl, key);
  });

  if (sectionMap.size > 0) {
    const setNavAktif = (activeKey) => {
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

    const spyObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const key = sectionMap.get(entry.target);
            if (key) setNavAktif(key);
          }
        });
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0 },
    );

    sectionMap.forEach((_, sectionEl) => spyObserver.observe(sectionEl));
  }

  return { scrollKeSection, mulaiScrollReveal };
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

  btnBuka.addEventListener("click", () => {
    if (sudahDibuka) return;
    sudahDibuka = true;

    sampul.classList.add("pointer-events-none");

    if (centerContent) {
      centerContent.classList.add("scale-105", "opacity-0");
    }

    setTimeout(() => {
      doorLeft?.classList.add("-translate-x-full");
      doorRight?.classList.add("translate-x-full");
    }, 100);

    setTimeout(() => {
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
