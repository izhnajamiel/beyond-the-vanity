#!/usr/bin/env python3
"""Package and install the Beyond the Vanity Next.js runtime."""
import contextlib
import hashlib
import io
import json
import os
from pathlib import Path, PurePosixPath
import posixpath
import re
import shutil
import stat
import subprocess
import sys
import tarfile
import tempfile

PROJECT = "beyondthevanity"
REPOSITORY_ID = "1454703743"
REF = "refs/heads/updated-version"
BASE = Path("/srv/beyondthevanity-direct")
SHARED_RUNNER = Path("/usr/local/lib/ust-paid-sites/deploy_pending_static.py")
SERVICE = "ust-beyondthevanity-direct.service"
MAX_ARCHIVE = 64 * 1024**2
MAX_EXPANDED = 256 * 1024**2
MAX_MEMBERS = 14000
IDENTITY = re.compile(r"[0-9a-f]{40}")
RUN = re.compile(r"[1-9][0-9]{0,19}")
ATTEMPT = re.compile(r"[1-9][0-9]{0,3}")
GENERATION = re.compile(r"ci-[0-9a-f]{40}-[1-9][0-9]{0,19}-[1-9][0-9]{0,3}")
HOSTS = ("beyondthevanity.space", "www.beyondthevanity.space")
ROUTES = ("/", "/dashboard", "/data-management")


def identity(revision, run, attempt):
    if not (IDENTITY.fullmatch(revision) and RUN.fullmatch(run) and ATTEMPT.fullmatch(attempt)):
        raise ValueError("Invalid release identity")
    return {
        "format": 2, "project": PROJECT, "repository_id": REPOSITORY_ID,
        "ref": REF, "revision": revision, "run_id": run, "run_attempt": attempt,
    }


def archive_path(name):
    path = PurePosixPath(name)
    if (name != path.as_posix() or len(name) > 350 or "\\" in name
            or any(ord(char) < 32 for char in name)
            or path.parts[:1] != ("app",)
            or any(part in ("..", ".git") or part.startswith(".env") for part in path.parts)
            or path.parts[1:3] == (".next", "cache")):
        raise ValueError("Unexpected runtime archive path")
    return path


def validate(archive, expected):
    if archive.stat().st_size > MAX_ARCHIVE:
        raise ValueError("Compressed runtime exceeds 64 MiB")
    with tarfile.open(archive, "r:gz") as package:
        seen = {}
        expanded = 0
        manifest = None
        for member in package:
            if member.name in seen or len(seen) >= MAX_MEMBERS:
                raise ValueError("Duplicate member or too many archive members")
            seen[member.name] = member.type
            if member.name == "manifest.json":
                if not member.isfile() or not 0 < member.size <= 4096:
                    raise ValueError("Invalid runtime manifest")
                manifest = json.load(package.extractfile(member))
                continue
            path = archive_path(member.name)
            if member.issym():
                target = member.linkname
                if not target or target.startswith("/") or "\\" in target:
                    raise ValueError("Unexpected runtime symlink target")
                archive_path(posixpath.normpath(posixpath.join(str(path.parent), target)))
            elif not (member.isfile() or member.isdir()):
                raise ValueError("Unsupported runtime member type")
            if member.isfile():
                expanded += member.size
            if expanded > MAX_EXPANDED:
                raise ValueError("Expanded runtime exceeds 256 MiB")
        if manifest != expected or seen.get("app/server.js") not in (tarfile.REGTYPE, tarfile.AREGTYPE):
            raise ValueError("Artifact identity or app entry mismatch")
        for name in seen:
            if any(parent.as_posix() in seen and seen[parent.as_posix()] != tarfile.DIRTYPE
                   for parent in PurePosixPath(name).parents):
                raise ValueError("Archive members must not traverse links")


def package_runtime(root, archive):
    root = root.resolve(strict=True)
    expected = identity(os.environ["GITHUB_SHA"], os.environ["GITHUB_RUN_ID"], os.environ["GITHUB_RUN_ATTEMPT"])
    if os.environ["GITHUB_REF"] != REF:
        raise ValueError("Unexpected production branch")
    archive.parent.mkdir(parents=True, exist_ok=True)
    with tarfile.open(archive, "w:gz", compresslevel=5) as output:
        raw = (json.dumps(expected, sort_keys=True) + "\n").encode()
        manifest = tarfile.TarInfo("manifest.json")
        manifest.mode, manifest.size = 0o644, len(raw)
        output.addfile(manifest, io.BytesIO(raw))

        def add(path, name):
            archive_path(name)
            st = path.lstat()
            item = tarfile.TarInfo(name)
            if stat.S_ISLNK(st.st_mode):
                item.type, item.linkname = tarfile.SYMTYPE, os.readlink(path)
                output.addfile(item)
            elif stat.S_ISDIR(st.st_mode):
                item.type, item.mode = tarfile.DIRTYPE, 0o755
                output.addfile(item)
                for child in sorted(path.iterdir()):
                    add(child, f"{name}/{child.name}")
            elif stat.S_ISREG(st.st_mode):
                item.size, item.mode = st.st_size, 0o755 if st.st_mode & 0o111 else 0o644
                with path.open("rb") as source:
                    output.addfile(item, source)
            else:
                raise ValueError("Unexpected runtime input type")

        add(root, "app")
    validate(archive, expected)
    print(f"Checked runtime archive: {archive.stat().st_size} bytes")


def run(args, **kwargs):
    return subprocess.run(args, check=True, timeout=35, **kwargs)


def replace_file(path, data):
    with tempfile.NamedTemporaryFile(dir=BASE, delete=False) as stream:
        stream.write(data)
        os.fchmod(stream.fileno(), 0o644)
    os.replace(stream.name, path)


