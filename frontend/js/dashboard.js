const API_BASE = "";

const statsDiv = document.getElementById("dashboardStats");
const historyDiv = document.getElementById("dashboardHistory");

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function renderDashboard(data) {
  if (!statsDiv || !historyDiv) return;

  if (!data || data.ok !== true) {
    const msg = data && data.error ? data.error : "Unknown error";
    statsDiv.innerHTML = `<div class="panel"><div class="result-card" data-tone="danger"><p class="error-msg">${escapeHtml(msg)}</p></div></div>`;
    historyDiv.innerHTML = "";
    return;
  }

  const stats = data.stats || {};
  const total = stats.total ?? 0;
  const high = stats.HIGH ?? 0;
  const medium = stats.MEDIUM ?? 0;
  const low = stats.LOW ?? 0;

  statsDiv.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-label">Total scans</div>
        <div class="stat-value">${escapeHtml(total)}</div>
      </div>
      <div class="stat-card" data-tone="danger">
        <div class="stat-label">High risk</div>
        <div class="stat-value">${escapeHtml(high)}</div>
      </div>
      <div class="stat-card" data-tone="amber">
        <div class="stat-label">Medium risk</div>
        <div class="stat-value">${escapeHtml(medium)}</div>
      </div>
      <div class="stat-card" data-tone="safe">
        <div class="stat-label">Low risk</div>
        <div class="stat-value">${escapeHtml(low)}</div>
      </div>
    </div>
  `;

  const items = Array.isArray(data.recent) ? data.recent : [];
  if (!items.length) {
    historyDiv.innerHTML = `
      <div class="panel">
        <div class="empty-state">
          <p>No scans logged in this session yet. Run an email, link, document, or image check to populate telemetry.</p>
          <a href="/frontend/link-scan.html" class="btn btn-primary btn-sm">Scan a link</a>
        </div>
      </div>`;
    return;
  }

  historyDiv.innerHTML = `
    <div class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Recent activity</h2>
          <p class="panel-subtitle">Showing the latest ${escapeHtml(items.length)} logged scan${items.length === 1 ? "" : "s"}.</p>
        </div>
        <a href="/frontend/reports.html" class="text-link">View full reports</a>
      </div>
      <div class="history-list">
        ${items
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
    </div>
  `;
}

async function loadDashboard() {
  if (!statsDiv || !historyDiv) return;

  statsDiv.innerHTML = `
    <div class="scanner-loader" style="margin-bottom:1rem;">
      <div class="scanner-ring" aria-hidden="true"></div>
      <span>Loading session telemetry…</span>
    </div>`;
  historyDiv.innerHTML = "";

  try {
    const res = await fetch(`${API_BASE}/dashboard`, { method: "GET" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      renderDashboard({ ok: false, error: data.error || `HTTP error ${res.status}` });
      return;
    }
    renderDashboard(data);
  } catch (err) {
    renderDashboard({ ok: false, error: `Error connecting to backend: ${err.message}` });
  }
}

loadDashboard();
