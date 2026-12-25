const API_BASE = "";

const analyzeBtn = document.getElementById("analyzeBtn");
const imageInput = document.getElementById("imageInput");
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

async function readImageDimensions(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const width = img.naturalWidth || img.width;
      const height = img.naturalHeight || img.height;
      URL.revokeObjectURL(url);
      resolve({ width, height });
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

function renderStegoResult(data) {
  if (!data || data.ok !== true) {
    const msg = data && data.error ? data.error : "Unknown error";
    resultDiv.innerHTML = `<div class="result-card" data-tone="danger"><p class="error-msg">${escapeHtml(msg)}</p></div>`;
    return;
  }

  const stego = data.steganography || {};
  const signals = stego.signals || {};
  const meta = stego.metadata_flags || {};

  const signalsPretty = escapeHtml(JSON.stringify(signals, null, 2));
  const metaPretty = escapeHtml(JSON.stringify(meta, null, 2));

  resultDiv.innerHTML = `
    <div class="result-card">
      <div class="result-head">
        <div class="result-verdict">Steganography report</div>
        <span class="result-pill">SIGNAL ONLY</span>
      </div>
      <div class="result-section-label">Image signals</div>
      <pre class="code-block">${signalsPretty}</pre>
      <div class="result-section-label">Metadata flags</div>
      <pre class="code-block">${metaPretty}</pre>
    </div>
  `;
}

async function scanImage() {
  const file = imageInput && imageInput.files ? imageInput.files[0] : null;
  if (!file) {
    resultDiv.innerHTML = `<div class="result-card" data-tone="amber"><p class="error-msg" style="color:#ffd38c;">Choose an image file before scanning.</p></div>`;
    if (imageInput) imageInput.focus();
    return;
  }

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = "Scanning…";
  resultDiv.innerHTML = `
    <div class="scanner-loader">
      <div class="scanner-ring" aria-hidden="true"></div>
      <span>Inspecting image dimensions and metadata…</span>
    </div>`;

  try {
    const head_base64 = await readFileHeadBase64(file, 4096);
    let width;
    let height;
    try {
      const dims = await readImageDimensions(file);
      width = dims.width;
      height = dims.height;
    } catch (_) {
      width = undefined;
      height = undefined;
    }

    const payload = {
      filename: file.name,
      mime: file.type || "",
      size_bytes: file.size,
      width,
      height,
      head_base64
    };

    const res = await fetch(`${API_BASE}/stego-scan`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      renderStegoResult({ ok: false, error: data.error || `HTTP error ${res.status}` });
      return;
    }

    renderStegoResult(data);
  } catch (err) {
    renderStegoResult({ ok: false, error: `Error connecting to backend: ${err.message}` });
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Scan image";
  }
}

if (analyzeBtn && imageInput && resultDiv) {
  analyzeBtn.addEventListener("click", scanImage);
}
