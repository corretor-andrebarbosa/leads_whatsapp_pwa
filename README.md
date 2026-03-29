# Leads WhatsApp PWA

A lightweight Progressive Web App that converts text and images into
clickable WhatsApp deep links — sending leads directly into a WhatsApp
conversation with a single tap. No phone number saving required.

Built for real estate agents, local businesses, and sales teams running
WhatsApp-based funnels.

---

## Features

- Generate instant WhatsApp links from any text or image input
- One-tap contact — no need to save numbers on the visitor's phone
- Installable on Android and iOS like a native app
- Works offline after first load (Service Worker + Web App Manifest)
- OCR support via Tesseract.js — extract text from images automatically
- Zero backend required — runs entirely in the browser
- Lightweight: a single HTML file + manifest + service worker

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | HTML5, CSS3, Vanilla JavaScript |
| PWA | Web App Manifest, Service Worker (sw.js) |
| OCR | Tesseract.js |
| Hosting | GitHub Pages / Netlify / Vercel (any static host with HTTPS) |

---

## How to install (5 minutes)

1. Fork or clone this repository
2. Deploy to any static HTTPS host:
   - **GitHub Pages**: Settings → Pages → Deploy from branch `main`
   - **Netlify**: drag-and-drop the folder at netlify.com/drop
   - **Vercel**: import repo at vercel.com
3. Open the published URL on your mobile device
4. Install as an app:
   - **Android (Chrome)**: menu ⋮ → "Add to Home Screen"
   - **iPhone (Safari)**: Share → "Add to Home Screen"

> Note: OCR (Tesseract) requires HTTPS or localhost to function.

---

## Use case example

A real estate broker shares the PWA link in their Instagram bio.
A potential buyer opens it, sees the property details, taps the button,
and lands directly in a WhatsApp conversation with the broker —
no friction, no number-saving, no app download required.

---

## License

MIT — free to use, modify, and distribute.
