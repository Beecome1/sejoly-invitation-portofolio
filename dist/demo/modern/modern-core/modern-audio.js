class SejolyAudio extends HTMLElement {
  static get observedAttributes() {
    return ["src", "icon-play", "icon-pause", "floating"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.isPlaying = false;
    this._boundOpenCover = null;
    this._boundNavToggle = null;
  }

  // Menghubungkan el.src = "..." (dari data-bind-src) ke atribut HTML src
  get src() {
    return this.getAttribute("src") || this.audio?.getAttribute("src") || "";
  }

  set src(value) {
    if (value) {
      this.setAttribute("src", value);
    }
  }

  connectedCallback() {
    const configSrc = this.getAttribute("src") || "";

    const fallbackIcon = this.getAttribute("icon") || "./assets/icon-pause.png";
    this.iconPause = this.getAttribute("icon-pause") || fallbackIcon;
    this.iconPlay = this.getAttribute("icon-play") || "./assets/icon-play.png";

    this.shadowRoot.innerHTML = `
      <style>
        /* Default tersembunyi karena kontrol menyatu di tombol #btn-audio pada <nav> */
        :host {
          display: none;
        }
        /* Aktifkan hanya jika atribut floating="true" dipasang secara eksplisit */
        :host([floating="true"].visible) {
          position: fixed;
          bottom: 84px;
          right: 16px;
          z-index: 40;
          display: block;
        }
        button {
          width: 34px;
          height: 34px;
          padding: 4px;
          border-radius: 9999px;
          border: 1px solid var(--audio-border, #cbd5c0);
          background: var(--audio-bg, rgba(255, 255, 255, 0.92));
          backdrop-filter: blur(6px);
          box-shadow: 0 8px 16px -4px rgba(38, 51, 41, 0.16);
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          transition: transform 0.2s ease, opacity 0.3s ease;
          -webkit-tap-highlight-color: transparent;
        }
        button:hover {
          transform: scale(1.06);
        }
        img {
          width: 100%;
          height: 100%;
          border-radius: 9999px;
          object-fit: cover;
          animation: spin-slow 8s linear infinite;
        }
        img.paused {
          animation-play-state: paused;
        }
        @keyframes spin-slow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      </style>

      <audio id="bg-music" loop preload="metadata"></audio>

      <button id="btn-toggle" type="button" aria-label="Kontrol Musik Latar">
        <img id="icon-disc" src="${this.iconPause}" alt="Kontrol Musik" />
      </button>
    `;

    this.audio = this.shadowRoot.getElementById("bg-music");
    this.btnToggle = this.shadowRoot.getElementById("btn-toggle");
    this.iconDisc = this.shadowRoot.getElementById("icon-disc");

    if (configSrc) {
      this.audio.setAttribute("src", configSrc);
    }

    this.btnToggle.addEventListener("click", () => this.toggle());

    // Hubungkan ke tombol #btn-audio pada navigasi bawah & #btn-buka-undangan pada sampul
    this.bindExternalControls();
    if (document.readyState === "loading") {
      document.addEventListener(
        "DOMContentLoaded",
        () => this.bindExternalControls(),
        { once: true },
      );
    }

    // Set tampilan awal tombol navigasi dalam keadaan mati/siap putar
    this.syncNavButtonUI(false);

    // Otomatis jeda musik jika tamu berpindah tab / meminimalkan browser HP
    this._onVisibilityChange = () => {
      if (document.hidden && this.isPlaying) {
        this.pause();
      }
    };
    document.addEventListener("visibilitychange", this._onVisibilityChange);
  }

  disconnectedCallback() {
    this.pause();
    document.removeEventListener("visibilitychange", this._onVisibilityChange);

    if (this._navAudioBtn && this._boundNavToggle) {
      this._navAudioBtn.removeEventListener("click", this._boundNavToggle);
    }
    if (this._openCoverBtn && this._boundOpenCover) {
      this._openCoverBtn.removeEventListener("click", this._boundOpenCover);
    }
  }

  bindExternalControls() {
    // 1. Sinkronisasi klik tombol #btn-audio di bilah navigasi bawah
    const navAudioBtn = document.getElementById("btn-audio");
    if (navAudioBtn && navAudioBtn !== this._navAudioBtn) {
      this._navAudioBtn = navAudioBtn;
      this._boundNavToggle = () => this.toggle();
      navAudioBtn.addEventListener("click", this._boundNavToggle);
      this.syncNavButtonUI(this.isPlaying);
    }

    // 2. Putar musik otomatis saat tamu mengetuk tombol #btn-buka-undangan di sampul
    const openCoverBtn = document.getElementById("btn-buka-undangan");
    if (openCoverBtn && openCoverBtn !== this._openCoverBtn) {
      this._openCoverBtn = openCoverBtn;
      this._boundOpenCover = () => this.play();
      openCoverBtn.addEventListener("click", this._boundOpenCover, {
        once: true,
      });
    }
  }

  syncNavButtonUI(playing) {
    const navBtn = this._navAudioBtn || document.getElementById("btn-audio");
    if (!navBtn) return;

    navBtn.setAttribute("aria-pressed", playing ? "true" : "false");

    const svgPath = navBtn.querySelector("svg path");
    const label = navBtn.querySelector("span");

    if (playing) {
      // Ikon speaker aktif (sound wave) + aksen warna sage aktif
      if (svgPath) {
        svgPath.setAttribute(
          "d",
          "M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z",
        );
      }
      navBtn.classList.add("text-sage-800");
      navBtn.classList.remove("text-sage-600");
      if (label) {
        label.classList.add("font-semibold");
        label.classList.remove("font-medium");
      }
    } else {
      // Ikon speaker silang (muted/paused)
      if (svgPath) {
        svgPath.setAttribute(
          "d",
          "M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6 4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z",
        );
      }
      navBtn.classList.remove("text-sage-800");
      navBtn.classList.add("text-sage-600");
      if (label) {
        label.classList.remove("font-semibold");
        label.classList.add("font-medium");
      }
    }
  }

  attributeChangedCallback(name, oldValue, newValue) {
    if (!newValue || oldValue === newValue) return;

    if (name === "src" && this.audio) {
      if (this.audio.getAttribute("src") === newValue) return;
      const shouldPlay = this.isPlaying || this._pendingPlay;
      this._pendingPlay = false;
      this.audio.setAttribute("src", newValue);
      this.audio.load();
      if (shouldPlay) this.play();
    } else if (name === "icon-pause") {
      this.iconPause = newValue;
      if (this.isPlaying && this.iconDisc) this.iconDisc.src = newValue;
    } else if (name === "icon-play") {
      this.iconPlay = newValue;
      if (!this.isPlaying && this.iconDisc) this.iconDisc.src = newValue;
    }
  }

  play() {
    if (!this.audio) return;
    if (!this.audio.getAttribute("src")) {
      this._pendingPlay = true;
      return;
    }
    this.audio
      .play()
      .then(() => {
        this.isPlaying = true;
        this._pendingPlay = false;
        this.classList.add("visible");
        if (this.iconDisc) {
          this.iconDisc.src = this.iconPause;
          this.iconDisc.classList.remove("paused");
        }
        this.syncNavButtonUI(true);
        this.dispatchEvent(
          new CustomEvent("sejoly:audio-change", {
            bubbles: true,
            detail: { isPlaying: true },
          }),
        );
      })
      .catch(() => {
        this.isPlaying = false;
        this.syncNavButtonUI(false);
      });
  }

  pause() {
    if (!this.audio) return;
    this.audio.pause();
    this.isPlaying = false;
    if (this.iconDisc) {
      this.iconDisc.src = this.iconPlay;
      this.iconDisc.classList.add("paused");
    }
    this.syncNavButtonUI(false);
    this.dispatchEvent(
      new CustomEvent("sejoly:audio-change", {
        bubbles: true,
        detail: { isPlaying: false },
      }),
    );
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.play();
    }
  }
}

customElements.define("sejoly-audio", SejolyAudio);
