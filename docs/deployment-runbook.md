# Local deployment and QA runbook

## Smoke test

From the repository root:

```bash
python3 -m http.server 8765
```

In a second shell:

```bash
for path in / /toolkit/ /about/ /privacy/ /terms/ /disclosure/ /corrections/ /robots.txt /sitemap.xml /downloads/compromisly-negotiation-prep.md /this-route-should-404; do
  curl -sS -o /dev/null -w "%{http_code} $path\n" "http://127.0.0.1:8765$path"
done
```

Expected: all named pages return 200 from the local server. The `python3` server does not reproduce Netlify's 404 status for the final path; verify the deployed host separately.

## Broken local links

Use this read-only checker from the repository root:

```bash
python3 - <<'PY'
import os, re
errors = []
for root, dirs, files in os.walk('.'):
    if '.git' in root:
        continue
    for name in files:
        if not name.endswith('.html'):
            continue
        page = os.path.join(root, name)
        rel_dir = os.path.dirname(os.path.relpath(page, '.'))
        text = open(page, encoding='utf-8').read()
        for attr in ('href', 'src'):
            for match in re.finditer(rf'{attr}="([^"]+)"', text):
                url = match.group(1).split('#', 1)[0]
                if not url or url.startswith(('http://', 'https://', 'mailto:', 'tel:', '/')):
                    continue
                target = os.path.normpath(os.path.join('.', rel_dir, url))
                if not os.path.exists(target):
                    errors.append(f'{page}: {url}')
if errors:
    print('\n'.join(errors))
    raise SystemExit(1)
print('No broken relative links found.')
PY
```

## Manual browser QA

- Header opens and closes with a keyboard and has a visible focus state.
- Every form has required fields, a consent checkbox where appropriate, and a visually hidden honeypot.
- The primary CTA is clear above the fold and repeated after product context.
- Text remains readable at narrow widths; no horizontal scroll at 320px.
- `prefers-reduced-motion: reduce` disables reveal motion.
- Image has explicit dimensions and descriptive alt text.
- Random unknown URLs use the branded 404 page on Netlify.

## Production checks

- `curl -I https://compromisly.com/` returns 200 and HTTPS.
- `curl -I https://compromisly.com/a-path-that-does-not-exist` returns 404.
- Confirm security headers from `netlify.toml` are present.
- Submit the list and correction forms; confirm entries and redirect behavior in Netlify.
- Confirm the analytics event contract before enabling a vendor script.
