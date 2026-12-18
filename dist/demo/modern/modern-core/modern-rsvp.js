class SejolyRsvp extends HTMLElement {
  static get observedAttributes() {
    return ["guest-name", "demo", "theme"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });

    const globalCfg = window.DATA_UNDANGAN?.rsvp || {};

    // Konfigurasi Atribut HTML
    this.isDemo =
      this.getAttribute("demo") === "true" || Boolean(globalCfg.demo);
    this.clientId =
      this.getAttribute("client-id") || globalCfg.clientId || "default-client";
    this.weddingId =
      this.getAttribute("wedding-id") || globalCfg.weddingId || "demo-wedding";
    this.supabaseUrl =
      this.getAttribute("supabase-url") || globalCfg.supabaseUrl || "";
    this.supabaseKey =
      this.getAttribute("supabase-key") || globalCfg.supabaseKey || "";

    // State Komponen
    this.comments = [];
    this.currentPage = 1;
    this.itemsPerPage = 2; // Disesuaikan otomatis berdasarkan sisa tinggi kontainer
    this.isEditing = false;

    // Key penyimpanan unik per klien & acara
    this.storageKeySubmission = `sejoly_rsvp_sub_${this.clientId}_${this.weddingId}`;
    this.storageKeyDemoData = `sejoly_rsvp_demo_${this.clientId}_${this.weddingId}`;
    this.submittedEntry = this.getSavedSubmission();
  }

  get isVelvetMaroon() {
    return this.getAttribute("theme") === "velvet-maroon";
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (oldValue === newValue || !this.shadowRoot) return;

    if (name === "guest-name" && newValue && !this.submittedEntry) {
      const inputNama = this.shadowRoot.getElementById("input-nama");
      if (inputNama) inputNama.value = newValue.trim();
    }

    if (name === "demo") {
      this.isDemo = newValue === "true";
      const banner = this.shadowRoot.querySelector(".demo-banner-wrap");
      if (banner) {
        banner.style.display = this.isDemo ? "block" : "none";
      }
    }

    if (name === "theme") {
      this.setupAutoFitPagination();
      this.updateUI();
    }
  }

  connectedCallback() {
    this.render();
    this.autoFillGuestName();
    this.setupAutoFitPagination();
    this.loadData();
  }

  disconnectedCallback() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
    }
  }

  // Hitung otomatis jumlah komentar yang muat di kontainer agar tidak terjadi scroll (Khusus Modern Sage)
  setupAutoFitPagination() {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }

    // Pada tema Velvet Maroon, gunakan mode scroll tanpa auto-fit paginasi
    if (this.isVelvetMaroon) return;

    const listContainer = this.shadowRoot.getElementById("comment-list");
    if (!listContainer) return;

    const recalculateFit = () => {
      if (this.isVelvetMaroon) return;
      const availableHeight = listContainer.clientHeight;
      if (availableHeight <= 0) return;

      // Estimasi tinggi rata-rata 1 kartu komentar (~66px + 6px gap)
      const estimatedCardHeight = 72;
      const maxFit = Math.max(
        1,
        Math.min(6, Math.floor((availableHeight + 6) / estimatedCardHeight)),
      );

      if (maxFit !== this.itemsPerPage) {
        this.itemsPerPage = maxFit;
        this.updateUI();
      }
    };

    this.resizeObserver = new ResizeObserver(() => {
      requestAnimationFrame(recalculateFit);
    });
    this.resizeObserver.observe(listContainer);
  }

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
      if (urlName) {
        return decodeURIComponent(urlName.replace(/\+/g, " "))
          .replace(/\s+/g, " ")
          .trim();
      }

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
          "Selamat menempuh hidup baru untuk kedua mempelai. Tuhan memberkati rumah tangga kalian.",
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
    btnSubmit.textContent = this.isEditing ? "Menyimpan..." : "Mengirim...";

    const isDemoMode = this.isDemo || !this.supabaseUrl || !this.supabaseKey;

    try {
      if (this.isEditing && this.submittedEntry) {
        const updatedEntry = {
          ...this.submittedEntry,
          nama,
          status,
          ucapan,
          waktu: "Baru saja (diedit)",
        };

        if (isDemoMode) {
          await new Promise((r) => setTimeout(r, 250));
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
        if (this.submittedEntry) return;

        let savedEntry = {
          id: `local-${Date.now()}`,
          nama,
          status,
          ucapan,
          waktu: "Baru saja",
        };

        if (isDemoMode) {
          await new Promise((r) => setTimeout(r, 250));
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

  updateUI() {
    const isMaroonMode = this.isVelvetMaroon;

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

    // 3. Logika Paginasi (Khusus Modern Sage) vs Mode Scroll Penuh (Velvet Maroon)
    const totalPages = Math.max(
      1,
      Math.ceil(this.comments.length / this.itemsPerPage),
    );
    if (this.currentPage > totalPages) {
      this.currentPage = totalPages;
    }

    const startIndex = (this.currentPage - 1) * this.itemsPerPage;
    const currentItems = isMaroonMode
      ? this.comments
      : this.comments.slice(startIndex, startIndex + this.itemsPerPage);

    // 4. Render Daftar Ucapan
    const listContainer = this.shadowRoot.getElementById("comment-list");
    if (currentItems.length === 0) {
      listContainer.innerHTML = `<p class="empty-state">Belum ada ucapan. Jadilah yang pertama memberikan doa &amp; ucapan!</p>`;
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
            <div class="comment-card ${isOwn ? "is-own-card" : ""}" title="${this.escapeHTML(item.ucapan)}">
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

    // 5. Proteksi Anti-Overflow (Hanya dijalankan pada tema Modern Sage)
    if (
      !isMaroonMode &&
      listContainer.clientHeight > 0 &&
      listContainer.scrollHeight > listContainer.clientHeight + 1 &&
      this.itemsPerPage > 1
    ) {
      this.itemsPerPage -= 1;
      this.updateUI();
      return;
    }

    // 6. Tampilkan Navigasi Sebelumnya & Selanjutnya (Hanya pada tema Modern Sage)
    const paginationContainer = this.shadowRoot.getElementById(
      "pagination-controls",
    );
    if (!isMaroonMode && this.comments.length > this.itemsPerPage) {
      paginationContainer.style.display = "flex";
      this.shadowRoot.getElementById("page-info").textContent =
        `Hal ${this.currentPage} dari ${totalPages}`;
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
        /* =========================================================
           1. GAYA BAWAAN MODERN SAGE (TIDAK DIUBAH SEDIKITPUN)
           ========================================================= */
        :host {
          display: flex;
          flex-direction: column;
          width: 100%;
          height: 100%;
          min-height: 0;
          overflow: hidden;
          font-family: inherit;
          color: #263329;
          box-sizing: border-box;
        }

        *, *::before, *::after {
          box-sizing: border-box;
        }

        /* Kontainer Utama Terkunci Penuh Tanpa Scroll */
        .rsvp-wrapper {
          display: flex;
          flex-direction: column;
          width: 100%;
          height: 100%;
          min-height: 0;
          overflow: hidden;
          background: transparent;
        }

        .top-fixed-area {
          flex-shrink: 0;
        }

        .demo-banner-wrap {
          text-align: center;
          margin-bottom: 6px;
          display: ${this.isDemo ? "block" : "none"};
        }

        .demo-banner {
          display: inline-flex;
          align-items: center;
          background: #f3f6f4;
          border: 1px solid #d5e0d7;
          color: #b08d57;
          font-size: 9px;
          font-weight: 700;
          padding: 2px 9px;
          border-radius: 99px;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }

        /* Statistik Kehadiran Ringkas */
        .stats-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-bottom: 8px;
        }

        .stat-box {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          padding: 6px 10px;
          border-radius: 12px;
        }

        .stat-hadir {
          background-color: #eef4ef;
          color: #2c4432;
          border: 1px solid #cddbd0;
        }

        .stat-tidak-hadir {
          background-color: #faf0ef;
          color: #8b3a35;
          border: 1px solid #ebd0cd;
        }

        .stat-number {
          font-family: Georgia, 'Times New Roman', serif;
          font-size: 16px;
          font-weight: 700;
          line-height: 1;
        }

        .stat-label {
          font-size: 11px;
          font-weight: 600;
          line-height: 1;
        }

        /* Kotak Konfirmasi Sudah Mengirim */
        .submitted-box {
          display: none;
          background: #f5f8f5;
          border: 1px solid #d5e0d7;
          border-radius: 12px;
          padding: 10px 12px;
          margin-bottom: 8px;
          text-align: center;
        }

        .submitted-title {
          font-size: 12px;
          font-weight: 700;
          color: #263329;
          margin: 0 0 2px 0;
        }

        .submitted-desc {
          font-size: 11px;
          color: #4d5f51;
          margin: 0 0 7px 0;
          line-height: 1.35;
        }

        .btn-edit {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 5px 12px;
          border-radius: 8px;
          border: 1px solid #c5d3c8;
          background: #ffffff;
          color: #36493b;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-edit:hover {
          background: #eef4ef;
        }

        /* Form RSVP Padat Tanpa Scroll */
        .rsvp-form {
          display: flex;
          flex-direction: column;
          gap: 7px;
          margin-bottom: 8px;
        }

        .form-row-2 {
          display: grid;
          grid-template-columns: 1.15fr 0.85fr;
          gap: 7px;
        }

        .form-control {
          width: 100%;
          padding: 7px 10px;
          border-radius: 10px;
          border: 1px solid #d3ddd5;
          background-color: #fbfdfb;
          color: #263329;
          font-size: 12px;
          font-family: inherit;
          transition: border-color 0.2s, background-color 0.2s;
        }

        .form-control::placeholder {
          color: #7c8d80;
        }

        .form-control:focus {
          outline: none;
          background-color: #ffffff;
          border-color: #5c7361;
        }

        textarea.form-control {
          resize: none;
          height: 52px;
          line-height: 1.35;
        }

        .form-actions {
          display: flex;
          gap: 7px;
        }

        .btn-submit {
          flex: 1;
          padding: 8px 12px;
          border: none;
          border-radius: 10px;
          background-color: #475d4c;
          color: #ffffff;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          transition: background-color 0.2s;
        }

        .btn-submit:hover {
          background-color: #37493b;
        }

        .btn-submit:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .btn-cancel {
          display: none;
          padding: 8px 12px;
          border: 1px solid #d3ddd5;
          border-radius: 10px;
          background-color: #ffffff;
          color: #4d5f51;
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
        }

        /* Pembatas */
        .divider {
          flex-shrink: 0;
          height: 1px;
          background: #e3ebe5;
          margin: 0 0 8px 0;
          border: none;
        }

        /* Area Daftar Komentar Mengisi Sisa Ruang Tanpa Overflow */
        .comments-section {
          flex: 1;
          min-height: 0;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .comment-list {
          flex: 1;
          min-height: 0;
          display: flex;
          flex-direction: column;
          gap: 6px;
          overflow: hidden;
        }

        .comment-card {
          flex-shrink: 0;
          background: #f7faf7;
          border: 1px solid #e1e9e3;
          border-radius: 11px;
          padding: 7px 10px;
          animation: fadeInCard 0.25s ease;
        }

        .comment-card.is-own-card {
          background: #ffffff;
          border-color: #b08d57;
        }

        @keyframes fadeInCard {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .comment-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 6px;
          margin-bottom: 2px;
        }

        .comment-name {
          font-weight: 700;
          font-size: 11.5px;
          color: #263329;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        .own-tag {
          font-weight: 600;
          font-size: 10.5px;
          color: #b08d57;
          margin-left: 3px;
        }

        .badge {
          font-size: 9.5px;
          font-weight: 600;
          padding: 1.5px 7px;
          border-radius: 99px;
          white-space: nowrap;
          flex-shrink: 0;
        }

        .badge-hadir {
          background-color: #e6f0e8;
          color: #2c4432;
        }

        .badge-tidak-hadir {
          background-color: #f9eae9;
          color: #8b3a35;
        }

        .comment-body {
          margin: 0 0 2px 0;
          font-size: 11px;
          line-height: 1.35;
          color: #3f5043;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        .comment-time {
          display: block;
          font-size: 9.5px;
          color: #7c8d80;
        }

        .empty-state {
          text-align: center;
          font-size: 11.5px;
          color: #6b7d6f;
          margin: auto 0;
        }

        /* Tab Sebelumnya & Selanjutnya di Bagian Bawah Komentar */
        .pagination {
          flex-shrink: 0;
          display: none;
          justify-content: space-between;
          align-items: center;
          margin-top: 7px;
          padding-top: 6px;
          border-top: 1px solid #e3ebe5;
        }

        .btn-page {
          padding: 4px 10px;
          border-radius: 8px;
          border: 1px solid #d3ddd5;
          background: #ffffff;
          color: #37493b;
          font-size: 11px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .btn-page:hover:not(:disabled) {
          background: #eef4ef;
          border-color: #9db2a2;
        }

        .btn-page:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        .page-info {
          font-size: 11px;
          color: #556658;
          font-weight: 500;
        }

        /* =========================================================
           2. ADAPTASI KHUSUS TEMA VELVET MAROON (MODE SCROLL & ORGANIK)
           ========================================================= */
        :host([theme="velvet-maroon"]) {
          height: auto;
          overflow: visible;
          font-family: "Manrope", system-ui, sans-serif;
          color: #2e0912;
        }

        :host([theme="velvet-maroon"]) .rsvp-wrapper,
        :host([theme="velvet-maroon"]) .comments-section {
          height: auto;
          overflow: visible;
        }

        :host([theme="velvet-maroon"]) .demo-banner {
          background: #faeaed;
          border-color: #f3d2d8;
          color: #96344a;
        }

        :host([theme="velvet-maroon"]) .stats-grid {
          gap: 12px;
          margin-bottom: 14px;
        }

        :host([theme="velvet-maroon"]) .stat-box {
          padding: 10px 14px;
          border-radius: 2rem 0.85rem 2rem 0.85rem;
        }

        :host([theme="velvet-maroon"]) .stat-hadir {
          background-color: #faeaed;
          color: #4d1321;
          border-color: #e6aeb9;
        }

        :host([theme="velvet-maroon"]) .stat-tidak-hadir {
          background-color: #fdf6f7;
          color: #7a2337;
          border-color: #f3d2d8;
        }

        :host([theme="velvet-maroon"]) .stat-number {
          font-family: "Lora", Georgia, serif;
          font-size: 20px;
        }

        :host([theme="velvet-maroon"]) .stat-label {
          font-size: 12px;
        }

        :host([theme="velvet-maroon"]) .submitted-box {
          background: #fdf6f7;
          border-color: #e6aeb9;
          border-radius: 2rem 0.85rem 2rem 0.85rem;
          padding: 14px 18px;
          margin-bottom: 14px;
        }

        :host([theme="velvet-maroon"]) .submitted-title {
          font-family: "Lora", Georgia, serif;
          font-size: 14px;
          color: #2e0912;
        }

        :host([theme="velvet-maroon"]) .submitted-desc {
          font-size: 12px;
          color: #631b2c;
        }

        :host([theme="velvet-maroon"]) .btn-edit {
          border-radius: 9999px;
          border-color: #e6aeb9;
          color: #631b2c;
          padding: 6px 16px;
        }

        :host([theme="velvet-maroon"]) .btn-edit:hover {
          background: #faeaed;
        }

        :host([theme="velvet-maroon"]) .rsvp-form {
          gap: 11px;
          margin-bottom: 14px;
        }

        :host([theme="velvet-maroon"]) .form-row-2 {
          gap: 10px;
        }

        :host([theme="velvet-maroon"]) .form-control {
          padding: 11px 16px;
          border-radius: 9999px;
          border-color: #e6aeb9;
          background-color: #fdf6f7;
          color: #2e0912;
          font-size: 13px;
        }

        :host([theme="velvet-maroon"]) .form-control::placeholder {
          color: #96344a;
          opacity: 0.7;
        }

        :host([theme="velvet-maroon"]) .form-control:focus {
          background-color: #ffffff;
          border-color: #96344a;
          box-shadow: 0 0 0 3px rgba(150, 52, 74, 0.14);
        }

        :host([theme="velvet-maroon"]) textarea.form-control {
          border-radius: 1.75rem 0.85rem 1.75rem 0.85rem;
          height: 82px;
          padding: 12px 16px;
          line-height: 1.5;
        }

        :host([theme="velvet-maroon"]) .btn-submit {
          padding: 12px 18px;
          border-radius: 9999px;
          background-color: #631b2c;
          font-size: 13px;
        }

        :host([theme="velvet-maroon"]) .btn-submit:hover {
          background-color: #4d1321;
        }

        :host([theme="velvet-maroon"]) .btn-cancel {
          padding: 12px 18px;
          border-radius: 9999px;
          border-color: #e6aeb9;
          color: #631b2c;
          font-size: 13px;
        }

        :host([theme="velvet-maroon"]) .divider {
          background: #f3d2d8;
          margin: 4px 0 14px 0;
        }

        /* Daftar komentar menjadi mode scroll yang luas di Velvet Maroon */
        :host([theme="velvet-maroon"]) .comment-list {
          flex: none;
          max-height: 26rem;
          overflow-y: auto;
          padding-right: 4px;
          gap: 10px;
          scrollbar-width: thin;
          scrollbar-color: #d17d8e #fdf6f7;
        }

        :host([theme="velvet-maroon"]) .comment-list::-webkit-scrollbar {
          width: 5px;
        }

        :host([theme="velvet-maroon"]) .comment-list::-webkit-scrollbar-track {
          background: #fdf6f7;
          border-radius: 9999px;
        }

        :host([theme="velvet-maroon"]) .comment-list::-webkit-scrollbar-thumb {
          background: #d17d8e;
          border-radius: 9999px;
        }

        :host([theme="velvet-maroon"]) .comment-card {
          background: #fdf6f7;
          border-color: #f3d2d8;
          border-radius: 2rem 0.85rem 2rem 0.85rem;
          padding: 13px 18px;
        }

        :host([theme="velvet-maroon"]) .comment-card.is-own-card {
          background: #ffffff;
          border-color: #96344a;
        }

        :host([theme="velvet-maroon"]) .comment-name {
          font-family: "Lora", Georgia, serif;
          font-size: 13.5px;
          color: #2e0912;
        }

        :host([theme="velvet-maroon"]) .own-tag {
          color: #96344a;
        }

        :host([theme="velvet-maroon"]) .badge {
          font-size: 10.5px;
          padding: 2.5px 10px;
        }

      :host([theme="velvet-maroon"]) .badge-hadir {
  background-color: #dcfce7;
  color: #166534;
  border: 1px solid #bbf7d0;
}

:host([theme="velvet-maroon"]) .badge-tidak-hadir {
  background-color: #fee2e2;
  color: #991b1b;
  border: 1px solid #fecaca;
}

        :host([theme="velvet-maroon"]) .comment-body {
          margin: 5px 0 4px 0;
          font-size: 12.5px;
          line-height: 1.55;
          color: #4d1321;
          display: block;
          -webkit-line-clamp: unset;
          overflow: visible;
        }

        :host([theme="velvet-maroon"]) .comment-time {
          font-size: 10.5px;
          color: #96344a;
        }

        :host([theme="velvet-maroon"]) .empty-state {
          color: #7a2337;
          padding: 20px 0;
        }

        :host([theme="velvet-maroon"]) .pagination {
          display: none !important;
        }
      </style>

      <div class="rsvp-wrapper">
        <div class="top-fixed-area">
          <div class="demo-banner-wrap">
            <span class="demo-banner">Mode Demo</span>
          </div>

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

          <!-- Notifikasi Jika Sudah Pernah Mengirim -->
          <div class="submitted-box" id="submitted-box">
            <p class="submitted-title">Konfirmasi Kehadiran Terkirim</p>
            <p class="submitted-desc">
              Terima kasih, <strong id="submitted-name"></strong> (<strong id="submitted-status"></strong>).
            </p>
            <button type="button" class="btn-edit" id="btn-edit-entry">✎ Edit Ucapan</button>
          </div>

          <!-- Form RSVP Ringkas (Nama & Status Sejajar 1 Baris) -->
          <form class="rsvp-form" id="rsvp-form">
            <div class="form-row-2">
              <input type="text" id="input-nama" class="form-control" placeholder="Nama Lengkap" required maxlength="60">
              <select id="input-status" class="form-control" required>
                <option value="" disabled selected>Pilih Kehadiran</option>
                <option value="hadir">Hadir</option>
                <option value="tidak_hadir">Tidak Hadir</option>
              </select>
            </div>
            <textarea id="input-ucapan" class="form-control" placeholder="Tuliskan ucapan &amp; doa restu..." required maxlength="350"></textarea>
            <div class="form-actions">
              <button type="submit" id="btn-submit" class="btn-submit">Kirim Ucapan</button>
              <button type="button" id="btn-cancel-edit" class="btn-cancel">Batal</button>
            </div>
          </form>
        </div>

        <hr class="divider">

        <!-- Area Daftar Ucapan + Navigasi Sebelumnya / Selanjutnya -->
        <div class="comments-section">
          <div class="comment-list" id="comment-list"></div>

          <div class="pagination" id="pagination-controls">
            <button type="button" class="btn-page" id="btn-prev">← Sebelumnya</button>
            <span class="page-info" id="page-info">Hal 1 dari 1</span>
            <button type="button" class="btn-page" id="btn-next">Selanjutnya →</button>
          </div>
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
