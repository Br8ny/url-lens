# URL Lens

Paste a link. Get a plain-language read of the red flags in it — before you click.

URL Lens is a small, free, open-source web tool that inspects a URL for common
phishing and suspicious-pattern problems. Everything happens in your browser:
the address is never sent to a server, and there are no analytics or tracking
scripts.

## Why

Phishing links often look normal at a glance but hide a credential field, an IP
host, a punycode domain, a non-standard port, or a redirect that leaves the
site you think you are on. URL Lens surfaces those patterns in plain language
instead of making you decode a URL yourself.

## Run it

No build step and no dependencies.

- Open `index.html` in a browser, or
- serve the folder: `python -m http.server 8000` then visit
  `http://localhost:8000/`.

## What it checks

- HTTP vs HTTPS (unencrypted traffic)
- Username/password embedded in the URL
- IP addresses as the host
- Punycode (`xn--`) domains and mixed-script/homoglyph hosts
- Non-standard ports
- Heavy percent-encoding and encoded traversal/null sequences in the path
- Parent-directory (`..`) segments
- Redirect parameters that point to a different host
- Unusually long URLs and very long domains

Results are grouped into **Critical**, **Warning** and **Info**, with a short
plain-language explanation for each. A **Copy report** button exports a
text summary you can paste into a chat or ticket.

## Batch mode

Paste several links, one per line, into the same box. URL Lens inspects each
one and shows a table with the result per link plus the individual flags.
Use **Details** on a row to inspect that link in full, and **Copy report** to
export the whole batch as text.

## Quiz

Open `quiz.html` for a short multiple-choice quiz on common URL tricks. Each
answer gets a plain-language explanation, and the final screen shows your
score. It is educational, not a security assessment.

## Privacy

URL Lens makes no network requests. It is a static page plus a small script;
the URL stays on your device. There is no account, no storage and no tracking.

## Limitations

This is a pattern checker, not a security verdict. It does **not**:

- scan files or URLs for malware,
- query threat-intelligence or domain-reputation services,
- guarantee that a clean result means a site is safe.

Use it as one more layer of caution, not as proof.

## Development

```
url-lens/
  index.html          page shell (single + batch inspection)
  quiz.html           interactive red-flag quiz
  assets/lens.js      pure inspection logic (browser + Node)
  assets/app.js       inspection UI, including batch mode
  assets/style.css    inspection page styling
  assets/quiz.js      quiz UI
  assets/quiz-data.js quiz questions (shared with tests)
  assets/quiz.css     quiz styling
  tests/lens.test.js  node:test suite for URL checks
  tests/quiz.test.js  quiz data integrity tests
  package.json        test script
```

Run the tests:

```bash
npm test
```

Requires Node 20 or newer (uses the built-in test runner). The logic is
dependency-free, so the browser build has no package installation either.

## Deploy

The included GitHub Actions workflow publishes the static site to GitHub Pages
from the repository root. No build command is needed.

## License

MIT — see [LICENSE](LICENSE).