def select_release(path):
    if path.parent != BASE / "releases" or not path.is_dir() or path.is_symlink():
        raise ValueError("Unexpected release path")
    candidate = BASE / ".current.next"
    candidate.unlink(missing_ok=True)
    candidate.symlink_to(path, target_is_directory=True)
    os.replace(candidate, BASE / "current")


def page(host, route, revision=None):
    url = f"https://{host}{route}" if host else f"http://127.0.0.1:8462{route}"
    command = ["curl", "--noproxy", "*", "--fail", "--silent", "--show-error", "--max-time", "13"]
    if host:
        command += ["--resolve", f"{host}:443:127.0.0.1", "-i"]
    response = subprocess.check_output(command + [url], timeout=15)
    if revision and f"x-ust-revision: {revision}\r\n".encode() not in response.lower():
        raise ValueError("Public revision check failed")
    if b"<!doctype html>" not in response.lower() or b"Application error:" in response:
        raise ValueError("Unexpected web response")


def reload_site():
    run(["nginx", "-t"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    run(["systemctl", "reload", "nginx"], stdout=subprocess.DEVNULL)
    import time
    time.sleep(1)


def deploy(key, digest, revision, run_id, attempt):
    import fcntl
    import runpy
    import time

    expected = identity(revision, run_id, attempt)
    if key != f"paid-sites/{PROJECT}/{revision}/{run_id}-{attempt}.tar.gz" or not re.fullmatch(r"[0-9a-f]{64}", digest):
        raise ValueError("Invalid project artifact key or digest")
    phase = "preflight"
    try:
        with (BASE / "deploy.lock").open("a") as lock:
            fcntl.flock(lock.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            current = BASE / "current"
            header = BASE / "active-revision.conf"
            state = BASE / "deployment.json"
            previous = current.resolve(strict=True)
            if not current.is_symlink() or previous.parent != BASE / "releases":
                raise ValueError("Invalid active release")
            old_header = header.read_bytes()
            if not re.fullmatch(rb"add_header X-UST-Revision [0-9a-f]{40} always;\n", old_header):
                raise ValueError("Invalid active revision metadata")
            old_revision = old_header.split()[2].decode()
            if state.is_file():
                previous_state = json.loads(state.read_text())
                if (int(run_id), int(attempt)) < (int(previous_state["run_id"]), int(previous_state["run_attempt"])):
                    print("DEPLOY_STATUS stale")
                    return
            if old_revision == revision:
                for host in HOSTS:
                    page(host, "/", revision)
                print("MIGRATION_STATUS skipped")
                print("DEPLOY_STATUS already-active")
                return
            if shutil.disk_usage(BASE).free < 3 * MAX_EXPANDED:
                raise ValueError("Insufficient disk space for a new release and recovery")
            target = BASE / "releases" / f"ci-{revision}-{run_id}-{attempt}"
            if target.exists() or target.is_symlink():
                raise ValueError("Immutable release already exists")

            with tempfile.TemporaryDirectory(prefix=".deployment-", dir=BASE) as work:
                scratch = Path(work)
                archive = scratch / "site.tar.gz"
                phase = "download"
                downloader = runpy.run_path(str(SHARED_RUNNER))
                downloader["download"](key, archive)
                phase = "validation"
                with archive.open("rb") as stream:
                    if hashlib.file_digest(stream, "sha256").hexdigest() != digest:
                        raise ValueError("Artifact SHA-256 mismatch")
                validate(archive, expected)
                with tarfile.open(archive, "r:gz") as package:
                    package.extractall(scratch, filter="data")
                payload = scratch / "app"
                for path in payload.rglob("*"):
                    if path.is_symlink() and not path.resolve(strict=True).is_relative_to(payload):
                        raise ValueError("Runtime dependency escapes the release root")
                os.replace(payload, target)

            phase = "activation"
            select_release(target)
            try:
                run(["systemctl", "restart", SERVICE])
                phase = "health"
                for tries in range(4):
                    try:
                        page(None, "/")
                        break
                    except (OSError, subprocess.SubprocessError, ValueError):
                        if tries == 3:
                            raise
                        time.sleep(1)
                for route in ROUTES[1:]:
                    page(None, route)
                replace_file(header, f"add_header X-UST-Revision {revision} always;\n".encode())
                reload_site()
                for host in HOSTS:
                    for route in ROUTES:
                        page(host, route, revision)
                replace_file(state, (json.dumps(expected, sort_keys=True) + "\n").encode())
            except BaseException:
                select_release(previous)
                replace_file(header, old_header)
                run(["systemctl", "restart", SERVICE])
                reload_site()
                page(HOSTS[0], "/", old_revision)
                raise
            for release in (BASE / "releases").iterdir():
                if (release not in (target, previous) and GENERATION.fullmatch(release.name)
                        and release.is_dir() and not release.is_symlink()):
                    with contextlib.suppress(OSError):
                        shutil.rmtree(release)
            print("MIGRATION_STATUS skipped")
            print("DEPLOY_STATUS activated")
    except Exception as error:
        print(f"DEPLOY_STATUS failed-{phase}", flush=True)
        print(f"Trusted deployment diagnostic: {type(error).__name__}", file=sys.stderr)
        raise SystemExit(1)


if __name__ == "__main__":
    if len(sys.argv) == 4 and sys.argv[1] == "--package":
        package_runtime(Path(sys.argv[2]), Path(sys.argv[3]))
    elif len(sys.argv) == 6:
        deploy(*sys.argv[1:])
    else:
        raise SystemExit("Expected a package input or a fixed SSM release identity")
