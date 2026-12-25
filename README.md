# PhishViz — Advanced Phishing Detection System

PhishViz is a web-based, detection-only phishing analysis platform covering suspicious emails, URLs, documents, and images. It combines a trained machine learning classifier, rule-based URL heuristics, optional real-time reputation checks, and a transparent weighted risk scoring engine inside a clean, responsive web interface.

## Features

- **Landing Page & Quick URL Check**: Unified overview with an interactive **Risk Engine Specimen** (`50%` email, `25%` link, `25%` document), live status telemetry, and an inline quick URL scanner.
- **Email Analyzer** (`50%` risk weight): ML-powered email classification (`safe`, `suspicious`, `phishing`) with confidence percentage and weighted risk bar.
- **Link Detector** (`25%` risk weight): Rule-based URL heuristic checks with optional real-time reputation aggregation (Google Safe Browsing, VirusTotal, PhishTank).
- **Document Scanner** (`25%` risk weight): Detection-only inspection for double extensions, signature mismatches, size anomalies, suspected macros, and embedded URLs — uploaded files are never executed.
- **Steganography Kit** (separate signal report): Image dimension, EXIF/metadata, and anomaly signal extraction reported separately from the 0–100 phishing score.
- **Threat Dashboard**: Live session statistics (`Total`, `High`, `Medium`, `Low`) and newest-first recent activity feed.
- **Scan Reports**: Full session history with one-click JSON export.

## Risk Scoring Engine

Defined in `modules/risk_engine/score.py`, PhishViz combines channel scores using fixed weights:

| Channel | Weight | Thresholds |
| --- | --- | --- |
| Email ML classification | `50%` | `0 – 39.9` **LOW** |
| Link heuristics & reputation | `25%` | `40 – 69.9` **MEDIUM** |
| Document checks | `25%` | `70 – 100` **HIGH** |

Steganography signals stay intentionally separate as forensic metadata clues rather than contributing to the weighted phishing score.

## Project Structure

### Backend
- `app.py` — Flask server, static routing, session history, and API endpoints
- `ml.py` — Machine learning model training and evaluation
- `ml_model.pkl` — Trained scikit-learn email classification model
- `generator.py` — Training/testing dataset utilities
- `dataset.csv` — Email classification dataset
- `requirements.txt` — Python dependencies

### Detection Modules (`modules/`)
- `email_analyzer/` — ML email prediction (`predict.py`)
- `link_detector/` — URL heuristic checks, reputation aggregation, and verdict generation (`url_checks.py`, `url_reputation.py`, `verdict.py`)
- `document_scanner/` — File validation, macro detection, and embedded URL extraction (`file_checks.py`, `macro_scan.py`, `embedded_links.py`)
- `steganography_kit/` — Image signal and metadata inspection (`image_analysis.py`, `metadata_check.py`)
- `risk_engine/` — Weighted 0–100 risk score calculation (`score.py`)

### Frontend (`frontend/`)
- **Pages**:
  - `index.html` — Redesigned landing page with quick URL scan & interactive Risk Engine Specimen
  - `email-scan.html` — Email Analyzer workbench
  - `link-scan.html` — Link Detector workbench
  - `document-scan.html` — Document Scanner workbench
  - `stego-kit.html` — Steganography Kit workbench
  - `dashboard.html` — Threat Dashboard
  - `reports.html` — Scan Reports & JSON export
- **Stylesheets (`frontend/css/`)**:
  - `landing.css` — Landing page oceanic command-optic design system
  - `app-shell.css` — Shared design system and responsive layout across all scanner, dashboard, and report pages
- **Scripts (`frontend/js/`)**:
  - `landing.js` — Interactive Risk Engine Specimen, quick URL check, live status, and scroll reveals
  - `nav.js` — Shared sticky header and accessible mobile navigation drawer
  - `email.js`, `link.js`, `document.js`, `stego.js`, `dashboard.js`, `reports.js` — Scanner API integration and verdict rendering
- **Assets (`frontend/assets/images/`)**: `logo.jpeg`, `worldmap.jpeg`, `email.jpeg`, `link.jpeg`, `doc.jpeg`, `lock.jpeg`

## Installation & Setup

### Prerequisites
- Python 3.8+
- Dependencies listed in `requirements.txt` (`flask`, `flask-cors`, `scikit-learn`, `pandas`, etc.)

### Run Locally

```bash
git clone https://github.com/ManojKumar-Botsa/PhizViz.git
cd PhizViz
pip install -r requirements.txt
python app.py
```

Open `http://localhost:5000` in your browser.

## API Endpoints

- `POST /analyze-email` — Analyze raw email text (`{ "email": "..." }`)
- `POST /scan-link` — Analyze a URL (`{ "url": "https://..." }`)
- `POST /scan-document` — Inspect document metadata and first 4 KB header bytes
- `POST /stego-scan` — Extract image steganography signals and metadata flags
- `GET /dashboard` — Return session totals and recent scans
- `GET /reports` — Return full session scan history

## Security Notes

- Detection-only: uploaded documents and images are never opened or executed on the server.
- Submitted URLs are never rendered or navigated to in the browser.
- Add rate limiting, persistent storage, and HTTPS before production deployment.

## License

This project is intended for educational and research purposes.
