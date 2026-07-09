"""
Builds one unified train/val/test split across all N sub-datasets found
under a shared raw-data root, each expected to contain 0_real/ and 1_fake/
subfolders (wang2020-style layout).

Design decisions:
- SYMLINKS, not copies. These datasets total several GB uncompressed;
  duplicating them again into train/val/test would roughly double disk
  usage for no benefit. Training/eval code reads through symlinks
  transparently.
- STRATIFIED PER DOMAIN. Splitting the merged pool naively could put e.g.
  90% of one small domain into train and starve val/test of it. Instead,
  each domain is split independently at the same ratio, then merged --
  so every domain is represented proportionally in train, val, AND test.
- DETERMINISTIC. Fixed seed means re-running this produces the exact same
  split, which matters if you need to re-run after fixing something
  upstream without silently changing what your eval numbers mean.
- Filenames are prefixed with "<domain>__" in the output to avoid collisions
  between domains that both have a file named e.g. 0001.png.

Usage:
    python scripts/create_splits.py \
        --raw_root /DATA/spectra_datasets/raw/storage/s25089/tmp_staging/shared \
        --output_root datasets/processed \
        --train 0.8 --val 0.1 --test 0.1 \
        --seed 42
"""

import argparse
import os
import random
from pathlib import Path


IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def find_images(folder: Path):
    if not folder.is_dir():
        return []
    return sorted(
        p for p in folder.rglob("*")
        if p.is_file() and p.suffix.lower() in IMAGE_EXTENSIONS
    )


def split_list(items, train_ratio, val_ratio, seed):
    rng = random.Random(seed)
    shuffled = list(items)
    rng.shuffle(shuffled)
    n = len(shuffled)
    n_train = int(n * train_ratio)
    n_val = int(n * val_ratio)
    return {
        "train": shuffled[:n_train],
        "val": shuffled[n_train:n_train + n_val],
        "test": shuffled[n_train + n_val:],
    }


def symlink_into(files, domain_name, split_name, class_name, output_root):
    dest_dir = Path(output_root) / split_name / class_name
    dest_dir.mkdir(parents=True, exist_ok=True)
    for src in files:
        dest_name = f"{domain_name}__{src.name}"
        dest_path = dest_dir / dest_name
        if dest_path.exists() or dest_path.is_symlink():
            continue
        dest_path.symlink_to(src.resolve())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--raw_root", required=True, help="Folder containing one subfolder per domain")
    parser.add_argument("--output_root", required=True, help="Where to write train/val/test")
    parser.add_argument("--train", type=float, default=0.8)
    parser.add_argument("--val", type=float, default=0.1)
    parser.add_argument("--test", type=float, default=0.1)
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    assert abs(args.train + args.val + args.test - 1.0) < 1e-6, "Ratios must sum to 1.0"

    raw_root = Path(args.raw_root)
    domains = sorted([d for d in raw_root.iterdir() if d.is_dir()])

    summary = {}

    for domain_dir in domains:
        domain_name = domain_dir.name
        for class_folder, class_name in [("0_real", "real"), ("1_fake", "fake")]:
            images = find_images(domain_dir / class_folder)
            if not images:
                print(f"[warn] {domain_name}/{class_folder}: 0 images found, skipping")
                continue

            splits = split_list(images, args.train, args.val, args.seed)
            for split_name, files in splits.items():
                symlink_into(files, domain_name, split_name, class_name, args.output_root)

            summary[f"{domain_name}/{class_name}"] = {
                k: len(v) for k, v in splits.items()
            }
            print(
                f"{domain_name}/{class_name}: "
                f"train={len(splits['train'])} val={len(splits['val'])} test={len(splits['test'])}"
            )

    print("\n=== SUMMARY ===")
    total = {"train": 0, "val": 0, "test": 0}
    for key, counts in summary.items():
        for split_name, n in counts.items():
            total[split_name] += n
    print(f"Total: train={total['train']} val={total['val']} test={total['test']}")
    print(f"Output written to: {os.path.abspath(args.output_root)}")


if __name__ == "__main__":
    main()
