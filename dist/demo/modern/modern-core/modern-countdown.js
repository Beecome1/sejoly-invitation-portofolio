class SejolyCountdown extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.timer = null;
  }

  connectedCallback() {
    if (this.timer) clearInterval(this.timer);

    const targetDateString = this.getAttribute("date");
    const targetDate = new Date(targetDateString).getTime();

    if (isNaN(targetDate)) {
      this.shadowRoot.innerHTML = `<p style="color:#d9534f; font-size:12px; text-align:center;">Format tanggal tidak valid. Gunakan: YYYY-MM-DDTHH:MM:SS</p>`;
      return;
    }

    // Kustomisasi fleksibel via atribut HTML atau CSS Custom Properties
    const numberColor =
      this.getAttribute("color") || "var(--cd-color, currentColor)";
    const accentColor =
      this.getAttribute("accent-color") ||
      this.getAttribute("border-color") ||
      "var(--cd-accent, #BFA37A)";
    const labelColor =
      this.getAttribute("label-color") ||
      `var(--cd-label, color-mix(in srgb, ${numberColor} 68%, transparent))`;
    const bgColor =
      this.getAttribute("bg-color") ||
      "var(--cd-bg, rgba(255, 255, 255, 0.72))";
    const borderColor =
      this.getAttribute("border-color") ||
      `var(--cd-border, color-mix(in srgb, ${accentColor} 28%, transparent))`;
    const numberFont =
      this.getAttribute("font-number") || "var(--cd-font-number, inherit)";

    // Path kapsul lengkung presisi dimulai tepat dari titik atas tengah (jam 12)
    const pillPath =
      "M 40 2 A 38 38 0 0 1 78 40 L 78 56 A 38 38 0 0 1 2 56 L 2 40 A 38 38 0 0 1 40 2 Z";

    const units = [
      { id: "days", ringId: "ring-days", label: "Hari" },
      { id: "hours", ringId: "ring-hours", label: "Jam" },
      { id: "minutes", ringId: "ring-minutes", label: "Menit" },
      { id: "seconds", ringId: "ring-seconds", label: "Detik" },
    ];

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          width: 100%;
          font-family: inherit;
          -webkit-font-smoothing: antialiased;
        }

        .countdown-row {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: clamp(6px, 2vw, 12px);
          max-width: 390px;
          margin: 0 auto;
        }

        .pill {
          position: relative;
          flex: 1;
          min-width: 0;
          max-width: 82px;
          aspect-ratio: 5 / 6;
          border-radius: 999px;
          background: ${bgColor};
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          box-shadow:
            0 10px 24px -10px rgba(0, 0, 0, 0.12),
            inset 0 1px 0 rgba(255, 255, 255, 0.45);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          padding: 10px 4px;
          box-sizing: border-box;
          transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .pill:hover {
          transform: translateY(-2px);
        }

        /* Bingkai hairline dalam agar berkesan seperti undangan cetak foil */
        .pill::after {
          content: "";
          position: absolute;
          inset: 4px;
          border-radius: 999px;
          border: 1px solid color-mix(in srgb, ${accentColor} 18%, transparent);
          pointer-events: none;
        }

        /* Cincin Progres SVG */
        .progress-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
          overflow: visible;
        }

        .track-stroke {
          fill: none;
          stroke: ${borderColor};
          stroke-width: 1.5;
          vector-effect: non-scaling-stroke;
        }

        .active-stroke {
          fill: none;
          stroke: ${accentColor};
          stroke-width: 2;
          stroke-linecap: round;
          stroke-dasharray: 100;
          stroke-dashoffset: 100;
          vector-effect: non-scaling-stroke;
          transition: stroke-dashoffset 0.65s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .content {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
        }

        .number {
          display: block;
          font-family: ${numberFont};
          font-size: clamp(1.25rem, 4.6vw, 1.65rem);
          font-weight: 600;
          line-height: 1.05;
          color: ${numberColor};
          font-variant-numeric: tabular-nums;
          letter-spacing: -0.02em;
        }

        .number.tick {
          animation: digitSlide 0.28s cubic-bezier(0.22, 1, 0.36, 1);
        }

        .dot {
          width: 3px;
          height: 3px;
          border-radius: 999px;
          background: ${accentColor};
          margin: 5px auto 4px;
          opacity: 0.85;
        }

        .label {
          display: block;
          font-size: clamp(0.54rem, 1.8vw, 0.64rem);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.14em;
          color: ${labelColor};
          line-height: 1;
        }

        /* Pemisah Berlian Antar-Kapsul */
        .separator {
          flex-shrink: 0;
          width: 5px;
          height: 5px;
          background: ${accentColor};
          transform: rotate(45deg);
          opacity: 0.55;
          border-radius: 1px;
        }

        @keyframes digitSlide {
          0% {
            opacity: 0.35;
            transform: translateY(4px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Otomatis memadat pada layar HP berlayar pendek tanpa scroll */
        @media (max-height: 730px) and (max-width: 639px) {
          .pill {
            aspect-ratio: auto;
            padding: 8px 4px;
          }
          .dot {
            margin: 3px auto;
          }
        }

        @media (max-width: 350px) {
          .countdown-row {
            gap: 4px;
          }
          .separator {
            display: none;
          }
        }
      </style>

      <div class="countdown-row" role="timer" aria-live="off">
        ${units
          .map(
            (unit, index) => `
          <div class="pill">
            <svg class="progress-svg" viewBox="0 0 80 96" preserveAspectRatio="none" aria-hidden="true">
              <path class="track-stroke" d="${pillPath}" />
              <path class="active-stroke" id="${unit.ringId}" pathLength="100" d="${pillPath}" />
            </svg>
            <div class="content">
              <span class="number" id="${unit.id}">00</span>
              <span class="dot" aria-hidden="true"></span>
              <span class="label">${unit.label}</span>
            </div>
          </div>
          ${index < units.length - 1 ? `<span class="separator" aria-hidden="true"></span>` : ""}
        `,
          )
          .join("")}
      </div>
    `;

    const elements = {
      days: this.shadowRoot.getElementById("days"),
      hours: this.shadowRoot.getElementById("hours"),
      minutes: this.shadowRoot.getElementById("minutes"),
      seconds: this.shadowRoot.getElementById("seconds"),
      ringDays: this.shadowRoot.getElementById("ring-days"),
      ringHours: this.shadowRoot.getElementById("ring-hours"),
      ringMinutes: this.shadowRoot.getElementById("ring-minutes"),
      ringSeconds: this.shadowRoot.getElementById("ring-seconds"),
    };

    const format = (n) => String(n).padStart(2, "0");

    const setDigit = (el, newValue) => {
      if (el.textContent !== newValue) {
        el.textContent = newValue;
        el.classList.remove("tick");
        void el.offsetWidth;
        el.classList.add("tick");
      }
    };

    const setRing = (ringEl, percent) => {
      const clamped = Math.max(0, Math.min(100, percent));
      ringEl.style.strokeDashoffset = String(100 - clamped);
    };

    const update = () => {
      const distance = targetDate - Date.now();

      if (distance <= 0) {
        clearInterval(this.timer);
        ["days", "hours", "minutes", "seconds"].forEach((k) =>
          setDigit(elements[k], "00"),
        );
        ["ringDays", "ringHours", "ringMinutes", "ringSeconds"].forEach((r) =>
          setRing(elements[r], 0),
        );
        return;
      }

      const d = Math.floor(distance / (1000 * 60 * 60 * 24));
      const h = Math.floor(
        (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
      );
      const m = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const s = Math.floor((distance % (1000 * 60)) / 1000);

      setDigit(elements.days, format(d));
      setDigit(elements.hours, format(h));
      setDigit(elements.minutes, format(m));
      setDigit(elements.seconds, format(s));

      // Perbarui cincin progres masing-masing satuan waktu
      setRing(elements.ringDays, Math.max(10, Math.min(100, (d / 180) * 100)));
      setRing(elements.ringHours, (h / 24) * 100);
      setRing(elements.ringMinutes, (m / 60) * 100);
      setRing(elements.ringSeconds, (s / 60) * 100);
    };

    update();
    this.timer = setInterval(update, 1000);
  }

  disconnectedCallback() {
    clearInterval(this.timer);
  }
}

customElements.define("sejoly-countdown", SejolyCountdown);
