export const DATA_UNDANGAN = {
  meta: {
    judulHalaman: "The Wedding of Nadya & Farhan — Velvet Maroon",
    audioUrl: "./assets/audio/canon violin-piano.mp3",
  },

  mempelai: {
    panggilan: "Nadya & Farhan",
    inisial: "N&F",
    salamPembuka:
      "Assalamu'alaikum Warahmatullahi Wabarakatuh. Dengan memohon rahmat dan ridho Allah SWT, kami bermaksud menyelenggarakan pernikahan putra-putri kami:",
    wanita: {
      nama: "Nadia Putri Maharani",
      orangtua: "Putri Pertama dari Bapak Hendra Wijaya & Ibu Siti Aminah",
      foto: "./assets/img/foto-mempelai-wanita.webp",
      instagram: "@nadiaputri",
      instagramUrl: "https://instagram.com",
    },
    pria: {
      nama: "Farhan Giovanni Pratama",
      orangtua: "Putra Kedua dari Bapak H. Abdullah & Ibu Hj. Khadijah",
      foto: "./assets/img/foto-mempelai-pria.webp",
      instagram: "@farhangio",
      instagramUrl: "https://instagram.com",
    },
  },
  kutipan: {
    ayat: "“Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan-pasangan dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya, dan dijadikan-Nya di antaramu rasa kasih dan sayang. Sesungguhnya pada yang demikian itu benar-benar terdapat tanda-tanda bagi kaum yang berpikir.”",
    sumber: "QS. Ar-Rum : 21",
  },
  cerita: [
    {
      waktu: "Oktober 2022 • Pertama Bertemu",
      judul: "Pertemuan Tanpa Sengaja",
      deskripsi:
        "Berawal dari diskusi singkat di sebuah kedai kopi sudut kota, percakapan sederhana tumbuh menjadi ruang pulang yang paling nyaman.",
    },
    {
      waktu: "Mei 2025 • Lamaran",
      judul: "Mengikat Janji",
      deskripsi:
        "Di hadapan kedua keluarga besar, kami memantapkan hati untuk melangkah menuju ikatan yang lebih suci dan bermakna.",
    },
    {
      waktu: "Januari 2027 • Hari Bahagia",
      judul: "Menuju Pelaminan",
      deskripsi:
        "Dengan memohon ridho Tuhan Yang Maha Esa, kami memulai babak baru kehidupan sebagai sepasang suami istri.",
    },
  ],
  acara: {
    tanggalUtama: "Sabtu, 09 Januari 2027",
    akad: {
      tanggal: "Sabtu, 09 Januari 2027",
      waktu: "Pukul 08.00 – 11.00 WIB",
    },
    resepsi: {
      waktu: "Pukul 13.00 – 17.00 WIB",
    },
    lokasi: {
      namaTempat: "Hotel Santika Premiere Slipi, Jakarta",
      alamat:
        "Jl. K.S. Tubun No.7, RT.1/RW.7, Slipi, Kec. Palmerah, Kota Jakarta Barat, DKI Jakarta 11410",
      embedUrl:
        "https://www.google.com/maps?q=Hotel+Santika+Premiere+Slipi+Jakarta&output=embed",
      linkArah:
        "https://maps.google.com/?q=Hotel+Santika+Premiere+Slipi+Jakarta",
    },
  },
  media: {
    videoUrl: "https://www.youtube.com/embed/ysz5S6PUM-U",
    videoJudul: "Prewedding Teaser",
    videoSubjudul: "Cuplikan momen menjelang hari bahagia",
    liveJudul: "Live Streaming YouTube",
    liveJadwal: "Sabtu, 09 Januari 2027 • Pukul 08.00 WIB",
    liveUrl: "https://youtube.com",
    // Foto mempelai untuk background seluruh halaman (di belakang semua kartu section)
    backgroundMempelai: "./assets/img/foto sample.jpg",
    // Background gambar khusus kontainer Love Story
    storyBackground: "./assets/img/background-galeri.webp",
  },
  galeri: [
    "./assets/img/gallery-foto/galeri-1.webp",
    "./assets/img/gallery-foto/galeri-2.webp",
    "./assets/img/gallery-foto/galeri-3.webp",
    "./assets/img/gallery-foto/galeri-4.webp",
    "./assets/img/gallery-foto/galeri-5.webp",
    "./assets/img/gallery-foto/galeri-6.webp",
    "./assets/img/gallery-foto/galeri-7.webp",
    "./assets/img/gallery-foto/galeri-8.webp",
    "./assets/img/gallery-foto/galeri-9.webp",
    "./assets/img/gallery-foto/galeri-10.webp",
    "./assets/img/gallery-foto/galeri-11.webp",
    "./assets/img/gallery-foto/galeri-12.webp",
  ],
  hadiah: {
    pengantar:
      "Doa restu Anda merupakan karunia terindah bagi kami. Namun jika memberi adalah ungkapan tanda kasih, Anda dapat memberi kado secara cashless.",
    rekening: [
      {
        bank: "Bank BCA",
        norek: "7123456789",
        atasNama: "a.n. Nadia Putri Maharani",
      },
      {
        bank: "Bank Mandiri",
        norek: "8890123456",
        atasNama: "a.n. Farhan Giovanni Pratama",
      },
    ],
    kadoFisik: {
      penerima: "Nadia & Farhan (0812-3456-7890)",
      alamat:
        "Jl. K.S. Tubun No.7, Slipi, Kec. Palmerah, Kota Jakarta Barat, DKI Jakarta 11410",
    },
  },
};

function getByPath(obj, path) {
  return path.split(".").reduce((acc, part) => acc && acc[part], obj);
}

function renderData() {
  if (DATA_UNDANGAN.meta?.judulHalaman) {
    document.title = DATA_UNDANGAN.meta.judulHalaman;
  }

  document.querySelectorAll("[data-bind]").forEach((el) => {
    const val = getByPath(DATA_UNDANGAN, el.dataset.bind);
    if (val !== undefined && val !== null) {
      el.textContent = val;
    }
  });

  document.querySelectorAll("[data-bind-src]").forEach((el) => {
    const val = getByPath(DATA_UNDANGAN, el.dataset.bindSrc);
    if (val) {
      el.src = val;
      el.setAttribute("src", val);
    }
  });

  document.querySelectorAll("[data-bind-alt]").forEach((el) => {
    const val = getByPath(DATA_UNDANGAN, el.dataset.bindAlt);
    if (val) {
      el.alt = val;
    }
  });

  document.querySelectorAll("[data-bind-href]").forEach((el) => {
    const val = getByPath(DATA_UNDANGAN, el.dataset.bindHref);
    if (val) {
      el.href = val;
    }
  });

  document.querySelectorAll("[data-bind-copy]").forEach((el) => {
    const val = getByPath(DATA_UNDANGAN, el.dataset.bindCopy);
    if (val) {
      el.setAttribute("data-copy-text", val);
    }
  });

  const mapsContainer = document.getElementById("maps-container");
  if (mapsContainer && DATA_UNDANGAN.acara?.lokasi?.embedUrl) {
    mapsContainer.innerHTML = `<iframe src="${DATA_UNDANGAN.acara.lokasi.embedUrl}" title="Peta Lokasi Acara" class="w-full h-full border-0" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>`;
  }
}

document.addEventListener("DOMContentLoaded", renderData);
