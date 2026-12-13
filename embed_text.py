"""Offline Google SigLIP 2 Base/16 (224) caption and radio embeddings.

Usage: python embed_text.py installation.zip WEIGHTS_DIR OUTPUT_DIR
Download model.safetensors and tokenizer.model from
https://huggingface.co/google/siglip2-base-patch16-224/tree/75de2d55ec2d0b4efc50b3e9ad70dba96a7b2fa2
into WEIGHTS_DIR. Uses torch, safetensors, sentencepiece and NumPy.
The reference path uses float32 CPU and no model-specific Python downloads.
"""
import argparse
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

import numpy as np
import sentencepiece
import torch
from torch.nn import functional as F
from safetensors.torch import load_file


HASHES = {
    'installation.zip': '27912aba7f548c182188673725ee06f168defb67f51afe90ca17141775058750',
    'model.safetensors': '612923381c76ec5a9bed335d1c48827e3f2e506ac31b044b63b2031fadee6a0b',
    'tokenizer.model': '61a7b147390c64585d6c3543dd6fc636906c9af3865a5548f27f31aee1d4c8e2',
}


def verified(path, name):
    digest = sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1 << 22), b''):
            digest.update(chunk)
    if digest.hexdigest() != HASHES[name]:
        raise ValueError('Check SHA-256 of ' + name)
    return path


def inputs(archive):
    with ZipFile(verified(archive, 'installation.zip')) as z:
        plates = json.loads(z.read('plates.json'))['rows']
        voices = json.loads(z.read('room.json'))['panel']['voices']['voices']
    if len(plates) != 1361 or len(voices) != 11:
        raise ValueError('Unexpected collection size')
    return plates, voices


def projection(w, key, x):
    return F.linear(x, w[key + '.weight'], w[key + '.bias'])


def norm(w, key, x):
    return F.layer_norm(x, (768,), w[key + '.weight'], w[key + '.bias'], 1e-6)


def mlp(w, key, x):
    hidden = F.gelu(projection(w, key + '.fc1', x), approximate='tanh')
    return projection(w, key + '.fc2', hidden)


def encode(w, prefix, x):
    # Shared architecture, separate weights. No causal or padding mask.
    batch, count, width = x.shape
    for layer in range(12):
        key = f'{prefix}.encoder.layers.{layer}'
        y = norm(w, key + '.layer_norm1', x)
        q, k, v = [
            projection(w, key + '.self_attn.' + t + '_proj', y)
            .view(batch, count, 12, 64).transpose(1, 2)
            for t in 'qkv'
        ]
        z = F.scaled_dot_product_attention(q, k, v)
        z = z.transpose(1, 2).reshape(batch, count, width)
        x = x + projection(w, key + '.self_attn.out_proj', z)
        x = x + mlp(w, key + '.mlp', norm(w, key + '.layer_norm2', x))
    return x


def tokens(tokenizer, labels):
    # Gemma tokenizer settings from this revision. No BOS. Preserve punctuation.
    strings = [s.lower() for s in labels]
    encoded = tokenizer.encode(strings)
    if (tokenizer.bos_id(), tokenizer.eos_id(), tokenizer.pad_id()) != (2, 1, 0):
        raise ValueError('Unexpected special tokens')
    if any(len(row) >= 64 or tokenizer.decode(row) != text
           for row, text in zip(encoded, strings)):
        raise ValueError('Title would be truncated or changed')
    return torch.tensor([row + [1] + [0] * (63 - len(row)) for row in encoded])


@torch.inference_mode()
def extract(w, tokenizer, labels):
    unique = list(dict.fromkeys(label.lower() for label in labels))
    index = {s: i for i, s in enumerate(unique)}
    positions = w['text_model.embeddings.position_embedding.weight']
    chunks = []
    for ids in tokens(tokenizer, unique).split(32):
        x = F.embedding(ids, w['text_model.embeddings.token_embedding.weight'])
        x = encode(w, 'text_model', x + positions)
        # The projection reads position 63, including when it holds a pad.
        x = norm(w, 'text_model.final_layer_norm', x[:, -1])
        chunks.append(F.normalize(projection(w, 'text_model.head', x)))
    result = torch.cat(chunks)[[index[s.lower()] for s in labels]].numpy()
    if (result.shape != (len(labels), 768) or result.dtype != np.float32 or
            not np.allclose(np.linalg.norm(result, axis=1), 1, atol=1e-6)):
        raise ValueError('Invalid text embeddings')
    return result


def run(archive, weights):
    torch.set_num_threads(4)
    plates, voices = inputs(archive)
    sp = sentencepiece.SentencePieceProcessor(
        model_file=str(verified(weights / 'tokenizer.model', 'tokenizer.model')))
    w = load_file(str(verified(weights / 'model.safetensors', 'model.safetensors')))
    titles = [p['label'] for p in plates]
    excerpts = [v['printed'] for v in voices]
    features = extract(w, sp, titles + excerpts)
    return features[:len(plates)], features[len(plates):]


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('weights', type=Path)
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    captions, radio = run(args.archive, args.weights)
    args.output.mkdir(parents=True, exist_ok=True)
    for name, vectors in [('features', captions), ('radio', radio)]:
        np.save(args.output / (name + '.npy'), vectors, allow_pickle=False)
        print(name, vectors.shape)
