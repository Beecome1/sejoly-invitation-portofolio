export function ambilNamaTamu() {
  const params = new URLSearchParams(window.location.search);
  const tamu = params.get("to");
  if (!tamu) return;

  const namaBersih = tamu.trim();

  // 1. Tampilkan di teks sampul (cover)
  const elTamu = document.getElementById("nama-tamu");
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
    guestSelector = "#nama-tamu, .nama-tamu, [data-guest-name]",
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

export function initBukaUndangan() {
  const btnBuka = document.getElementById("btn-buka-undangan");
  const sampul = document.getElementById("section-sampul");
  const html = document.documentElement;
  const body = document.body;

  if (!btnBuka || !sampul) return;

  // 1. Pastikan posisi kembali ke atas saat halaman di-refresh
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  window.scrollTo(0, 0);

  // 2. Kunci scroll total sejak awal (mengatasi tembus touch-scroll di HP)
  const kunciScroll = () => {
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.inset = "0";
    body.style.width = "100%";
    body.style.touchAction = "none";
  };

  const bukaKunciScroll = () => {
    html.style.overflow = "";
    body.style.overflow = "";
    body.style.position = "";
    body.style.inset = "";
    body.style.width = "";
    body.style.touchAction = "";
  };

  // Jalankan kunci scroll segera
  kunciScroll();

  btnBuka.addEventListener("click", () => {
    // 3. Buka kunci scroll & pastikan posisi di paling atas
    bukaKunciScroll();
    window.scrollTo(0, 0);

    // 4. Buka layar sampul dengan animasi slide ke atas
    sampul.classList.add(
      "-translate-y-full",
      "opacity-0",
      "pointer-events-none",
    );

    // 5. Jalankan audio secara aman
    try {
      const playerAudio = document.querySelector("sejoly-audio");
      if (playerAudio && typeof playerAudio.play === "function") {
        playerAudio.play();
      }
    } catch (err) {
      console.warn("Audio belum siap diputar:", err);
    }
  });
}

export function initAmplopDigital() {
  const btnToggle = document.getElementById("btn-toggle-amplop");
  const wadahAmplop = document.getElementById("wadah-amplop");
  const tombolCopy = document.querySelectorAll(".btn-copy");

  if (btnToggle && wadahAmplop) {
    btnToggle.addEventListener("click", () => {
      wadahAmplop.classList.toggle("hidden");
    });
  }

  tombolCopy.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const targetId = btn.getAttribute("data-copy-target");
      const teksNorek = document.getElementById(targetId)?.textContent.trim();
      if (!teksNorek) return;

      try {
        await navigator.clipboard.writeText(teksNorek);
        const teksAsli = btn.textContent;
        btn.textContent = "✓ Berhasil Disalin";
        btn.classList.replace("bg-gold", "bg-emerald-700");

        setTimeout(() => {
          btn.textContent = teksAsli;
          btn.classList.replace("bg-emerald-700", "bg-gold");
        }, 2000);
      } catch {
        alert("Gagal menyalin nomor rekening: " + teksNorek);
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initBukaUndangan();
  initGuestSync();
  ambilNamaTamu();
  initAmplopDigital();
});
