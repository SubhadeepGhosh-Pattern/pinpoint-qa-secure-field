# pinpoint-qa-secure-field

A tiny static page for the PinPoint QA bot (Pattern Creative QA). Teammates type a secret — the QA team password or a Figma personal access token — into one field. A form-filler submits that value to a receiver the bot is already running on the same computer.

Live page: https://subhadeepghosh-pattern.github.io/pinpoint-qa-secure-field/

## What this is

This repository is a public GitHub Pages site with a single HTML form. There is no app server here. The page only exists so a local bot can open it, fill the field, and POST the value to loopback on the user’s machine.

## Security model

- **No backend.** The site is static (`index.html`, `app.js`, `style.css`). GitHub Pages hosts files; it never receives the secret.
- **No storage.** The page does not use cookies, `localStorage`, `sessionStorage`, `fetch`, or XHR. It does not log the value.
- **Loopback only.** Submit is a top-level form POST to `http://127.0.0.1:<port>/`. The host is hardcoded in `app.js` and cannot be changed with a URL parameter.
- **Tight CSP.** A meta Content-Security-Policy allows same-origin scripts and styles, forbids everything else by default, and restricts `form-action` to `http://127.0.0.1:*`. `base-uri` and `frame-ancestors` are `'none'`. Referrers are disabled (`no-referrer`).
- **Nothing is saved in this repo.** Values are written by the local PinPoint QA receiver (typically to a locked file for one run), not by this page.

## URL parameters

| Parameter | Effect |
| --- | --- |
| `?port=NNNN` | Port of the local receiver. Digits only, range **1024–65535**. Default **8765**. Any other value (missing, non-digits, out of range) falls back to **8765**. |
| `?label=...` | Optional visible label text (set with `textContent`, max 60 characters). Changes only the label next to the field — not the field name, destination, or anything else. |

Examples:

- `https://subhadeepghosh-pattern.github.io/pinpoint-qa-secure-field/`
- `https://subhadeepghosh-pattern.github.io/pinpoint-qa-secure-field/?port=9001`
- `https://subhadeepghosh-pattern.github.io/pinpoint-qa-secure-field/?label=Figma%20token`
