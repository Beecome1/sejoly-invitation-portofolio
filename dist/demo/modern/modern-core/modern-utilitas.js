export function ambilNamaTamu() {
  const params = new URLSearchParams(window.location.search);
  const tamu = params.get("to");
  if (!tamu) return;

  const namaBersih = tamu.trim();

  // 1. Tampilkan di teks sampul (cover)
  const elTamu =
    document.getElementById("guest-name") ||
    document.getElementById("nama-tamu");
  if (elTamu) elTamu.textContent = namaBersih;

  // 2. Otomatis isi kolom input nama pada Form RSVP (mendukung berbagai variasi ID/name)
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
    // Mendukung berbagai variasi parameter umum (?to=, ?tamu=, ?kepada=, ?guest=)
    const rawName =
      params.get("to") ||
      params.get("tamu") ||
      params.get("kepada") ||
      params.get("guest");

    if (!rawName) return defaultText;

    // Ubah tanda '+' menjadi spasi, rapikan spasi ganda, dan decode karakter khusus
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

  // 1. Update tampilan "Kepada Yth" di halaman HTML
  const guestElements = document.querySelectorAll(guestSelector);
  guestElements.forEach((el) => {
    el.textContent = guestName || fallbackDisplay;
  });

  // 2. Sinkronkan ke komponen <sejoly-rsvp> (hanya jika ada nama tamu di URL)
  if (guestName) {
    const rsvpElement = document.querySelector(rsvpSelector);
    if (rsvpElement) {
      rsvpElement.setAttribute("guest-name", guestName);

      // Jika Shadow DOM <sejoly-rsvp> sudah dirender lebih dulu, langsung isi inputnya
      if (rsvpElement.shadowRoot) {
        const inputNama = rsvpElement.shadowRoot.getElementById("input-nama");
        // Pastikan tidak menimpa jika tamu sedang mengedit ucapan lama
        if (inputNama && !rsvpElement.submittedEntry) {
          inputNama.value = guestName;
        }
      }
    }
  }

  return guestName;
}

export function initNavigasiUndangan() {
  const mainViewport = document.querySelector("main");
  const sampul = document.getElementById("section-sampul");
  const panels = document.querySelectorAll("[data-tab-panel]");
  const navButtons = document.querySelectorAll("[data-tab-target]");
  const inlineTriggers = document.querySelectorAll("[data-tab-trigger]");

  if (!panels.length || !navButtons.length) return;

  const DELAY_KONTEN_MS = 1100;
  let timerKonten = null;
  let tabAktif = null; // Menyimpan nama tab yang sedang terbuka
  let bolehAnimasi = !(sampul && !sampul.classList.contains("hidden"));

  // Pastikan <main> dan elemen di dalam tab terkunci di posisi awal selama sampul tertutup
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

    // 1. Reset posisi awal <main> dan elemen di dalam tab tanpa transisi
    if (mainViewport && mainViewport.hasAttribute("data-anim")) {
      mainViewport.style.transition = "none";
      mainViewport.classList.remove("is-visible");
    }

    elemenKonten.forEach((el) => {
      el.style.transition = "none";
      el.classList.remove("is-visible");
    });

    // 2. Paksa browser menerapkan posisi awal (reflow)
    void (mainViewport || panel).offsetWidth;

    // 3. Tahap 1: Jalankan zoom-in pada <main> satu kali
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (mainViewport && mainViewport.hasAttribute("data-anim")) {
          mainViewport.style.transition = "";
          mainViewport.classList.add("is-visible");
        }

        // 4. Tahap 2: Munculkan tulisan & elemen di dalam tab secara berurutan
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

    // Abaikan jika user menekan tombol navigasi yang sedang aktif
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

    // 1. Segel lilin & teks tengah memudar cepat
    if (centerContent) {
      centerContent.classList.add("scale-105", "opacity-0");
    }

    // 2. Belah pintu kiri & kanan setelah jeda singkat 100ms
    setTimeout(() => {
      doorLeft?.classList.add("-translate-x-full");
      doorRight?.classList.add("translate-x-full");
    }, 100);

    // 3. Langsung jalankan zoom-in viewport saat celah pintu terbuka (450ms)
    setTimeout(() => {
      if (typeof onSampulTerbuka === "function") {
        onSampulTerbuka();
      }
    }, 450);

    // 4. Sembunyikan elemen sampul setelah pintu keluar layar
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

  // Fallback aman untuk WebView WhatsApp / Instagram atau pengujian IP lokal HTTP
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

  // Event delegation agar mendukung [data-copy-text], [data-bind-copy], dan .btn-copy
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
  const navigasi = initNavigasiUndangan();
  initGuestSync();
  ambilNamaTamu();
  initAmplopDigital();

  initBukaUndangan(() => {
    navigasi?.bukaTab("home");
  });
});
