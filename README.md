# ⚡ Minimalist URL Shortener (ShortURL)

A minimalist, high-performance **URL Shortener** built with **Flask**, **SQLite**, and **SQLAlchemy**. Designed with a clean **monochrome white & black aesthetic** with an electric blue accent, live micro-interactions, and ready for instant deployment to **Vercel**.

---

## 🌟 Features

- **Local SQLite Database**: Stores and retrieves shortened URLs instantly with zero external dependencies.
- **Minimalist Monochrome UI**: Clean white background, bold black typography, and an electric blue accent.
- **Live Micro-interactions**:
  - Confetti burst celebration upon generating short links.
  - Interactive Copy button with animated checkmark and haptic toast.
  - Instant QR Code modal with downloadable PNG.
  - Direct link preview and one-click test redirect.
- **Custom Slug Prefix + Unique ID**: Provide descriptive topic/name prefixes automatically paired with collision-resistant unique IDs (e.g. `short.link/github-repo-58myU`).
- **Fast 302 Redirects**: Instant redirection with automatic click count updates.
- **Vercel Ready**: Includes `vercel.json` for one-click hosting.

---

## 📁 Project Structure

```text
urlShort/
├── app.py                  # Flask backend & SQLite database
├── models.py               # SQLAlchemy URL model
├── requirements.txt        # Python dependencies (Flask, SQLAlchemy, python-dotenv)
├── .env                    # Local environment config
├── vercel.json             # Vercel deployment configuration
├── api/
│   └── index.py            # Vercel serverless function entry point
├── README.md               # Documentation
├── templates/
│   ├── index.html          # Minimalist UI template
│   └── 404.html            # Custom 404 not found page
└── static/
    ├── style.css           # White & black monochrome CSS design system
    └── script.js           # Client-side micro-interactions & API logic
```

---

## 🚀 Running Locally

### 1. Install Dependencies
```bash
pip3 install -r requirements.txt
```

### 2. Start the Application
```bash
python3 app.py
```

Open `http://localhost:5001` (or `http://127.0.0.1:5001`) in your browser.

---

## ☁️ Deploying to Vercel

This repository includes a pre-configured `vercel.json` file.

1. Deploy directly from the project directory:
   ```bash
   vercel
   ```
