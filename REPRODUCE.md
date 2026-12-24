# Rebuild the photograph gallery

There are five ways to check the results, depending on what you have.

| Check | Required inputs |
| --- | --- |
| [Inspect the search results in the film](#why-did-5930-and-5931-end-up-together) | Repository and Python 3.11 or 3.12 |
| [Change the audio selection for one photograph](#which-recording-plays-beside-a-print) | Built site and Node.js. The four matrices and the full radio packs are unnecessary. |
| [Recompute embeddings, ranks and wall positions](#1-gather-the-inputs) | Installation ZIP, model weights and Python dependencies |
| [Rebuild the table that answers a word](#4-rebuild-the-word-table) | The inputs above and two more models |
| [Rebuild the ground of Tranquility Base](survey/README.md) | Repository, Node.js and Python 3.11 or later with NumPy, SciPy and Pillow |

## Why did 5930 and 5931 end up together?

Frames 5930 and 5931 occupy the first two mounts. Look up their original archive rows in [the plan](site/gallery.json) and translate the results back into catalogue numbers with [the projection file](site/projection.json). Both files ship with the repository.

```sh
python3 - <<'PY'
import json
from pathlib import Path

plan = json.loads(Path("site/gallery.json").read_text())
mounts = json.loads(Path("site/projection.json").read_text())
frame = {row: mount[0] for row, mount in zip(plan["order"], mounts, strict=True)}
a, b = plan["order"][:2]
source = plan["rows"][a]
print("Opening pair", frame[a], frame[b], plan["metres"], "metres")
for method in ("visual", "title"):
    match, image_rank, title_rank = source[method]
    print(method, frame[match], image_rank, title_rank)
print("Next exposure ranks", source["next"])
print("First companion", frame[source["case"][0]])
PY
```

The two columns after each frame ID give its image rank and title rank, in that order. DINOv2 returns **5941** (1, 3). SigLIP 2 returns **5502** (14, 1). The next exposure **5931** ranks (725, 292), yet it comes first in the case. Its 41 matched points also give it priority in the wall layout. The two mounts are 0.45 m apart.

## Which recording plays beside a print?

Follow [Build the website](CONTRIBUTING.md#build-the-website) first. From the repository root, run the museum selector twice on frame 5370 and its first companion, 5371. Keep listening history empty and remove only the SigLIP 2 preference on the second run.

```sh
node --input-type=module <<'JS'
import {readFileSync} from 'node:fs'
import {missionIndex, evidence} from './walk/mission.js'

const read = name => JSON.parse(readFileSync(`_site/museum/${name}.json`))
const {rows} = read('plates')
const {voices} = read('room').panel.voices
const print = rows.find(p => p.frame === 'AS11-36-5370')
const pair = [print.id, rows[print.partner].id]
for (const enabled of [true, false]) {
  const stations = enabled ? voices : voices.map(v => ({...v, preference: []}))
  const index = missionIndex(stations, i => rows[i])
  const clip = index.choose(pair, () => false)
  const {order, transcript} = evidence(clip, print.id)
  console.log(enabled ? 'On' : 'Off', order, transcript.excerpt)
}
JS
```

With the preference on, the passage mentions Earth through the front window. The tape dates from **after** the photographic event. With it off, the selector chooses an earlier line about finally getting a window, recorded **before** the event. The test checks selection. It never plays either recording.

[tests/gallery.mjs](tests/gallery.mjs) runs the same comparison on every first pair during `npm run pages`. It also disables the event-window preference in a separate run. The expected totals are 13 changes for the transcript preference and seven for time.

## 1. Gather the inputs

The [site build](CONTRIBUTING.md#build-the-website) reads [the published plan](site/gallery.json). To examine how the plan was made, start with the 1,361 original photographs and eleven printed radio excerpts. The steps below compute four matrices and then reconstruct the gallery outside the published site.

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

The encoders verify the archive and model files by SHA-256. The first command also decodes and verifies every photograph before inference. The radio pack downloads are unnecessary for this experiment. The input to `radio.npy` is the `printed` field of each station record in `room.json`. These are text embeddings. This procedure never embeds raw audio or runs the earlier Gemini experiment.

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

The film opens on the first three principal components of the 1,361 unit-length DINOv2 embeddings. They explain 28.6% of the variance. Each row of [the preview data](site/projection.json) holds the frame ID, three projected coordinates, three gallery coordinates in metres and the mount indices of the two closest photographs by cosine similarity in all 384 dimensions. The order follows the walls. The camera interpolates between the two sets of coordinates. The museum opens with the same coordinates, packed by [cloud.py](site/cloud.py). Intermediate positions have no role in retrieval.

```sh
python - <<'PY'
from pathlib import Path
import json
published = json.loads(Path("site/gallery.json").read_bytes())
replay = json.loads(Path("data/gallery.json").read_bytes())
for key in ("vectors", "order", "rows", "preferred", "access", "before", "after"):
    print(key, "identical" if replay[key] == published[key] else "different")
projection = json.loads(Path("data/projection.json").read_bytes())
reference = json.loads(Path("site/projection.json").read_bytes())
print("projection", "identical" if projection == reference else "different")
print("Published", published["after"])
print("Replayed", replay["after"])
PY
```

The `vectors` field hashes the array contents, excluding NumPy file headers. Floating-point differences between devices can change these hashes. Nearly tied candidates can also swap order. Check the mount order and individual choices before interpreting a change in the aggregate counts.

The placement algorithm prioritises known geometric links within mission phases and keeps the eleven radio anchors fixed. A photograph’s title can retrieve an image. A printed line can rank recordings already associated with that photograph by subject. These scores cannot establish a shutter time. The experiment reuses the geometric matches and reviewed radio links supplied with the installation. It does not rediscover those matches from raw scans or transcribe the tapes. Its coverage counts describe what the comparison case can show. Measuring what visitors learn requires a separate test.

The published site reads one reviewed plan for both the article and the museum. If you change it, compare the new rankings and counts first. Regenerate the matching projection in `site/projection.json`. Run `python3 site/cloud.py` for the two files that open the museum, and put their new digests into [SHA256SUMS](site/SHA256SUMS). If frame 5903 has another place, change `FIRST` and `DOOR` in [cloud.js](walk/cloud.js) as well. [cloud.test.js](tests/cloud.test.js) compares both with the plan. Update the plan digest in [installation.py](site/installation.py), the expectations in [test_gallery.py](test_gallery.py) and [gallery.mjs](tests/gallery.mjs), and any examples affected by the change. Run `npm run pages` to check the rendered edition. The browser verifies the SHA-256 of the installed room, print, table and comparison records before using them.

## 4. Rebuild the word table

[words.py](words.py) writes what each print makes of each word. It needs the installation ZIP, `dino-full.npy` from step 2 and two more models, about 740 MB in total. Put the files of each model in a folder of its own.

| Folder | Files | Pinned source |
| --- | --- | --- |
| `data/weights/clip` | `config.json`, `merges.txt`, `preprocessor_config.json`, `pytorch_model.bin`, `special_tokens_map.json`, `tokenizer_config.json`, `vocab.json` | [CLIP ViT-B/32](https://huggingface.co/openai/clip-vit-base-patch32/tree/3d74acf9a28c67741b2f4f2ea7635f0aaf6f0268) |
| `data/weights/bge` | `config.json`, `model.safetensors`, `special_tokens_map.json`, `tokenizer.json`, `tokenizer_config.json`, `vocab.txt` | [BGE Small v1.5](https://huggingface.co/BAAI/bge-small-en-v1.5/tree/5c38ec7c405ec4b44b94cc5a9bb96e735b38267a) |

```sh
python words.py data/installation.zip data/weights/clip data/weights/bge data/vectors/dino-full.npy --output data/words.bin
```

The published table came from Apple silicon (`--device mps`) with Python 3.11.5, torch 2.9.0, transformers 4.54.1, NumPy 1.26.2 and Pillow 12.2.0. The same versions on the processor alone took under two minutes and gave a different SHA-256. Across 600 words no chance moved by more than 0.0014, and no print became sure or stopped being sure. The versions pinned in step 1 haven’t been tried with this script.

To use a new table, copy it to `site/words.bin` and run `python -m unittest -v test_words`. The last test compares its accuracy with [the published counts](DATA.md#how-often-is-the-room-right). The museum refuses a table that doesn’t match the SHA-256 in [photographs.js](walk/photographs.js), so update that line and its entry in [walk-hashes.json](tests/walk-hashes.json) after reviewing the change.
