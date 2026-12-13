"""Check the Git index, including partially staged files, before publishing."""
import re
from subprocess import check_output, Popen, PIPE
import sys

def git(*args):
    return check_output(["git", *args])

bad = False
blobs = Popen(["git", "cat-file", "--batch"], stdin=PIPE, stdout=PIPE)
for name in git("diff", "--cached", "--name-only", "--diff-filter=ACMRT", "-z").decode().split("\0"):
    if not name:
        continue
    private = re.search(r"(?i)(^|/)(Saved|Intermediate|Binaries|Setup|DerivedDataCache|\.env[^/]*)(/|$)|\.(pfx|p12|key|pem|keystore)$", name)
    if not private:
        if "\n" in name:
            sys.exit("Cannot check a filename containing a newline")
        blobs.stdin.write((":" + name + "\n").encode())
        blobs.stdin.flush()
        header = blobs.stdout.readline().split()
        if len(header) != 3 or header[1] != b"blob":
            sys.exit("Unable to verify staged content")
        data = blobs.stdout.read(int(header[2]))
        if blobs.stdout.read(1) != b"\n":
            sys.exit("Incomplete staged content")
        if b"\0" in data[:4096] and not data.startswith((b"\xff\xfe", b"\xfe\xff")):
            continue
        if data.startswith((b"\xff\xfe", b"\xfe\xff")):
            data = data.decode("utf-16").encode()
        private = re.search(rb"(?im)^\s*(?:SecurityToken|ClientSecret|ApiKey|Password)\s*=\s*[^\s]+|-----BEGIN [A-Z ]*PRIVATE KEY-----|github_pat_\w{30,}|gh[pousr]_\w{30,}|AKIA[A-Z0-9]{16}", data)
    if private:
        print("Review sensitive file or setting before committing:", name, file=sys.stderr)
        bad = True
blobs.stdin.close()
sys.exit(blobs.wait() or int(bad))
