#!/usr/bin/env python3
"""Cache-busting for the site's local CSS and JavaScript.

Hashes every file in css/ and js/ and writes that hash as ?v=<hash> onto each local
css/ and js/ link in the HTML pages, so browsers refetch a file only when it changed.

	python scripts/stamp_versions.py           rewrite the pages
	python scripts/stamp_versions.py --check   change nothing; exit 1 if any page is stale

The pre-commit hook in .githooks runs this automatically (see .githooks/pre-commit).
"""
import hashlib
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LINK = re.compile(rb'((?:href|src)="/?(?:css|js)/[^"?]+)(?:\?v=[^"]*)?"')


def site_version() -> str:
	digest = hashlib.sha256()
	for folder, suffix in (("css", ".css"), ("js", ".js")):
		for file in sorted((ROOT / folder).glob("*" + suffix)):
			digest.update(f"{folder}/{file.name}\0".encode())
			# Ignore line endings so the hash matches on Windows and Linux checkouts.
			digest.update(file.read_bytes().replace(b"\r\n", b"\n"))
			digest.update(b"\0")
	return digest.hexdigest()[:8]


def main() -> int:
	check_only = "--check" in sys.argv[1:]
	version = site_version().encode()
	stale = []
	for page in sorted(ROOT.glob("*.html")):
		original = page.read_bytes()
		updated = LINK.sub(lambda m: m.group(1) + b"?v=" + version + b'"', original)
		if updated != original:
			stale.append(page.name)
			if not check_only:
				page.write_bytes(updated)

	if check_only and stale:
		print(f"Stale ?v= stamps in: {', '.join(stale)}. Run: python scripts/stamp_versions.py")
		return 1
	if stale:
		print(f"Stamped ?v={version.decode()} in: {', '.join(stale)}")
	else:
		print(f"?v={version.decode()} is already current")
	return 0


if __name__ == "__main__":
	sys.exit(main())
