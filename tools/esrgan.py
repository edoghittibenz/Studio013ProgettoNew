"""Real-ESRGAN general-x4v3 (SRVGGNetCompact) inference without torch.
Weights are read straight from the .pth zip; convolutions run as im2col + BLAS.
Usage as a module: upscale4(rgb_float01, dni=0.5) -> 4x RGB float01."""
import zipfile, pickle, numpy as np, os, cv2

M = '/home/claude/models/'

def load_pth(path):
    z = zipfile.ZipFile(path); root = z.namelist()[0].split('/')[0]
    class Storage:
        def __init__(self, dt): self.dt = dt
    dtypes = {'FloatStorage': np.float32, 'HalfStorage': np.float16, 'DoubleStorage': np.float64, 'LongStorage': np.int64}
    def rebuild(storage, offset, size, stride, *a):
        arr = storage
        n = int(np.prod(size)) if len(size) else 1
        flat = arr[offset:offset + (n if not len(size) else max((s - 1) * st for s, st in zip(size, stride)) + 1)]
        return np.lib.stride_tricks.as_strided(flat, shape=size, strides=[s * flat.itemsize for s in stride]).copy() if len(size) else flat[:1].copy()
    class U(pickle.Unpickler):
        def find_class(self, mod, name):
            if mod == 'torch._utils' and name == '_rebuild_tensor_v2': return rebuild
            if mod == 'torch' and name in dtypes: return Storage(dtypes[name])
            if mod == 'collections' and name == 'OrderedDict':
                import collections; return collections.OrderedDict
            return super().find_class(mod, name)
        def persistent_load(self, pid):
            _, st, key, loc, numel = pid
            raw = z.read(f'{root}/data/{key}')
            return np.frombuffer(raw, dtype=st.dt)
    return U(z.open(f'{root}/data.pkl')).load()

def conv3(x, w, b):
    # x: H,W,Cin ; w: Cout,Cin,3,3
    H, W, C = x.shape
    p = np.pad(x, ((1, 1), (1, 1), (0, 0)), mode='edge')
    cols = np.empty((H, W, 9, C), np.float32)
    k = 0
    for dy in range(3):
        for dx in range(3):
            cols[:, :, k, :] = p[dy:dy + H, dx:dx + W, :]; k += 1
    wm = w.transpose(2, 3, 1, 0).reshape(9 * C, -1)   # (ky,kx,cin) x cout
    out = cols.reshape(H * W, 9 * C) @ wm + b
    return out.reshape(H, W, -1)

def prelu(x, a): return np.where(x >= 0, x, x * a)

_W = {}
def weights(dni):
    if dni in _W: return _W[dni]
    a = load_pth(M + 'realesr-general-x4v3.pth'); a = a.get('params', a)
    if dni < 1:
        bw = load_pth(M + 'realesr-general-wdn-x4v3.pth'); bw = bw.get('params', bw)
        a = {k: dni * a[k].astype(np.float32) + (1 - dni) * bw[k].astype(np.float32) for k in a}
    _W[dni] = {k: v.astype(np.float32) for k, v in a.items()}
    return _W[dni]

def run(x, P):
    n = len([k for k in P if k.endswith('.weight') and P[k].ndim == 4])
    i = 0; h = x
    idx = sorted({int(k.split('.')[1]) for k in P})
    for j in idx:
        wk = f'body.{j}.weight'
        if P[wk].ndim == 4: h = conv3(h, P[wk], P[f'body.{j}.bias'])
        else: h = prelu(h, P[wk].reshape(1, 1, -1))
    # pixel shuffle x4: channels (3*16) -> (H*4, W*4, 3)
    H, W, C = h.shape; r = 4
    h = h.reshape(H, W, 3, r, r).transpose(0, 3, 1, 4, 2).reshape(H * r, W * r, 3)
    base = np.repeat(np.repeat(x, r, 0), r, 1)
    return h + base

def upscale4(rgb, dni=0.5, tile=160):
    P = weights(dni)
    H, W, _ = rgb.shape
    out = np.zeros((H * 4, W * 4, 3), np.float32)
    pad = 10
    for y in range(0, H, tile):
        for x in range(0, W, tile):
            y0, x0 = max(y - pad, 0), max(x - pad, 0)
            y1, x1 = min(y + tile + pad, H), min(x + tile + pad, W)
            o = run(rgb[y0:y1, x0:x1].astype(np.float32), P)
            ty, tx = (y - y0) * 4, (x - x0) * 4
            hh, ww = min(tile, H - y) * 4, min(tile, W - x) * 4
            out[y * 4:y * 4 + hh, x * 4:x * 4 + ww] = o[ty:ty + hh, tx:tx + ww]
    return np.clip(out, 0, 1)

if __name__ == '__main__':
    import sys, time
    from PIL import Image
    src, dst = sys.argv[1], sys.argv[2]; dni = float(sys.argv[3]) if len(sys.argv) > 3 else .5
    a = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255
    t = time.time(); o = upscale4(a, dni); print(o.shape, round(time.time() - t, 1), 's')
    Image.fromarray((o * 255 + .5).astype(np.uint8)).save(dst)
