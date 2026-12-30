# 2. Versions on GitHub, site on Cloudflare

**Context:** a mistake must not reach the site, and any change must be reversible.

**Decision:** the GitHub version is the one that counts. When `main` changes, GitHub Actions runs the check and publishes the site to Cloudflare, as `.github/workflows/publish.yml` says.

**Consequences:** a site that fails the check isn't published, and the one that is live stays up. Nothing is changed directly on Cloudflare.
