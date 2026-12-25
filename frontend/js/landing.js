/* PhishViz Landing Page Interactions
 * - Interactive Risk Engine Specimen (real weights from modules/risk_engine/score.py)
 * - Hero Quick URL Scan (POST /scan-link)
 * - Live Session Telemetry (GET /dashboard)
 * - Mobile Navigation Drawer + Header scroll state + Scroll reveals
 */

document.addEventListener("DOMContentLoaded", () => {
  initHeader();
  initMobileDrawer();
  initDossierTabs();
  initQuickScan();
  initTelemetry();
  initScrollReveals();
});

/* Header border intensification on scroll */
function initHeader() {
  const header = document.getElementById("siteHeader");
  if (!header) return;

  const onScroll = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* Mobile drawer toggle with Escape dismissal */
function initMobileDrawer() {
  const btn = document.querySelector(".menu-toggle");
  const drawer = document.getElementById("mobileDrawer");
  if (!btn || !drawer) return;

  const setOpen = (open) => {
    btn.setAttribute("aria-expanded", String(open));
    drawer.hidden = !open;
  };

  btn.addEventListener("click", () => {
    const isOpen = btn.getAttribute("aria-expanded") === "true";
    setOpen(!isOpen);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") {
      setOpen(false);
      btn.focus();
    }
  });
}

/* Interactive Risk Engine Specimen — mirrors modules/risk_engine/score.py weights */
function initDossierTabs() {
  const tabs = Array.from(document.querySelectorAll(".dossier-tab"));
  const indicator = document.getElementById("tabIndicator");
  const panel = document.getElementById("dossierPanel");
  const labelEl = document.getElementById("specimenLabel");
  const inputEl = document.getElementById("specimenInput");
  const scoreEl = document.getElementById("scoreValue");
  const fillEl = document.getElementById("scoreFill");
  const levelEl = document.getElementById("dossierLevel");
  const listEl = document.getElementById("signalList");
  const actionEl = document.getElementById("dossierAction");

  if (!tabs.length || !panel) return;

  const samples = {
    email: {
      index: 0,
      label: "Sample email",
      input: "Urgent: Your corporate SSO expires in 2 hours. Confirm credentials now at payroll-verify-portal.net",
      score: 48.0,
      level: "MEDIUM",
      actionText: "Open Email Analyzer",
      actionHref: "/frontend/email-scan.html",
      signals: [
        { tone: "danger", text: "ML classifier predicted <strong>phishing</strong> (96% confidence)" },
        { tone: "cyan", text: "Email channel holds <strong>50%</strong> weight (0.50 × 0.96 = 48.0)" },
        { tone: "muted", text: "Pair with link or document scans to reach full 100-point scale" }
      ]
    },
    link: {
      index: 1,
      label: "Sample link",
      input: "http://secure-account-update.verify-login.example/auth?redirect=portal",
      score: 25.0,
      level: "LOW",
      actionText: "Open Link Detector",
      actionHref: "/frontend/link-scan.html",
      signals: [
        { tone: "danger", text: "Rule-based verdict: <strong>PHISHING</strong> (high heuristic severity)" },
        { tone: "cyan", text: "Link channel contributes <strong>25%</strong> weight (0.25 × 1.0 = 25.0)" },
        { tone: "amber", text: "Combines local checks with GSB, VirusTotal, and PhishTank APIs" }
      ]
    },
    document: {
      index: 2,
      label: "Sample document",
      input: "Q4_Invoice_Review.pdf.docm — 1.4 MB · suspected macros · embedded URL",
      score: 25.0,
      level: "LOW",
      actionText: "Open Document Scanner",
      actionHref: "/frontend/document-scan.html",
      signals: [
        { tone: "amber", text: "Double extension and suspected macro flags detected" },
        { tone: "amber", text: "Document channel contributes <strong>25%</strong> weight (capped at 1.0)" },
        { tone: "safe", text: "Detection-only: uploaded files are never executed" }
      ]
    }
  };

  const levelFor = (score) => (score >= 70 ? "HIGH" : score >= 40 ? "MEDIUM" : "LOW");

  function render(key) {
    const data = samples[key];
    if (!data) return;

    tabs.forEach((t) => {
      const active = t.dataset.sample === key;
      t.classList.toggle("is-active", active);
      t.setAttribute("aria-selected", String(active));
      if (active) {
        panel.setAttribute("aria-labelledby", t.id);
      }
    });

    if (indicator) {
      indicator.style.transform = `translateX(${data.index * 100}%)`;
    }

    panel.classList.add("is-swapping");
    window.setTimeout(() => {
      const level = levelFor(data.score);
      labelEl.textContent = data.label;
      inputEl.textContent = data.input;
      scoreEl.innerHTML = `${data.score.toFixed(1)} <small>/ 100</small>`;
      fillEl.style.transform = `scaleX(${Math.max(0.02, data.score / 100)})`;
      fillEl.dataset.level = level;
      levelEl.dataset.level = level;
      levelEl.textContent = level;
      actionEl.textContent = data.actionText;
      actionEl.href = data.actionHref;

      listEl.innerHTML = data.signals
        .map(
          (s) =>
            `<li class="signal-item"><span class="signal-dot" data-tone="${s.tone}" aria-hidden="true"></span><span>${s.text}</span></li>`
        )
        .join("");

      panel.classList.remove("is-swapping");
    }, 90);
  }

  tabs.forEach((tab) => {
    tab.addEventListener("click", () => render(tab.dataset.sample));
    tab.addEventListener("keydown", (e) => {
      const idx = tabs.indexOf(tab);
      if (e.key === "ArrowRight") {
        e.preventDefault();
        const next = tabs[(idx + 1) % tabs.length];
        next.focus();
        render(next.dataset.sample);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
        prev.focus();
        render(prev.dataset.sample);
      }
    });
  });

  // Ensure initial badge matches actual formula (48.0 = MEDIUM)
  levelEl.dataset.level = "MEDIUM";
  levelEl.textContent = "MEDIUM";
  fillEl.dataset.level = "MEDIUM";
}

