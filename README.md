# Camera Web (ChromeOS-ready)

This folder contains a standalone website version of your camera app.

## Run locally

1. Open terminal in this `website` folder.
2. Run:

```bash
python -m http.server 8080
```

3. Open:

[http://localhost:8080](http://localhost:8080)

`localhost` is allowed for camera/mic access.

## Deploy for ChromeOS use

Host on any HTTPS static host (GitHub Pages, Netlify, Cloudflare Pages, etc).

Requirements:
- HTTPS
- Camera + microphone permissions in browser
- Chrome / ChromeOS browser

## Install as app on ChromeOS

When opened on HTTPS (or localhost), use the **Install** button or Chrome install prompt.

## Notes

- Videos save as `.webm` (best compatibility with ChromeOS browsers).
- Click any captured card to download it.
