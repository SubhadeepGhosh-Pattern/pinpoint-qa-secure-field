# Local tests

No secrets. `submit.spec.mjs` serves the page, listens on `127.0.0.1:8765` and `:9001`, fills `#secret` with `dummy-test-123`, and checks the POST body plus `?port=` handling.

```bash
npm install --prefix tests
node tests/submit.spec.mjs
```