/* Quick URL scan directly in the hero against POST /scan-link */
function initQuickScan() {
  const form = document.getElementById("quickScanForm");
  const input = document.getElementById("quickUrl");
  const btn = document.getElementById("quickScanBtn");
  const out = document.getElementById("quickScanOutput");
  if (!form || !input || !btn || !out) return;

  function show(tone, html) {
    out.hidden = false;
    out.dataset.tone = tone;
    out.innerHTML = html;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const raw = input.value.trim();
    if (!raw) {
      show("amber", "Enter a URL (for example <code>https://example.com</code>) to check.");
      input.focus();
      return;
    }

    btn.disabled = true;
    btn.textContent = "Checking…";
    show("neutral", "Running heuristic and reputation checks…");

    try {
      const res = await fetch("/scan-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: raw })
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }

      const verdict = (data.verdict?.verdict || "SAFE").toUpperCase();
      const score = data.risk?.score ?? 0;
      const count = Array.isArray(data.indicators) ? data.indicators.length : 0;
      const tone = verdict === "PHISHING" ? "danger" : count > 0 ? "amber" : "safe";

      show(
        tone,
        `<div class="quick-scan-row">
          <span><strong>${verdict}</strong> · Risk ${Number(score).toFixed(1)}/100 · ${count} indicator${count === 1 ? "" : "s"}</span>
          <a href="/frontend/link-scan.html" class="text-link">Full report</a>
        </div>`
      );

      // Refresh telemetry totals after a successful scan
      initTelemetry();
    } catch (err) {
      show(
        "amber",
        `<div class="quick-scan-row">
          <span>Scan service is unavailable right now. Try again or open the dedicated scanner.</span>
          <a href="/frontend/link-scan.html" class="text-link">Open Link Detector</a>
        </div>`
      );
    } finally {
      btn.disabled = false;
      btn.textContent = "Check URL";
    }
  });
}

/* Pull live session counts from GET /dashboard */
async function initTelemetry() {
  const dot = document.getElementById("apiStatusDot");
  const text = document.getElementById("apiStatusText");
  const totalEl = document.getElementById("metricTotal");
  const highEl = document.getElementById("metricHigh");
  const medEl = document.getElementById("metricMedium");
  const lowEl = document.getElementById("metricLow");
  const footnote = document.getElementById("opsFootnote");

  if (!dot || !totalEl) return;

  try {
    const res = await fetch("/dashboard");
    if (!res.ok) throw new Error("unavailable");
    const data = await res.json();
    const s = data.stats || {};

    dot.dataset.state = "online";
    text.textContent = "Live status";
    totalEl.textContent = s.total ?? 0;
    highEl.textContent = s.HIGH ?? 0;
    medEl.textContent = s.MEDIUM ?? 0;
    lowEl.textContent = s.LOW ?? 0;
    footnote.textContent = "Updated from your current scan session.";
  } catch {
    dot.dataset.state = "offline";
    text.textContent = "Status unavailable";
    footnote.textContent = "Start the app to view live scan totals.";
  }
}

/* Compositor-only scroll reveal with reduced-motion respect */
function initScrollReveals() {
  const els = document.querySelectorAll(".reveal");
  if (!els.length) return;

  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || !("IntersectionObserver" in window)) {
    els.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -36px 0px" }
  );

  els.forEach((el) => io.observe(el));
}
