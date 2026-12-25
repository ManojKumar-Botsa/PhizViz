const API_BASE = "";

const analyzeBtn = document.getElementById("analyzeBtn");
const emailInput = document.getElementById("emailInput");
const resultDiv = document.getElementById("result");

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function toneForLevel(level) {
  const l = String(level || "").toUpperCase();
  if (l === "HIGH" || l === "PHISHING") return "danger";
  if (l === "MEDIUM" || l === "SUSPICIOUS") return "amber";
  return "safe";
}

function renderEmailResult(data) {
  if (!data || data.ok !== true) {
    const msg = data && data.error ? data.error : "Unknown error";
    resultDiv.innerHTML = `<div class="result-card" data-tone="danger"><p class="error-msg">${escapeHtml(msg)}</p></div>`;
    return;
  }

  const label = String((data.email && data.email.label) || "unknown").toUpperCase();
  const confidence = (data.email && data.email.confidence) ?? "-";
  const riskScore = Number((data.risk && data.risk.score) ?? 0);
  const riskLevel = String((data.risk && data.risk.level) || "LOW").toUpperCase();
  const tone = toneForLevel(label === "PHISHING" ? "PHISHING" : riskLevel);
  const scale = Math.max(0.02, Math.min(1, riskScore / 100));

  resultDiv.innerHTML = `
    <div class="result-card" data-tone="${tone}">
      <div class="result-head">
        <div class="result-verdict">Verdict: ${escapeHtml(label)}</div>
        <span class="result-pill" data-level="${escapeHtml(riskLevel)}">${escapeHtml(riskLevel)}</span>
      </div>
      <div class="result-metrics">
        <div class="metric-box">
          <div class="metric-box-label">Model confidence</div>
          <div class="metric-box-val">${escapeHtml(confidence)}%</div>
        </div>
        <div class="metric-box">
          <div class="metric-box-label">Weighted risk</div>
          <div class="metric-box-val">${escapeHtml(riskScore.toFixed(1))} / 100</div>
        </div>
      </div>
      <div class="score-track" aria-hidden="true">
        <div class="score-fill" data-level="${escapeHtml(riskLevel)}" style="transform: scaleX(${scale});"></div>
      </div>
    </div>
  `;
}

async function analyzeEmail() {
  const email = (emailInput && emailInput.value ? emailInput.value : "").trim();
  if (!email) {
    resultDiv.innerHTML = `<div class="result-card" data-tone="amber"><p class="error-msg" style="color:#ffd38c;">Paste an email body before running analysis.</p></div>`;
    if (emailInput) emailInput.focus();
    return;
  }

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Analyzing…";
  resultDiv.innerHTML = `
    <div class="scanner-loader">
      <div class="scanner-ring" aria-hidden="true"></div>
      <span>Running ML email classification…</span>
    </div>`;

  try {
    const res = await fetch(`${API_BASE}/analyze-email`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      renderEmailResult({ ok: false, error: data.error || `HTTP error ${res.status}` });
      return;
    }

    renderEmailResult(data);
  } catch (err) {
    renderEmailResult({ ok: false, error: `Error connecting to backend: ${err.message}` });
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze email";
  }
}

if (analyzeBtn && emailInput && resultDiv) {
  analyzeBtn.addEventListener("click", analyzeEmail);
}
