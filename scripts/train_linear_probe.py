"""
train_linear_probe.py -- trains a frozen-CLIP + linear-head classifier.

READ docs/TRAINING_NOTES.md FIRST -- it covers an honesty issue (this
trains one general classifier, not automatically "GAN/VAE/Compression
specialists") and two cheap verification commands to run before this,
so a wrong dataset-layout assumption costs a `find` command, not a full
training run on the A5000.

Assumes: <data-root>/{train,val}/{0_real,1_fake}/*.{jpg,jpeg,png}
-- same convention UniversalFakeDetect's own dataset_paths.py uses.

Usage:
    conda activate spectra
    python scripts/train_linear_probe.py \\
        --data-root /DATA/spectra_datasets/processed \\
        --output checkpoints/linear_probe/auxiliary_v1.pt \\
        --epochs 5 --batch-size 64
"""

import argparse
import os
import sys
from pathlib import Path

import torch
import torch.nn as nn
from torch.utils.data import Dataset, DataLoader
from PIL import Image

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))
sys.path.insert(
    0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "models", "UniversalFakeDetect"))
)

from agents.linear_probe_agent.linear_probe_agent import LinearHead  # noqa: E402


class ImageFolderRealFake(Dataset):
    """Expects <root>/0_real/*, <root>/1_fake/* -- see docs/TRAINING_NOTES.md
    if your actual layout differs; this is the only class that needs to
    change in that case."""

    def __init__(self, root: str, preprocess):
        self.samples = []
        for label, subdir in [(0, "real"), (1, "fake")]:
            class_dir = Path(root) / subdir
            if not class_dir.exists():
                raise FileNotFoundError(
                    f"Expected {class_dir} to exist. Run the verification commands in "
                    f"docs/TRAINING_NOTES.md first -- your processed dataset may use a "
                    f"different layout than this script assumes."
                )
            for p in class_dir.rglob("*"):
                if p.suffix.lower() in (".jpg", ".jpeg", ".png"):
                    self.samples.append((str(p), label))
        if not self.samples:
            raise RuntimeError(f"No images found under {root}.")
        self.preprocess = preprocess

    def __len__(self) -> int:
        return len(self.samples)

    def __getitem__(self, idx: int):
        path, label = self.samples[idx]
        image = Image.open(path).convert("RGB")
        return self.preprocess(image), torch.tensor(label, dtype=torch.float32)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--data-root", required=True, help="Dataset root containing train/ and val/")
    parser.add_argument("--output", required=True, help="Where to save the trained head checkpoint")
    parser.add_argument("--clip-arch", default="ViT-L/14")
    parser.add_argument("--epochs", type=int, default=5)
    parser.add_argument("--batch-size", type=int, default=64)
    parser.add_argument("--lr", type=float, default=1e-3)
    parser.add_argument("--num-workers", type=int, default=4)
    parser.add_argument("--use-cpu", action="store_true")
    args = parser.parse_args()

    device = "cpu" if args.use_cpu or not torch.cuda.is_available() else "cuda"
    print(f"[train] device={device}")

    import clip  # vendored, see agents/linear_probe_agent/linear_probe_agent.py

    clip_model, preprocess = clip.load(args.clip_arch, device=device)
    clip_model.eval()
    for p in clip_model.parameters():
        p.requires_grad = False  # frozen backbone -- only the head trains

    train_ds = ImageFolderRealFake(os.path.join(args.data_root, "train"), preprocess)
    val_ds = ImageFolderRealFake(os.path.join(args.data_root, "val"), preprocess)
    print(f"[train] train={len(train_ds)} val={len(val_ds)}")

    train_loader = DataLoader(
        train_ds, batch_size=args.batch_size, shuffle=True, num_workers=args.num_workers
    )
    val_loader = DataLoader(
        val_ds, batch_size=args.batch_size, shuffle=False, num_workers=args.num_workers
    )

    in_dim = clip_model.visual.output_dim
    head = LinearHead(in_dim).to(device)
    optimizer = torch.optim.Adam(head.parameters(), lr=args.lr)
    criterion = nn.BCEWithLogitsLoss()

    best_val_acc = 0.0
    os.makedirs(os.path.dirname(args.output) or ".", exist_ok=True)

    for epoch in range(1, args.epochs + 1):
        head.train()
        total_loss = 0.0
        for images, labels in train_loader:
            images, labels = images.to(device), labels.to(device)
            with torch.no_grad():
                features = clip_model.encode_image(images).float()
                features = features / features.norm(dim=-1, keepdim=True)

            logits = head(features).squeeze(-1)
            loss = criterion(logits, labels)

            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            total_loss += loss.item() * images.size(0)

        avg_loss = total_loss / len(train_ds)

        head.eval()
        correct, total = 0, 0
        with torch.no_grad():
            for images, labels in val_loader:
                images, labels = images.to(device), labels.to(device)
                features = clip_model.encode_image(images).float()
                features = features / features.norm(dim=-1, keepdim=True)
                preds = (torch.sigmoid(head(features).squeeze(-1)) >= 0.5).float()
                correct += (preds == labels).sum().item()
                total += labels.size(0)
        val_acc = correct / total

        print(f"[train] epoch {epoch}/{args.epochs}  loss={avg_loss:.4f}  val_acc={val_acc:.4f}")

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            torch.save(
                {"head": head.state_dict(), "val_acc": val_acc, "clip_arch": args.clip_arch},
                args.output,
            )
            print(f"[train]   saved new best checkpoint -> {args.output}")

    print(f"[train] done. best val_acc={best_val_acc:.4f}")


if __name__ == "__main__":
    main()
