const API_BASE = "";

const analyzeBtn = document.getElementById("analyzeBtn");
const urlInput = document.getElementById("urlInput");
const resultDiv = document.getElementById("result");

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function toneForVerdict(verdict, count) {
  const v = String(verdict || "").toUpperCase();
  if (v === "PHISHING") return "danger";
  if (count > 0 || v === "SUSPICIOUS") return "amber";
  return "safe";
}

function renderLinkResult(data) {
  if (!data || data.ok !== true) {
    const msg = data && data.error ? data.error : "Unknown error";
    resultDiv.innerHTML = `<div class="result-card" data-tone="danger"><p class="error-msg">${escapeHtml(msg)}</p></div>`;
    return;
  }

  const url = data.url || "";
  const verdict = String((data.verdict && data.verdict.verdict) || "SAFE").toUpperCase();
  const verdictLevel = String((data.verdict && data.verdict.risk_level) || "LOW").toUpperCase();
  const riskScore = Number((data.risk && data.risk.score) ?? 0);
  const riskBand = String((data.risk && data.risk.level) || "LOW").toUpperCase();
  const indicators = Array.isArray(data.indicators) ? data.indicators : [];
  const tone = toneForVerdict(verdict, indicators.length);
  const scale = Math.max(0.02, Math.min(1, riskScore / 100));

  const indicatorHtml = indicators.length
    ? `<div class="result-section-label">Indicators (${indicators.length})</div>
       <ul class="indicator-list">${indicators
         .map(
           (i) =>
             `<li class="indicator-item"><strong>${escapeHtml(i.type || "indicator")}</strong> (${escapeHtml(i.severity || "info")}): ${escapeHtml(i.details || "")}</li>`
         )
         .join("")}</ul>`
    : `<div class="result-section-label">Indicators</div><p class="form-hint" style="margin:0;">No suspicious heuristic indicators triggered.</p>`;

  resultDiv.innerHTML = `
    <div class="result-card" data-tone="${tone}">
      <div class="result-head">
        <div class="result-verdict">Verdict: ${escapeHtml(verdict)}</div>
        <span class="result-pill" data-level="${escapeHtml(verdict)}">${escapeHtml(verdictLevel)}</span>
      </div>
      <div class="result-url">${escapeHtml(url)}</div>
      <div class="result-metrics">
        <div class="metric-box">
          <div class="metric-box-label">Weighted risk</div>
          <div class="metric-box-val">${escapeHtml(riskScore.toFixed(1))} / 100</div>
        </div>
        <div class="metric-box">
          <div class="metric-box-label">Risk band</div>
          <div class="metric-box-val">${escapeHtml(riskBand)}</div>
        </div>
      </div>
      <div class="score-track" aria-hidden="true">
        <div class="score-fill" data-level="${escapeHtml(riskBand)}" style="transform: scaleX(${scale});"></div>
      </div>
      ${indicatorHtml}
    </div>
  `;
}

async function scanLink() {
  const url = (urlInput && urlInput.value ? urlInput.value : "").trim();
  if (!url) {
    resultDiv.innerHTML = `<div class="result-card" data-tone="amber"><p class="error-msg" style="color:#ffd38c;">Enter a URL (for example https://example.com) before scanning.</p></div>`;
    if (urlInput) urlInput.focus();
    return;
  }

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Scanning…";
  resultDiv.innerHTML = `
    <div class="scanner-loader">
      <div class="scanner-ring" aria-hidden="true"></div>
      <span>Running heuristic and reputation checks…</span>
    </div>`;

  try {
    const res = await fetch(`${API_BASE}/scan-link`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      renderLinkResult({ ok: false, error: data.error || `HTTP error ${res.status}` });
      return;
    }

    renderLinkResult(data);
  } catch (err) {
    renderLinkResult({ ok: false, error: `Error connecting to backend: ${err.message}` });
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Scan link";
  }
}

if (analyzeBtn && urlInput && resultDiv) {
  analyzeBtn.addEventListener("click", scanLink);
}
