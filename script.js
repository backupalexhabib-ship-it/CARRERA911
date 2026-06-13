/* ============================================
   911 — Interactions JS
   1. Animations au scroll (fade/slide-in)
   2. Compte-rebours animé des chiffres clés
   3. Compte-tours interactif (RPM) flottant
   ============================================ */

document.addEventListener("DOMContentLoaded", () => {

  /* ---------- 1. Animations au scroll ---------- */
  const revealTargets = document.querySelectorAll(
    ".histoire-texte, .histoire-image, .table-wrapper, .tech-image, .card, .video-wrapper, .media-image"
  );

  revealTargets.forEach((el) => el.classList.add("reveal"));

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("reveal-visible");
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealTargets.forEach((el) => revealObserver.observe(el));


  /* ---------- 2. Compteurs animés dans le tableau technique ---------- */
  // On cible les cellules numériques pour leur donner un petit effet "compteur"
  const table = document.querySelector("#technique table");
  if (table) {
    const numericRows = [
      { selector: "tbody tr:nth-child(2) td:last-child", end: 385, suffix: " ch" },
      { selector: "tbody tr:nth-child(5) td:last-child", end: 4.2, suffix: " s", decimals: 1 },
      { selector: "tbody tr:nth-child(6) td:last-child", end: 293, suffix: " km/h" },
    ];

    const tableObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          numericRows.forEach((row) => animateCount(row));
          tableObserver.disconnect();
        }
      });
    }, { threshold: 0.3 });

    tableObserver.observe(table);
  }

  function animateCount({ selector, end, suffix = "", decimals = 0 }) {
    const cell = document.querySelector(selector);
    if (!cell) return;

    const original = cell.textContent.trim();
    const duration = 1200; // ms
    const start = performance.now();

    function frame(now) {
      const progress = Math.min((now - start) / duration, 1);
      const value = (end * progress).toFixed(decimals);
      cell.textContent = `${value}${suffix}`;
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        cell.textContent = original; // remet le texte d'origine exact à la fin
      }
    }
    requestAnimationFrame(frame);
  }


  /* ---------- 3. Compte-tours (RPM) interactif ---------- */
  createRpmGauge();

  function createRpmGauge() {
    // Conteneur
    const wrapper = document.createElement("div");
    wrapper.id = "rpm-widget";
    wrapper.innerHTML = `
      <div class="rpm-face">
        <svg viewBox="0 0 200 200" class="rpm-svg">
          <circle cx="100" cy="100" r="90" class="rpm-ring-bg" />
          <path id="rpm-arc" class="rpm-ring-fg" />
          <text x="100" y="95" text-anchor="middle" class="rpm-value">0</text>
          <text x="100" y="118" text-anchor="middle" class="rpm-label">tr/min × 1000</text>
        </svg>
      </div>
      <p class="rpm-hint">Maintenez pour accélérer</p>
    `;
    document.body.appendChild(wrapper);

    const valueText = wrapper.querySelector(".rpm-value");
    const arc = wrapper.querySelector("#rpm-arc");
    const MAX_RPM = 9; // x1000, redline façon GT3
    const REDLINE = 7.5;

    let rpm = 0;
    let targetRpm = 0;
    let holding = false;
    let rafId = null;

    function describeArc(percent) {
      // Arc de 270° (de -135° à +135°) autour du cercle
      const startAngle = -135;
      const endAngle = -135 + 270 * percent;
      const r = 90;
      const cx = 100, cy = 100;

      const toXY = (angle) => {
        const rad = (angle * Math.PI) / 180;
        return [cx + r * Math.sin(rad), cy - r * Math.cos(rad)];
      };

      const [x1, y1] = toXY(startAngle);
      const [x2, y2] = toXY(endAngle);
      const largeArc = percent > 0.5 ? 1 : 0;

      return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`;
    }

    function update() {
      // Inertie : monte vite, descend doucement
      const speed = holding ? 0.06 : 0.03;
      rpm += (targetRpm - rpm) * speed;
      if (Math.abs(targetRpm - rpm) < 0.01) rpm = targetRpm;

      const percent = Math.min(rpm / MAX_RPM, 1);
      arc.setAttribute("d", describeArc(percent));
      valueText.textContent = rpm.toFixed(1);

      arc.classList.toggle("rpm-redline", rpm >= REDLINE);
      wrapper.classList.toggle("rpm-redline-glow", rpm >= REDLINE);

      if (!holding && rpm <= 0.01) {
        rpm = 0;
        valueText.textContent = "0";
        cancelAnimationFrame(rafId);
        rafId = null;
        return;
      }
      rafId = requestAnimationFrame(update);
    }

    function start() {
      if (!rafId) rafId = requestAnimationFrame(update);
    }

    function press() {
      holding = true;
      targetRpm = MAX_RPM;
      wrapper.classList.add("rpm-active");
      start();
    }

    function release() {
      holding = false;
      targetRpm = 0;
      wrapper.classList.remove("rpm-active");
      start();
    }

    // Souris + tactile
    wrapper.addEventListener("mousedown", press);
    wrapper.addEventListener("mouseup", release);
    wrapper.addEventListener("mouseleave", release);
    wrapper.addEventListener("touchstart", (e) => { e.preventDefault(); press(); }, { passive: false });
    wrapper.addEventListener("touchend", release);
  }

});


/* ============================================
   Styles injectés en JS pour le widget RPM
   et les animations de reveal (autonome,
   pas besoin de toucher au CSS existant)
   ============================================ */
(function injectStyles() {
  const style = document.createElement("style");
  style.textContent = `
    /* --- Reveal on scroll --- */
    .reveal {
      opacity: 0;
      transform: translateY(40px);
      transition: opacity 0.7s ease, transform 0.7s ease;
    }
    .reveal-visible {
      opacity: 1;
      transform: translateY(0);
    }

    /* --- RPM widget --- */
    #rpm-widget {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 999;
      display: flex;
      flex-direction: column;
      align-items: center;
      width: 130px;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
      transition: transform 0.15s ease;
    }
    #rpm-widget:active,
    #rpm-widget.rpm-active {
      transform: scale(1.05);
    }
    .rpm-face {
      width: 130px;
      height: 130px;
      border-radius: 50%;
      background: rgba(15, 15, 15, 0.85);
      backdrop-filter: blur(6px);
      box-shadow: 0 4px 20px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.08);
    }
    .rpm-svg {
      width: 100%;
      height: 100%;
      transform: rotate(0deg);
    }
    .rpm-ring-bg {
      fill: none;
      stroke: rgba(255,255,255,0.1);
      stroke-width: 10;
      stroke-dasharray: 424; /* ~ circumference for 270deg of r=90 */
      stroke-dashoffset: 106;
      transform: rotate(135deg);
      transform-origin: 100px 100px;
    }
    .rpm-ring-fg {
      fill: none;
      stroke: #c9a227; /* doré, accent */
      stroke-width: 10;
      stroke-linecap: round;
      transition: stroke 0.2s ease;
      filter: drop-shadow(0 0 4px rgba(201,162,39,0.6));
    }
    .rpm-ring-fg.rpm-redline {
      stroke: #e63946;
      filter: drop-shadow(0 0 8px rgba(230,57,70,0.8));
    }
    .rpm-value {
      fill: #fff;
      font-family: 'Bebas Neue', sans-serif;
      font-size: 38px;
    }
    .rpm-label {
      fill: rgba(255,255,255,0.5);
      font-family: 'Source Sans 3', sans-serif;
      font-size: 9px;
      letter-spacing: 1px;
      text-transform: uppercase;
    }
    .rpm-hint {
      margin-top: 8px;
      font-family: 'Source Sans 3', sans-serif;
      font-size: 11px;
      color: rgba(255,255,255,0.6);
      text-align: center;
      letter-spacing: 0.5px;
    }
    #rpm-widget.rpm-redline-glow .rpm-face {
      box-shadow: 0 4px 30px rgba(230,57,70,0.5), inset 0 0 0 1px rgba(230,57,70,0.4);
    }

    @media (max-width: 600px) {
      #rpm-widget { width: 90px; bottom: 14px; right: 14px; }
      .rpm-face { width: 90px; height: 90px; }
      .rpm-value { font-size: 26px; }
      .rpm-label { font-size: 6px; }
      .rpm-hint { display: none; }
    }
  `;
  document.head.appendChild(style);
})();
