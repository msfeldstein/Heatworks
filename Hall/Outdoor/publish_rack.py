"""Publish the native QA images only after a complete capture run."""
import hashlib
import re
import shutil
import struct
import sys
from pathlib import Path

outdoor = Path(__file__).resolve().parent
hall = outdoor.parent
root = hall.parent
log = root / 'Setup' / (sys.argv[1] if len(sys.argv) > 1 else 'RackQA.log')
report = log.read_text(encoding='utf8')
if ('OUTDOOR REGRESSION DONE' not in report or 'OUTDOOR rack views done 30' not in report
        or re.search(r'OUTDOOR fail|Uncaught |Fatal error|Failed to compile Material', report)):
    raise SystemExit('Check native QA log before publishing')
shots = hall / 'Saved/Screenshots/WindowsEditor'
views = outdoor / 'Views'
files = []
digests = set()
for i in range(1, 31):
    file = shots / f'Outdoor{i}.png'
    if f'Tracing Screenshot "Outdoor{i}"' not in report:
        raise SystemExit(f'Missing capture {i} in QA log')
    image = file.read_bytes()
    if struct.unpack('>II', image[16:24]) != (1920, 1080) or not image.startswith(b'\x89PNG'):
        raise SystemExit(f'Unexpected image format in {file}')
    digests.add(hashlib.sha256(image).digest())
    files.append((file, views / f'rack{i}.png'))
if len(digests) != len(files):
    raise SystemExit('Repeated screenshots, check timing')
views.mkdir(exist_ok=True)
for src, dest in files:
    shutil.copyfile(src, dest)
shutil.copyfile(outdoor / 'rack.html', root / 'Equipment gallery.html')
print(f'Published {len(files)} distinct 1920 x 1080 views. {report.count("OUTDOOR pass")} checks passed.')
