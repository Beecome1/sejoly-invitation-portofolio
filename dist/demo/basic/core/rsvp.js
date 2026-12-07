class SejolyRsvp extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    // Konfigurasi Atribut HTML
    this.isDemo = this.getAttribute("demo") === "true";
    this.clientId = this.getAttribute("client-id") || "default-client";
    this.weddingId = this.getAttribute("wedding-id") || "demo-wedding";
    this.supabaseUrl = this.getAttribute("supabase-url") || "";
    this.supabaseKey = this.getAttribute("supabase-key") || "";

    // State Komponen
    this.comments = [];
    this.currentPage = 1;
    this.itemsPerPage = 5;
    this.isEditing = false;

    // Key penyimpanan unik per klien & acara agar tidak bentrok antar undangan
    this.storageKeySubmission = `sejoly_rsvp_sub_${this.clientId}_${this.weddingId}`;
    this.storageKeyDemoData = `sejoly_rsvp_demo_${this.clientId}_${this.weddingId}`;
    this.submittedEntry = this.getSavedSubmission();
  }

  connectedCallback() {
    this.render();
    this.autoFillGuestName();
    this.initScrollAnimation();
    this.loadData();
  }

  // Mengambil data kiriman sebelumnya dari perangkat ini (jika ada)
  getSavedSubmission() {
    try {
      const raw = localStorage.getItem(this.storageKeySubmission);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  getGuestNameFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      const urlName =
        params.get("to") ||
        params.get("tamu") ||
        params.get("kepada") ||
        params.get("guest");
      if (urlName) return urlName.trim();

      const attrName = this.getAttribute("guest-name");
      if (attrName) return attrName.trim();

      const domGuest = document.querySelector(
        "#nama-tamu, .nama-tamu, [data-guest-name]",
      );
      if (
        domGuest &&
        domGuest.textContent.trim() !== "" &&
        domGuest.textContent.trim().toLowerCase() !== "tamu undangan"
      ) {
        return domGuest.textContent.trim();
      }

      return "";
    } catch {
      return "";
    }
  }

  autoFillGuestName() {
    if (!this.submittedEntry) {
      const guestName = this.getGuestNameFromUrl();
      const inputNama = this.shadowRoot.getElementById("input-nama");
      if (guestName && inputNama) {
        inputNama.value = guestName;
      }
    }
  }

  saveSubmissionLocal(entry) {
    this.submittedEntry = entry;
    localStorage.setItem(this.storageKeySubmission, JSON.stringify(entry));
  }

  // Data contoh untuk Mode Demo (7 data agar paginasi > 5 langsung aktif)
  getDemoData() {
    return [
      {
        id: "demo-1",
        nama: "Budi Santoso & Keluarga",
        status: "hadir",
        ucapan:
          "Selamat menempuh hidup baru! Semoga menjadi keluarga yang selalu diberkahi, penuh cinta, dan bahagia selamanya.",
        waktu: "2 jam yang lalu",
      },
      {
        id: "demo-2",
        nama: "Siti Rahmawati",
        status: "hadir",
        ucapan:
          "Happy wedding! Turut berbahagia untuk kalian berdua. InsyaAllah pasti hadir di acara resepsi nanti.",
        waktu: "5 jam yang lalu",
      },
      {
        id: "demo-3",
        nama: "Andi Wijaya",
        status: "tidak_hadir",
        ucapan:
          "Selamat berbahagia! Mohon maaf berhalangan hadir karena sedang dinas di luar kota. Doa terbaik menyertai kalian.",
        waktu: "1 hari yang lalu",
      },
      {
        id: "demo-4",
        nama: "Clara Tan",
        status: "hadir",
        ucapan:
          "Congrats ya! Lancar-lancar sampai hari H, see you on your big day!",
        waktu: "1 hari yang lalu",
      },
      {
        id: "demo-5",
        nama: "Rizky Pratama",
        status: "hadir",
        ucapan:
          "Selamat menikah kawan! Semoga langgeng sampai kakek nenek dan cepat diberi momongan.",
        waktu: "2 hari yang lalu",
      },
      {
        id: "demo-6",
        nama: "Dewi Lestari",
        status: "tidak_hadir",
        ucapan:
          "Maaf belum bisa hadir langsung karena jadwal bentrok. Semoga acaranya berjalan lancar dan khidmat ya.",
        waktu: "3 hari yang lalu",
      },
      {
        id: "demo-7",
        nama: "Hendrik Simanjuntak",
        status: "hadir",
        ucapan:
          "Horas! Selamat menempuh hidup baru untuk kedua mempelai. Tuhan memberkati rumah tangga kalian.",
        waktu: "4 hari yang lalu",
      },
    ];
  }

  async loadData() {
    if (this.isDemo || !this.supabaseUrl || !this.supabaseKey) {
      const savedDemo = sessionStorage.getItem(this.storageKeyDemoData);
      this.comments = savedDemo ? JSON.parse(savedDemo) : this.getDemoData();
      this.updateUI();
      return;
    }

    // Fetch data dari Supabase berdasarkan client_id dan wedding_id
    try {
      const queryParams = new URLSearchParams({
        client_id: `eq.${this.clientId}`,
        wedding_id: `eq.${this.weddingId}`,
        select: "*",
        order: "created_at.desc",
      });

      const response = await fetch(
        `${this.supabaseUrl}/rest/v1/rsvp?${queryParams.toString()}`,
        {
          headers: {
            apikey: this.supabaseKey,
            Authorization: `Bearer ${this.supabaseKey}`,
          },
        },
      );

      if (!response.ok) throw new Error("Gagal mengambil data RSVP");
      const data = await response.json();

      this.comments = data.map((item) => ({
        id: item.id,
        nama: item.nama,
        status: item.status,
        ucapan: item.ucapan,
        waktu: this.formatTimeAgo(item.created_at),
      }));

      // Sinkronisasi data lokal jika ada pembaruan dari database
      if (this.submittedEntry) {
        const foundInDb = this.comments.find(
          (c) => String(c.id) === String(this.submittedEntry.id),
        );
        if (foundInDb) {
          this.saveSubmissionLocal(foundInDb);
        }
      }

      this.updateUI();
    } catch (error) {
      console.error("Sejoly RSVP Error:", error);
      this.comments = this.getDemoData();
      this.updateUI();
    }
  }

  async handleFormSubmit(e) {
    e.preventDefault();
    const btnSubmit = this.shadowRoot.getElementById("btn-submit");
    const nama = this.shadowRoot.getElementById("input-nama").value.trim();
    const status = this.shadowRoot.getElementById("input-status").value;
    const ucapan = this.shadowRoot.getElementById("input-ucapan").value.trim();

    if (!nama || !status || !ucapan) return;

    btnSubmit.disabled = true;
    btnSubmit.textContent = this.isEditing
      ? "Menyimpan Perubahan..."
      : "Mengirim...";

    const isDemoMode = this.isDemo || !this.supabaseUrl || !this.supabaseKey;

    try {
      if (this.isEditing && this.submittedEntry) {
        // --- MODE EDIT UCAPAN ---
        const updatedEntry = {
          ...this.submittedEntry,
          nama,
          status,
          ucapan,
          waktu: "Baru saja (diedit)",
        };

        if (isDemoMode) {
          await new Promise((r) => setTimeout(r, 350));
          const idx = this.comments.findIndex(
            (c) => c.id === this.submittedEntry.id,
          );
          if (idx !== -1) this.comments[idx] = updatedEntry;
          sessionStorage.setItem(
            this.storageKeyDemoData,
            JSON.stringify(this.comments),
          );
        } else {
          const response = await fetch(
            `${this.supabaseUrl}/rest/v1/rsvp?id=eq.${this.submittedEntry.id}&client_id=eq.${this.clientId}`,
            {
              method: "PATCH",
              headers: {
                apikey: this.supabaseKey,
                Authorization: `Bearer ${this.supabaseKey}`,
                "Content-Type": "application/json",
                Prefer: "return=representation",
              },
              body: JSON.stringify({ nama, status, ucapan }),
            },
          );
          if (!response.ok) throw new Error("Gagal memperbarui ucapan");
          const idx = this.comments.findIndex(
            (c) => String(c.id) === String(this.submittedEntry.id),
          );
          if (idx !== -1) this.comments[idx] = updatedEntry;
        }

        this.saveSubmissionLocal(updatedEntry);
        this.isEditing = false;
      } else {
        // --- MODE KIRIM BARU (1X PER PERANGKAT) ---
        if (this.submittedEntry) return; // Proteksi ganda jika sudah pernah mengirim

        let savedEntry = {
          id: `local-${Date.now()}`,
          nama,
          status,
          ucapan,
          waktu: "Baru saja",
        };

        if (isDemoMode) {
          await new Promise((r) => setTimeout(r, 350));
          this.comments.unshift(savedEntry);
          sessionStorage.setItem(
            this.storageKeyDemoData,
            JSON.stringify(this.comments),
          );
        } else {
          const response = await fetch(`${this.supabaseUrl}/rest/v1/rsvp`, {
            method: "POST",
            headers: {
              apikey: this.supabaseKey,
              Authorization: `Bearer ${this.supabaseKey}`,
              "Content-Type": "application/json",
              Prefer: "return=representation",
            },
            body: JSON.stringify({
              client_id: this.clientId,
              wedding_id: this.weddingId,
              nama,
              status,
              ucapan,
            }),
          });

          if (!response.ok) throw new Error("Gagal mengirim ucapan");
          const insertedData = await response.json();
          if (insertedData && insertedData.length > 0) {
            savedEntry.id = insertedData[0].id;
          }
          this.comments.unshift(savedEntry);
        }

        this.saveSubmissionLocal(savedEntry);
      }

      this.currentPage = 1;
      this.updateUI();
    } catch (error) {
      console.error(error);
      alert(
        "Terjadi kendala saat memproses ucapan. Silakan periksa koneksi Anda dan coba lagi.",
      );
    } finally {
      btnSubmit.disabled = false;
      btnSubmit.textContent = "Kirim Ucapan";
    }
  }

  startEditing() {
    if (!this.submittedEntry) return;
    this.isEditing = true;
    this.updateUI();

    // Isi ulang form dengan data sebelumnya
    this.shadowRoot.getElementById("input-nama").value =
      this.submittedEntry.nama;
    this.shadowRoot.getElementById("input-status").value =
      this.submittedEntry.status;
    this.shadowRoot.getElementById("input-ucapan").value =
      this.submittedEntry.ucapan;
  }

  cancelEditing() {
    this.isEditing = false;
    this.updateUI();
  }

  formatTimeAgo(dateString) {
    if (!dateString) return "Baru saja";
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);

    if (diffInSeconds < 60) return "Baru saja";
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    if (diffInMinutes < 60) return `${diffInMinutes} menit yang lalu`;
    const diffInHours = Math.floor(diffInMinutes / 60);
    if (diffInHours < 24) return `${diffInHours} jam yang lalu`;
    const diffInDays = Math.floor(diffInHours / 24);
    return `${diffInDays} hari yang lalu`;
  }

  initScrollAnimation() {
    const container = this.shadowRoot.querySelector(".rsvp-wrapper");
    if (!container) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            container.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 },
    );

    observer.observe(container);
  }

  updateUI() {
    // 1. Update Statistik Kehadiran
    const totalHadir = this.comments.filter((c) => c.status === "hadir").length;
    const totalTidakHadir = this.comments.filter(
      (c) => c.status === "tidak_hadir",
    ).length;

    this.shadowRoot.getElementById("count-hadir").textContent = totalHadir;
    this.shadowRoot.getElementById("count-tidak-hadir").textContent =
      totalTidakHadir;

    // 2. Atur Tampilan Form vs Kotak Konfirmasi Terkirim
    const formEl = this.shadowRoot.getElementById("rsvp-form");
    const submittedBox = this.shadowRoot.getElementById("submitted-box");
    const btnSubmit = this.shadowRoot.getElementById("btn-submit");
    const btnCancelEdit = this.shadowRoot.getElementById("btn-cancel-edit");

    if (this.submittedEntry && !this.isEditing) {
      formEl.style.display = "none";
      submittedBox.style.display = "block";
      this.shadowRoot.getElementById("submitted-name").textContent =
        this.submittedEntry.nama;
      this.shadowRoot.getElementById("submitted-status").textContent =
        this.submittedEntry.status === "hadir" ? "Hadir" : "Tidak Hadir";
    } else {
      formEl.style.display = "flex";
      submittedBox.style.display = "none";
      btnSubmit.textContent = this.isEditing
        ? "Simpan Perubahan"
        : "Kirim Ucapan";
      btnCancelEdit.style.display = this.isEditing ? "block" : "none";
    }

    // 3. Logika Paginasi (Maksimal 5 ucapan per halaman)
    const totalPages = Math.ceil(this.comments.length / this.itemsPerPage);
    if (this.currentPage > totalPages && totalPages > 0) {
      this.currentPage = totalPages;
    }

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const currentItems = this.comments.slice(
      startIndex,
      startIndex + this.itemsPerPage,
    );

    // 4. Render Daftar Ucapan
    const listContainer = this.shadowRoot.getElementById("comment-list");
    if (currentItems.length === 0) {
      listContainer.innerHTML = `<p class="empty-state">Belum ada ucapan. Jadilah yang pertama memberikan doa & ucapan!</p>`;
    } else {
      listContainer.innerHTML = currentItems
        .map((item) => {
          const isHadir = item.status === "hadir";
          const badgeClass = isHadir ? "badge-hadir" : "badge-tidak-hadir";
          const badgeText = isHadir ? "Hadir" : "Tidak Hadir";
          const isOwn =
            this.submittedEntry &&
            String(item.id) === String(this.submittedEntry.id);

          return `
                    <div class="comment-card ${isOwn ? "is-own-card" : ""}">
                        <div class="comment-header">
                            <span class="comment-name">
                                ${this.escapeHTML(item.nama)}
                                ${isOwn ? '<span class="own-tag">(Anda)</span>' : ""}
                            </span>
                            <span class="badge ${badgeClass}">${badgeText}</span>
                        </div>
                        <p class="comment-body">${this.escapeHTML(item.ucapan)}</p>
                        <span class="comment-time">${item.waktu}</span>
                    </div>
                `;
        })
        .join("");
    }

    // 5. Kontrol Tombol Sebelumnya & Selanjutnya (Muncul jika > 5 ucapan)
    const paginationContainer = this.shadowRoot.getElementById(
      "pagination-controls",
    );
    if (this.comments.length > this.itemsPerPage) {
      paginationContainer.style.display = "flex";
      this.shadowRoot.getElementById("page-info").textContent =
        `Halaman ${this.currentPage} dari ${totalPages}`;
      this.shadowRoot.getElementById("btn-prev").disabled =
        this.currentPage === 1;
      this.shadowRoot.getElementById("btn-next").disabled =
        this.currentPage === totalPages;
    } else {
      paginationContainer.style.display = "none";
    }
  }

  escapeHTML(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  render() {
    this.shadowRoot.innerHTML = `
            <style>
                :host {
                    display: block;
                    width: 100%;
                    max-width: 540px;
                    margin: 0 auto;
                    font-family: system-ui, -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
                    box-sizing: border-box;
                }

                *, *::before, *::after {
                    box-sizing: border-box;
                }

                .rsvp-wrapper {
                    background: rgba(255, 255, 255, 0.94);
                    backdrop-filter: blur(10px);
                    -webkit-backdrop-filter: blur(10px);
                    border: 1px solid rgba(0, 0, 0, 0.08);
                    border-radius: 16px;
                    padding: 24px;
                    box-shadow: 0 10px 30px rgba(0, 0, 0, 0.06);
                    color: #2c2c2c;

                    /* Animasi Scroll */
                    opacity: 0;
                    transform: translateY(35px);
                    transition: opacity 2s cubic-bezier(0.22, 1, 0.36, 1),
                                transform 2s cubic-bezier(0.22, 1, 0.36, 1);
                }

                .rsvp-wrapper.is-visible {
                    opacity: 1;
                    transform: translateY(0);
                }

                .demo-banner {
                    display: ${this.isDemo ? "inline-block" : "none"};
                    background: #f3f4f6;
                    color: #4b5563;
                    font-size: 11px;
                    font-weight: 600;
                    padding: 4px 10px;
                    border-radius: 99px;
                    margin-bottom: 12px;
                    letter-spacing: 0.4px;
                    text-transform: uppercase;
                }

                /* Statistik Kehadiran */
                .stats-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 12px;
                    margin-bottom: 22px;
                }

                .stat-box {
                    padding: 14px 12px;
                    border-radius: 12px;
                    text-align: center;
                    transition: transform 0.2s ease;
                }

                .stat-box:hover {
                    transform: translateY(-2px);
                }

                /* Hijau Pastel & Hijau Tua untuk Hadir */
                .stat-hadir {
                    background-color: #e8f5e9;
                    color: #1b5e20;
                    border: 1px solid #c8e6c9;
                }

                /* Merah Pastel & Merah Tua untuk Tidak Hadir */
                .stat-tidak-hadir {
                    background-color: #ffebee;
                    color: #b71c1c;
                    border: 1px solid #ffcdd2;
                }

                .stat-number {
                    display: block;
                    font-size: 26px;
                    font-weight: 700;
                    line-height: 1.2;
                }

                .stat-label {
                    display: block;
                    font-size: 13px;
                    font-weight: 600;
                    margin-top: 2px;
                }

                /* Kotak Konfirmasi Sudah Mengirim (1x Perangkat) */
                .submitted-box {
                    display: none;
                    background: #f8fafc;
                    border: 1px solid #e2e8f0;
                    border-radius: 12px;
                    padding: 16px;
                    margin-bottom: 24px;
                    text-align: center;
                }

                .submitted-title {
                    font-size: 14px;
                    font-weight: 700;
                    color: #1e293b;
                    margin: 0 0 4px 0;
                }

                .submitted-desc {
                    font-size: 13px;
                    color: #475569;
                    margin: 0 0 12px 0;
                    line-height: 1.45;
                }

                .btn-edit {
                    display: inline-flex;
                    align-items: center;
                    gap: 6px;
                    padding: 8px 16px;
                    border-radius: 8px;
                    border: 1px solid #cbd5e1;
                    background: #ffffff;
                    color: #334155;
                    font-size: 13px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .btn-edit:hover {
                    background: #f1f5f9;
                    border-color: #94a3b8;
                }

                /* Form RSVP */
                .rsvp-form {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                    margin-bottom: 24px;
                }

                .form-control {
                    width: 100%;
                    padding: 11px 14px;
                    border-radius: 10px;
                    border: 1px solid #d1d5db;
                    background-color: #ffffff;
                    color: #1f2937;
                    font-size: 14px;
                    font-family: inherit;
                    transition: border-color 0.2s, box-shadow 0.2s;
                }

                .form-control:focus {
                    outline: none;
                    border-color: #4b5563;
                    box-shadow: 0 0 0 3px rgba(75, 85, 99, 0.12);
                }

                textarea.form-control {
                    resize: vertical;
                    min-height: 85px;
                }

                .form-actions {
                    display: flex;
                    gap: 10px;
                }

                .btn-submit {
                    flex: 1;
                    padding: 12px;
                    border: none;
                    border-radius: 10px;
                    background-color: #2d3134;
                    color: #ffffff;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: background-color 0.2s, transform 0.1s;
                }

                .btn-submit:hover {
                    background-color: #1a1d1f;
                }

                .btn-submit:disabled {
                    opacity: 0.6;
                    cursor: not-allowed;
                }

                .btn-cancel {
                    display: none;
                    padding: 12px 16px;
                    border: 1px solid #d1d5db;
                    border-radius: 10px;
                    background-color: #ffffff;
                    color: #4b5563;
                    font-size: 14px;
                    font-weight: 600;
                    cursor: pointer;
                }

                .btn-cancel:hover {
                    background-color: #f3f4f6;
                }

                /* Daftar Komentar */
                .divider {
                    height: 1px;
                    background: rgba(0, 0, 0, 0.08);
                    margin: 0 0 18px 0;
                    border: none;
                }

                .comment-list {
                    display: flex;
                    flex-direction: column;
                    gap: 12px;
                }

                .comment-card {
                    background: #fafafa;
                    border: 1px solid rgba(0, 0, 0, 0.06);
                    border-radius: 12px;
                    padding: 14px;
                    animation: fadeInCard 0.35s ease;
                }

                .comment-card.is-own-card {
                    background: #ffffff;
                    border-color: rgba(0, 0, 0, 0.16);
                }

                @keyframes fadeInCard {
                    from { opacity: 0; transform: translateY(6px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .comment-header {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 8px;
                    margin-bottom: 6px;
                }

                .comment-name {
                    font-weight: 700;
                    font-size: 14px;
                    color: #1f2937;
                }

                .own-tag {
                    font-weight: 500;
                    font-size: 12px;
                    color: #6b7280;
                    margin-left: 4px;
                }

                .badge {
                    font-size: 11px;
                    font-weight: 600;
                    padding: 3px 9px;
                    border-radius: 99px;
                    white-space: nowrap;
                }

                .badge-hadir {
                    background-color: #e8f5e9;
                    color: #1b5e20;
                }

                .badge-tidak-hadir {
                    background-color: #ffebee;
                    color: #b71c1c;
                }

                .comment-body {
                    margin: 0 0 8px 0;
                    font-size: 13.5px;
                    line-height: 1.5;
                    color: #374151;
                    word-break: break-word;
                }

                .comment-time {
                    display: block;
                    font-size: 11.5px;
                    color: #6b7280;
                }

                .empty-state {
                    text-align: center;
                    font-size: 13.5px;
                    color: #6b7280;
                    padding: 20px 0;
                }

                /* Paginasi */
                .pagination {
                    display: none;
                    justify-content: space-between;
                    align-items: center;
                    margin-top: 18px;
                    padding-top: 14px;
                    border-top: 1px solid rgba(0, 0, 0, 0.07);
                }

                .btn-page {
                    padding: 7px 14px;
                    border-radius: 8px;
                    border: 1px solid #d1d5db;
                    background: #ffffff;
                    color: #374151;
                    font-size: 13px;
                    font-weight: 500;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .btn-page:hover:not(:disabled) {
                    background: #f3f4f6;
                    border-color: #9ca3af;
                }

                .btn-page:disabled {
                    opacity: 0.45;
                    cursor: not-allowed;
                }

                .page-info {
                    font-size: 12.5px;
                    color: #4b5563;
                    font-weight: 500;
                }
            </style>

            <div class="rsvp-wrapper">
                <span class="demo-banner">Mode Demo</span>

                <!-- Statistik Kehadiran -->
                <div class="stats-grid">
                    <div class="stat-box stat-hadir">
                        <span class="stat-number" id="count-hadir">0</span>
                        <span class="stat-label">Hadir</span>
                    </div>
                    <div class="stat-box stat-tidak-hadir">
                        <span class="stat-number" id="count-tidak-hadir">0</span>
                        <span class="stat-label">Tidak Hadir</span>
                    </div>
                </div>

                <!-- Notifikasi Jika Perangkat Sudah Pernah Mengirim -->
                <div class="submitted-box" id="submitted-box">
                    <p class="submitted-title">Konfirmasi Kehadiran Terkirim</p>
                    <p class="submitted-desc">
                        Terima kasih, <strong id="submitted-name"></strong>. Status Anda tercatat sebagai <strong id="submitted-status"></strong>.
                    </p>
                    <button type="button" class="btn-edit" id="btn-edit-entry">✎ Edit Ucapan Saya</button>
                </div>

                <!-- Form RSVP & Ucapan -->
                <form class="rsvp-form" id="rsvp-form">
                    <input type="text" id="input-nama" class="form-control" placeholder="Nama Lengkap Anda" required maxlength="60">
                    <select id="input-status" class="form-control" required>
                    <option value="" disabled selected>-- Pilih Konfirmasi Kehadiran --</option>
                        <option value="hadir">Konfirmasi: Hadir</option>
                        <option value="tidak_hadir">Konfirmasi: Tidak Hadir</option>
                    </select>
                    <textarea id="input-ucapan" class="form-control" placeholder="Tuliskan ucapan & doa restu untuk kedua mempelai..." required maxlength="350"></textarea>
                    <div class="form-actions">
                        <button type="submit" id="btn-submit" class="btn-submit">Kirim Ucapan</button>
                        <button type="button" id="btn-cancel-edit" class="btn-cancel">Batal</button>
                    </div>
                </form>

                <hr class="divider">

                <!-- Daftar Ucapan -->
                <div class="comment-list" id="comment-list"></div>

                <!-- Navigasi Halaman (Muncul jika > 5 ucapan) -->
                <div class="pagination" id="pagination-controls">
                    <button type="button" class="btn-page" id="btn-prev">← Sebelumnya</button>
                    <span class="page-info" id="page-info">Halaman 1 dari 1</span>
                    <button type="button" class="btn-page" id="btn-next">Selanjutnya →</button>
                </div>
            </div>
        `;

    // Event Listeners
    this.shadowRoot
      .getElementById("rsvp-form")
      .addEventListener("submit", (e) => this.handleFormSubmit(e));
    this.shadowRoot
      .getElementById("btn-edit-entry")
      .addEventListener("click", () => this.startEditing());
    this.shadowRoot
      .getElementById("btn-cancel-edit")
      .addEventListener("click", () => this.cancelEditing());

    this.shadowRoot.getElementById("btn-prev").addEventListener("click", () => {
      if (this.currentPage > 1) {
        this.currentPage--;
        this.updateUI();
      }
    });

    this.shadowRoot.getElementById("btn-next").addEventListener("click", () => {
      const totalPages = Math.ceil(this.comments.length / this.itemsPerPage);
      if (this.currentPage < totalPages) {
        this.currentPage++;
        this.updateUI();
      }
    });
  }
}

customElements.define("sejoly-rsvp", SejolyRsvp);
