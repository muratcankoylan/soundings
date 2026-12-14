# Rebuild the photograph gallery

The [site build](CONTRIBUTING.md#build-the-website) reads [the published plan](site/gallery.json). To examine how the plan was made, start with the 1,361 original photographs and eleven printed radio excerpts. The steps below compute four matrices and then reconstruct the gallery outside the published site.

## 1. Gather the inputs

Run the commands from the repository root. The example uses Python 3.11. The dependencies for this experiment are separate from those for the website. The installation and weights total about 2.45 GB before installing Python packages.

```sh
python3.11 -m venv .venv
. .venv/bin/activate
python -m pip install numpy==1.26.4 Pillow==11.3.0 torch==2.1.1 torchvision==0.16.1 timm==1.0.11 transformers==4.36.0 tokenizers==0.15.0 safetensors==0.4.1 sentencepiece==0.1.99
mkdir -p data/weights data/vectors
```

Save the following files under the indicated names. The two image checkpoints have the same upstream filename. Rename them as shown.

| Local file | Pinned source |
| --- | --- |
| `data/installation.zip` | [Soundings installation](https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11/resolve/24258a69ae873321d53519ac78b3b43add3fc1ee/installation.zip) |
| `data/weights/dino.safetensors` | [DINOv2 Small](https://huggingface.co/facebook/dinov2-small/resolve/ed25f3a31f01632728cabb09d1542f84ab7b0056/model.safetensors) |
| `data/weights/siglip2.safetensors` | [SigLIP 2 Base/16 image tower](https://huggingface.co/timm/vit_base_patch16_siglip_224.v2_webli/resolve/4c3661e5ac879a276ddc5ddc6d3f0ecc78fd5d82/model.safetensors) |
| `data/weights/model.safetensors` | [Google SigLIP 2 Base/16](https://huggingface.co/google/siglip2-base-patch16-224/resolve/75de2d55ec2d0b4efc50b3e9ad70dba96a7b2fa2/model.safetensors) |
| `data/weights/tokenizer.model` | [Google SentencePiece vocabulary](https://huggingface.co/google/siglip2-base-patch16-224/resolve/75de2d55ec2d0b4efc50b3e9ad70dba96a7b2fa2/tokenizer.model) |

## 2. Encode the collection offline

The encoders verify the archive and model files by SHA-256. The first command also decodes and verifies every photograph before inference. The radio pack downloads are unnecessary for this experiment.

```sh
python embed_images.py data/installation.zip --check
python embed_images.py data/installation.zip data/weights data/vectors
python embed_text.py data/installation.zip data/weights data/vectors
python gallery.py data/installation.zip data/vectors data/gallery.json --projection data/projection.json
```

[Image extraction](embed_images.py) defaults to CPU. The published run used Apple silicon for images and CPU for text. To use the same image backend, prefix the second command with `PYTORCH_ENABLE_MPS_FALLBACK=1` and append `--device mps`. The flag lets PyTorch compute unsupported operations on the CPU. Append `--controls` to include the alternative crops. Only the following four files feed [gallery.py](gallery.py).

| Array in `data/vectors/` | Rows × dimensions | Input |
| --- | ---: | --- |
| `dino-full.npy` | 1,361 × 384 | DINOv2 class token from the whole photograph, resized to fit a 224 px square and padded to preserve the edges |
| `siglip2-default.npy` | 1,361 × 768 | SigLIP 2 attention pooling after resizing the shorter edge to 248 px and taking a 224 px centre crop |
| `features.npy` | 1,361 × 768 | SigLIP 2 projection of each photograph’s catalogue title in the original archive order |
| `radio.npy` | 11 × 768 | SigLIP 2 projection of the printed transcript excerpts in the order of the voice records in `room.json` |

[Text extraction](embed_text.py) lowercases the input, retains punctuation, appends an end token and pads on the right to 64 positions. The model uses the last position for pooling. The 1,361 rows contain 422 distinct lowercase titles. Twenty sample images passed through both Google’s image tower and the timm implementation with the same preprocessing. The lowest cosine similarity between corresponding vectors was 0.99997.

## 3. Compare results

The film opens on the first three principal components of the 1,361 unit-length DINOv2 embeddings. They explain 28.6% of the variance. Each row of [the preview data](site/projection.json) holds the frame ID, three projected coordinates, three gallery coordinates in metres and the mount indices of the two closest photographs by cosine similarity in all 384 dimensions. The order follows the walls. The camera interpolates between the two sets of coordinates. Intermediate positions have no role in retrieval.


```sh
python - <<'PY'
from pathlib import Path
import json
published = json.loads(Path("site/gallery.json").read_bytes())
replay = json.loads(Path("data/gallery.json").read_bytes())
for key in ("vectors", "order", "rows", "preferred", "access", "before", "after"):
    print(key, "identical" if replay[key] == published[key] else "different")
print("Published", published["after"])
print("Replayed", replay["after"])
PY
```

The `vectors` field hashes the array contents, excluding NumPy file headers. Floating-point differences between devices can change these hashes. Nearly tied candidates can also swap order. Check the mount order and individual choices before interpreting a change in the aggregate counts.

The placement algorithm prioritises known geometric links within mission phases and keeps the eleven radio anchors fixed. A photograph’s title can retrieve an image. A printed line can rank recordings already associated with that photograph by subject. These scores cannot establish a shutter time. The experiment reuses the geometric matches and reviewed radio links supplied with the installation. It does not rediscover those matches from raw scans or transcribe the tapes. Its coverage counts describe what the comparison case can show. Measuring what visitors learn requires a separate test.

The published site reads one reviewed plan for both the article and the museum. If you change it, compare the new rankings and counts first. Update the plan digest in [installation.py](site/installation.py), the expectations in [test_gallery.py](test_gallery.py) and [gallery.mjs](tests/gallery.mjs), and any examples affected by the change. Run `npm run pages` to check the rendered edition. The browser verifies the SHA-256 of the installed room, print, table and comparison records before using them.
