const API_BASE = "";

const analyzeBtn = document.getElementById("analyzeBtn");
const fileInput = document.getElementById("fileInput");
const resultDiv = document.getElementById("result");

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function readFileHeadBase64(file, maxBytes) {
  const slice = file.slice(0, maxBytes);
  const buf = await slice.arrayBuffer();
  return arrayBufferToBase64(buf);
}

function flagTile(label, value) {
  const boolVal = Boolean(value);
  return `<div class="check-tile"><span>${escapeHtml(label)}</span><span class="check-flag ${boolVal ? "is-true" : "is-false"}">${boolVal ? "FLAGGED" : "CLEAR"}</span></div>`;
}

function renderDocumentResult(data) {
  if (!data || data.ok !== true) {
    const msg = data && data.error ? data.error : "Unknown error";
    resultDiv.innerHTML = `<div class="result-card" data-tone="danger"><p class="error-msg">${escapeHtml(msg)}</p></div>`;
    return;
  }

  const riskScore = Number((data.risk && data.risk.score) ?? 0);
  const riskLevel = String((data.risk && data.risk.level) || "LOW").toUpperCase();
  const tone = riskLevel === "HIGH" ? "danger" : riskLevel === "MEDIUM" ? "amber" : "safe";
  const scale = Math.max(0.02, Math.min(1, riskScore / 100));

  const doc = data.document || {};
  const fileChecks = doc.file_checks || {};
  const macroScan = doc.macro_scan || {};
  const embedded = doc.embedded_links || {};

  resultDiv.innerHTML = `
    <div class="result-card" data-tone="${tone}">
      <div class="result-head">
        <div class="result-verdict">Document risk: ${escapeHtml(riskScore.toFixed(1))} / 100</div>
        <span class="result-pill" data-level="${escapeHtml(riskLevel)}">${escapeHtml(riskLevel)}</span>
      </div>
      <div class="score-track" aria-hidden="true">
        <div class="score-fill" data-level="${escapeHtml(riskLevel)}" style="transform: scaleX(${scale});"></div>
      </div>
      <div class="result-section-label">Detection checks</div>
      <div class="check-grid">
        ${flagTile("Double extension", fileChecks.double_extension)}
        ${flagTile("Signature mismatch", fileChecks.signature_mismatch)}
        ${flagTile("Size anomaly", fileChecks.size_anomaly)}
        ${flagTile("Suspected macros", macroScan.suspected_macros)}
        ${flagTile("Embedded links", embedded.suspicious)}
      </div>
    </div>
  `;
}

async function scanDocument() {
  const file = fileInput && fileInput.files ? fileInput.files[0] : null;
  if (!file) {
    resultDiv.innerHTML = `<div class="result-card" data-tone="amber"><p class="error-msg" style="color:#ffd38c;">Choose a document file before running the scan.</p></div>`;
    if (fileInput) fileInput.focus();
    return;
  }

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Scanning…";
  resultDiv.innerHTML = `
    <div class="scanner-loader">
      <div class="scanner-ring" aria-hidden="true"></div>
      <span>Inspecting file header and signatures…</span>
    </div>`;

  try {
    const head_base64 = await readFileHeadBase64(file, 4096);
    const payload = {
      filename: file.name,
      mime: file.type || "",
      size_bytes: file.size,
      head_base64
    };

    const res = await fetch(`${API_BASE}/scan-document`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      renderDocumentResult({ ok: false, error: data.error || `HTTP error ${res.status}` });
      return;
    }

    renderDocumentResult(data);
  } catch (err) {
    renderDocumentResult({ ok: false, error: `Error connecting to backend: ${err.message}` });
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Scan document";
  }
}

if (analyzeBtn && fileInput && resultDiv) {
  analyzeBtn.addEventListener("click", scanDocument);
}
