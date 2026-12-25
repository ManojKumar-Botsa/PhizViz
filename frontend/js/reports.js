const API_BASE = "";

const refreshBtn = document.getElementById("refreshBtn");
const downloadBtn = document.getElementById("downloadBtn");
const contentDiv = document.getElementById("reportsContent");

let lastData = null;

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderReports(data) {
  if (!contentDiv) return;

  if (!data || data.ok !== true) {
    const msg = data && data.error ? data.error : "Unknown error";
    contentDiv.innerHTML = `<div class="result-card" data-tone="danger"><p class="error-msg">${escapeHtml(msg)}</p></div>`;
    return;
  }

  const history = Array.isArray(data.history) ? data.history : [];
  if (!history.length) {
    contentDiv.innerHTML = `
      <div class="empty-state">
        <p>No reports yet. Run an email, link, document, or image scan to generate exportable history.</p>
        <a href="/frontend/email-scan.html" class="btn btn-primary btn-sm">Analyze an email</a>
      </div>`;
    return;
  }

  contentDiv.innerHTML = `
    <div class="reports-count" style="margin-bottom:0.85rem;">${escapeHtml(history.length)} recorded scan${history.length === 1 ? "" : "s"}</div>
    <div class="history-list">
      ${history
        .slice()
        .reverse()
        .map((e) => {
          const t = String(e.type || "scan").toLowerCase();
          const ts = e.ts || "";
          const summary = e.summary || "";
          const riskScore = e.risk && e.risk.score != null ? Number(e.risk.score).toFixed(1) : "—";
          const riskLevel = e.risk && e.risk.level ? String(e.risk.level).toUpperCase() : "SIGNAL";
          return `
            <div class="history-item">
              <span class="history-type" data-type="${escapeHtml(t)}">${escapeHtml(t)}</span>
              <div class="history-main">
                <div class="history-summary">${escapeHtml(summary)}</div>
                <div class="history-ts">${escapeHtml(ts)}</div>
              </div>
              <div class="history-risk">
                <span>${escapeHtml(riskScore)}</span>
                <span class="result-pill" data-level="${escapeHtml(riskLevel)}">${escapeHtml(riskLevel)}</span>
              </div>
            </div>`;
        })
        .join("")}
    </div>
  `;
}

async function loadReports() {
  if (!contentDiv) return;
  contentDiv.innerHTML = `
    <div class="scanner-loader">
      <div class="scanner-ring" aria-hidden="true"></div>
      <span>Loading scan reports…</span>
    </div>`;

  try {
    const res = await fetch(`${API_BASE}/reports`, { method: "GET" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      lastData = null;
      renderReports({ ok: false, error: data.error || `HTTP error ${res.status}` });
      return;
    }
    lastData = data;
    renderReports(data);
  } catch (err) {
    lastData = null;
    renderReports({ ok: false, error: `Error connecting to backend: ${err.message}` });
  }
}

function downloadJson() {
  if (!lastData || lastData.ok !== true) {
    alert("Nothing to download yet. Please refresh.");
    return;
  }
  const blob = new Blob([JSON.stringify(lastData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `phishviz-reports-${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

if (refreshBtn) refreshBtn.addEventListener("click", loadReports);
if (downloadBtn) downloadBtn.addEventListener("click", downloadJson);

loadReports();
