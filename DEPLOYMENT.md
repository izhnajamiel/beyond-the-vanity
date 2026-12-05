# Production deployment

GitHub Actions builds and verifies the Next.js export from website/out after a push to main or a manual run from main.
The live site is https://beyondthevanity.space/. The x86-64 shared UST EC2 is i-068efaae507c5294d in us-east-1.
The project folder is 2026_3dsa_5_beyondthevanity. Nginx serves the current release under /srv/ust-paid-sites/beyondthevanity/ci-current/site.

The workflow uploads an immutable, checksummed archive to this project's private S3 path.
Its OIDC role can invoke only UST-Paid-beyondthevanity-DeployProduction on the shared instance.
A root-owned runner checks the package, switches the release pointer atomically, verifies both HTTPS hostnames,
and retains the current and immediate previous verified CI releases. The original release is kept for recovery.

The existing MySQL schema is `2026_3dsa_5_beyondthevanity`. The static deployment skips database changes.
SQL dumps are excluded. If deploy/migrations contains files, CI stops before upload until a scoped migrator
and reviewed migration process are configured.

## MySQL-backed reporting

The public pages fetch dashboard metrics and browsing records from the same-origin
`/api/vanity/dashboard` and `/api/vanity/management` endpoints at runtime. The
frontend can display a labeled bundled CSCP snapshot while the API is unavailable.
The public record browser supports reading, search, and filters over a bounded
sample. The original save/delete handlers are placeholders and have no production
write permissions.

The separate `ust-beyondthevanity-data.service` runs `deploy/mysql-api/server.py`
on EC2 loopback port 8461. Nginx proxies the public GET/HEAD routes on the two
site hostnames. Use the project-only MySQL account and certificate-verified TLS.
Systemd loads the server-only database profile from
`/etc/beyondthevanity-data/mysql.json`. Keep it outside the release artifact.

Run `python deploy/mysql-api/load_data.py --validate-files` to check the
commit's CSCP exports. The operator-only loader defaults to a read-only preflight
and limits seeding to empty source tables in this project schema. It requires a
verified backup before writes. The frontend workflow does not run the loader or
change the trusted API service. Verify both API responses against the expected
RDS counts after a service update.

Open the Actions run summary to check package size, the SSM command ID, and the verified public revision.
After resolving a failed run, rerun all jobs or dispatch from the head of main.
A staged release that fails HTTPS checks restores the previous release. To roll back a healthy release,
revert the affected commit on main and confirm the new run's public revision.
