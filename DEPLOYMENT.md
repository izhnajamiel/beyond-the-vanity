# Beyond the Vanity production deployment

Production uses the `updated-version` branch. A push builds the Next.js standalone
runtime in an isolated GitHub Actions job and verifies the homepage, dashboard
filtering, and Data Management against a disposable MySQL fixture. The original
app files are unchanged by the build.

After verification, the deploy job checks the branch head, uploads one immutable
artifact to the existing private S3 release prefix, and invokes the project's fixed
SSM command on the existing shared EC2. The host verifies the checksum and release
identity, starts the candidate through the existing restricted service, and checks
both HTTPS hostnames before recording success. A failed activation restores the
prior release. The host keeps the active and previous automated releases as well
as the original operator rollback release.

The application still uses the TLS-only reader for the existing
`2026_3dsa_5_beyondthevanity` RDS schema. CI uses a separate database fixture.
Production deploys skip database changes. Migration files under
`deploy/migrations` block production deployment until the SQL has a separately
reviewed rollout.

Use the workflow summary to find the SSM command ID. For a transient failure at
the current branch head, rerun all jobs so the artifact and command use the same
run attempt. Host runner updates are separate operator changes.
