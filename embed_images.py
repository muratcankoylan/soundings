"""Rebuild the two image representations from the pinned museum archive.

Supply local safetensors files as described in REPRODUCE.md.
The model constructors use no remote weights or custom model code.
"""
import argparse
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from zipfile import ZipFile

import numpy as np
from PIL import Image, ImageOps
import torch
from torchvision import transforms as T
from safetensors.torch import load_file

from embed_text import inputs

CHECKPOINTS = {
    'dino': 'ae1e99fcefd534ed978cdeb8326f08030c96e28b7a81ffcbc98a857c84d14be1',
    'siglip2': '9106b0d8d9d02ea90fc3571fffd1557cf444736f695ee40b1e57c856bc3d9494',
}
VIEWS = (('dino', 'full'), ('siglip2', 'default'))


def model(key, folder):
    path = folder / (key + '.safetensors')
    with path.open('rb') as stream:
        digest = sha256()
        for block in iter(lambda: stream.read(1 << 22), b''):
            digest.update(block)
    if digest.hexdigest() != CHECKPOINTS[key]:
        raise ValueError('Check SHA-256 of ' + path.name)
    if key == 'dino':
        from transformers import Dinov2Config, Dinov2Model
        # The checkpoint's position table is for 518 px. Its forward pass
        # interpolates the positions for the 224 px input.
        net = Dinov2Model(Dinov2Config(
            hidden_size=384, num_attention_heads=6, image_size=518,
            patch_size=14, num_hidden_layers=12, layer_norm_eps=1e-6))
    else:
        import timm
        net = timm.create_model('vit_base_patch16_siglip_224',
                                pretrained=False, num_classes=0)
    net.load_state_dict(load_file(str(path)), strict=True)
    return net.eval()


def image(z, row):
    data = z.read('media/' + row['src'])
    if sha256(data).hexdigest() != row['sha']:
        raise ValueError('Changed image ' + row['frame'])
    with Image.open(BytesIO(data)) as decoded:
        return decoded.convert('RGB')


def transform(key, view):
    if key == 'dino':
        size, mean, std = 256, [.485, .456, .406], [.229, .224, .225]
    else:
        size, mean, std = int(224 / .9), [.5] * 3, [.5] * 3
    if view == 'full':
        colour = tuple(round(x * 255) for x in mean)

        def resize(im):
            return ImageOps.pad(im, (224, 224), method=Image.Resampling.BICUBIC,
                                color=colour)
    elif view == 'default':
        resize = T.Compose([T.Resize(size, interpolation=T.InterpolationMode.BICUBIC),
                            T.CenterCrop(224)])
    else:
        raise ValueError('Invalid view')
    return T.Compose([resize, T.ToTensor(), T.Normalize(mean, std)])


@torch.inference_mode()
def encode(z, rows, net, key, view, device):
    prepare = transform(key, view)
    chunks = []
    for start in range(0, len(rows), 16):
        pixels = [prepare(image(z, row)) for row in rows[start:start + 16]]
        batch = torch.stack(pixels).to(device)
        output = net(batch)
        if key == 'dino':
            output = output.last_hidden_state[:, 0]
        chunks.append(output.float().cpu().numpy())
    result = np.vstack(chunks)
    width = 384 if key == 'dino' else 768
    if (result.shape != (len(rows), width) or not np.isfinite(result).all()
            or (np.linalg.norm(result, axis=1) == 0).any()):
        raise ValueError('Invalid image embeddings')
    return result


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('archive', type=Path)
    cli.add_argument('weights', type=Path, nargs='?')
    cli.add_argument('output', type=Path, nargs='?')
    cli.add_argument('--device', choices=['cpu', 'mps', 'cuda'], default='cpu')
    cli.add_argument('--controls', action='store_true', help='Also compute the two alternative crops')
    cli.add_argument('--check', action='store_true', help='Verify and decode the archive images only')
    args = cli.parse_args()
    if not args.check and (not args.weights or not args.output):
        cli.error('Supply the weights and output directories or use --check')
    torch.set_num_threads(4)
    rows, _ = inputs(args.archive)
    with ZipFile(args.archive) as z:
        if args.check:
            for row in rows:
                image(z, row)
            print('Verified', len(rows), 'photographs')
            return
        args.output.mkdir(parents=True, exist_ok=True)
        for key, view in VIEWS:
            net = model(key, args.weights).to(args.device)
            views = [view]
            if args.controls:
                views.append('default' if view == 'full' else 'full')
            for selected in views:
                vectors = encode(z, rows, net, key, selected, args.device)
                dest = args.output / f'{key}-{selected}.npy'
                np.save(dest, vectors, allow_pickle=False)
                print(dest.name, vectors.shape)
            del net


if __name__ == '__main__':
    main()
