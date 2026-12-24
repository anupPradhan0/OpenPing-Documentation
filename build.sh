#!/bin/sh
# Builds the static site in dist/ for Vercel.
set -e
rm -rf dist export.zip
npx --yes mint@4.3.205 export --output export.zip
if command -v unzip >/dev/null; then unzip -q export.zip -d dist; else python3 -m zipfile -e export.zip dist; fi
# Launchers for offline use.
rm -f export.zip dist/serve.js dist/README.md "dist/Start Docs.bat" "dist/Start Docs.command"
# The export has a placeholder where the site address belongs.
find dist -name '*.html' -exec sed -i 's|https://local\.|https://docs.openping.in|g' {} +
