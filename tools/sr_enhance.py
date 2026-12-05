"""Re-process the low-resolution photos with Real-ESRGAN (general-x4v3, torch-free),
then the site's usual grade. Usage: python3 -I sr_enhance.py SRC_DIR OUT_DIR"""
import sys, os, json, time
sys.path.insert(0, '/home/claude/scripts')
import numpy as np, cv2
from PIL import Image
import esrgan

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
WB, UNIFY = .72, True

def load(name):
    return np.asarray(Image.open(os.path.join(SRC, name)).convert('RGB')).astype(np.float32) / 255

def save(a, name, q=82):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im.save(os.path.join(OUT, name), 'WEBP', quality=q, method=6); return im

def measure(a):
    lum = a.mean(axis=2); mask = (lum > .08) & (lum < .92)
    means = a[mask].mean(axis=0); gray = means.mean()
    gains = 1 + WB * (gray / means - 1); b = a * gains
    return dict(gains=gains, lo=float(np.percentile(b, .35)), hi=float(np.percentile(b, 99.6)))

def unify(a, target=.52, amount=.5):
    lab = cv2.cvtColor(a.astype(np.float32), cv2.COLOR_RGB2LAB); L = lab[..., 0] / 100
    m = float(np.clip(np.median(L), .08, .92)); g = 1 + amount * (np.log(target) / np.log(m) - 1)
    lab[..., 0] = np.clip(L ** g, 0, 1) * 100
    return np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)

def grade(a, p, vib=.14, clarity=.14, curve=.10):
    a = np.clip((a * p['gains'].astype(np.float32) - p['lo']) / max(p['hi'] - p['lo'], 1e-3), 0, 1)
    s = a + curve * (2 * a - 1) * a * (1 - a) * 2; s = s + .035 * (1 - s) ** 3; a = np.clip(s, 0, 1).astype(np.float32)
    hsv = cv2.cvtColor(a, cv2.COLOR_RGB2HSV); sat = hsv[..., 1]; hsv[..., 1] = np.clip(sat + vib * sat * (1 - sat) * 2, 0, 1)
    a = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB)
    lab = cv2.cvtColor(a, cv2.COLOR_RGB2LAB); L = lab[..., 0]
    blur = cv2.GaussianBlur(L, (0, 0), max(a.shape[1] / 90, 6)); lab[..., 0] = np.clip(L + clarity * (L - blur), 0, 100)
    out = np.clip(cv2.cvtColor(lab, cv2.COLOR_LAB2RGB), 0, 1)
    return unify(out) if UNIFY else out

def sharpen(a, radius=.8, amount=.22, thresh=.015):
    d = a - cv2.GaussianBlur(a, (0, 0), radius); d[np.abs(d) < thresh] = 0
    return np.clip(a + amount * d, 0, 1)

def resize(a, w):
    h = round(a.shape[0] * w / a.shape[1])
    return np.clip(cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA if w < a.shape[1] else cv2.INTER_LANCZOS4), 0, 1)

def process(src, out, width, variants=(), dni=.5):
    t = time.time(); a = load(src); p = measure(a)
    up = esrgan.upscale4(a, dni)
    a = sharpen(grade(resize(up, width), p))
    im = save(a, out + '.webp')
    for v in variants:
        save(resize(a, v), f'{out}-{v}.webp', 80)
    print(f'{out}: {im.size} in {time.time() - t:.0f}s', flush=True)
    return im.size

jobs = [
    ('TUV_RHEINLAND_EICMA-300x200.jpg', 'p-tuv-rheinland-eicma'), ('QIAGEN_AMCLI-300x200.jpg', 'p-qiagen-amcli'),
    ('BD-04-300x200.jpg', 'p-bd-04'), ('ALESSIA-MASSIMO_HOMI_3-3-300x200.jpg', 'p-alessia-massimo-homi-3-3'),
    ('ALEX-MAX-01-300x200.jpg', 'p-alex-max-01'), ('BRUKER_1_AMCLI-300x200.jpg', 'p-bruker-1-amcli'),
    ('EUROSPITAL-02-300x200.jpg', 'p-eurospital-02'), ('GOLDEAN_HOUSE_FIERA_LIBRO-300x200.jpg', 'p-goldean-house-fiera-libro'),
    ('LPM-02-300x200.jpg', 'p-lpm-02'), ('MAD-Accessori-07-1-300x200.jpg', 'p-mad-accessori-07-1'),
    ('Merz-02-300x200.jpg', 'p-merz-02'), ('OMET-01-300x200.jpg', 'p-omet-01'), ('RELAB-03-300x200.jpg', 'p-relab-03'),
    ('SOTHERN-WIND-06-300x200.jpeg', 'p-sothern-wind-06'), ('TECHDOW_CONGRESSI-300x200.jpg', 'p-techdow-congressi'),
    ('TRUST-02-300x200.jpg', 'p-trust-02'), ('eLITECH-02-300x200.jpg', 'p-elitech-02'),
    ('tuv-rhienland-02-300x200.jpg', 'p-tuv-rhienland-02'), ('ul-01-300x200.jpg', 'p-ul-01'),
]
man = {}
for src, out in jobs: man[out] = process(src, out, 1200, (600,))
man['bruker-amcli'] = process('BRUKER_1_AMCLI-h.jpg', 'bruker-amcli', 1400, (700,))
man['alessia-massimo'] = process('ALESSIA-MASSIMO_HOMI_2-3.jpg', 'alessia-massimo', 1400, (700,))
man['relab-sd'] = process('RELAB_SD-BIOSENSOR-1.jpg', 'relab-sd', 1600, (800,))
man['omet-showroom'] = process('OMET_SHOW_ROOM-h.jpg', 'omet-showroom', 2400, (800, 1200, 1800))
man['bruker-dubai'] = process('BRUKER_3_DUBAI.jpg', 'bruker-dubai', 1400, (700,))
json.dump(man, open(os.path.join(OUT, 'manifest.json'), 'w'))
print('done')
