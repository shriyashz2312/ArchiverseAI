"""Train a topology classifier with an honest validation split and robust augmentation."""
from __future__ import annotations

import argparse
import json
import random
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageOps
from torch import nn
from torch.optim import AdamW
from torch.optim.lr_scheduler import CosineAnnealingLR
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms


ROOT = Path(__file__).resolve().parents[1]
MEAN, STD = [0.485, 0.456, 0.406], [0.229, 0.224, 0.225]


class ResizeWithPad:
    def __init__(self, size: int, fill: int = 255): self.size, self.fill = size, fill
    def __call__(self, image: Image.Image) -> Image.Image:
        image.thumbnail((self.size, self.size), Image.Resampling.LANCZOS)
        x, y = self.size - image.width, self.size - image.height
        return ImageOps.expand(image, (x // 2, y // 2, x - x // 2, y - y // 2), fill=self.fill)


class BlueprintDataset(Dataset):
    def __init__(self, records, transform): self.records, self.transform = records, transform
    def __len__(self): return len(self.records)
    def __getitem__(self, index):
        path, label = self.records[index]
        return self.transform(Image.open(path).convert("RGB")), label


def make_model(class_count: int, pretrained: bool) -> nn.Module:
    weights = models.EfficientNet_B2_Weights.IMAGENET1K_V1 if pretrained else None
    model = models.efficientnet_b2(weights=weights)
    model.classifier[1] = nn.Linear(model.classifier[1].in_features, class_count)
    return model


def accuracy(model, loader, device):
    model.eval(); correct = total = 0
    with torch.inference_mode():
        for images, labels in loader:
            correct += (model(images.to(device)).argmax(1).cpu() == labels).sum().item(); total += len(labels)
    return correct / max(total, 1)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dataset", type=Path, default=ROOT / "dataset")
    parser.add_argument("--epochs", type=int, default=30)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--image-size", type=int, default=260)
    parser.add_argument("--val-ratio", type=float, default=0.20)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--no-pretrained", action="store_true")
    args = parser.parse_args()
    random.seed(args.seed); np.random.seed(args.seed); torch.manual_seed(args.seed)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    with (ROOT / "models" / "class_mapping.json").open(encoding="utf-8") as file: mapping = json.load(file)
    classes = [name for _, name in sorted(mapping["idx_to_class"].items(), key=lambda item: int(item[0]))]
    records = []
    for label, name in enumerate(classes):
        images = [path for path in (args.dataset / name).iterdir() if path.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}]
        random.Random(args.seed + label).shuffle(images)
        split = max(1, round(len(images) * args.val_ratio))
        records.append(([(path, label) for path in images[split:]], [(path, label) for path in images[:split]]))
    train_records = [item for train, _ in records for item in train]; val_records = [item for _, val in records for item in val]
    train_tf = transforms.Compose([ResizeWithPad(args.image_size), transforms.RandomAffine(4, translate=(0.025, 0.025), scale=(0.92, 1.08), fill=255), transforms.ColorJitter(brightness=.15, contrast=.2), transforms.ToTensor(), transforms.Normalize(MEAN, STD)])
    eval_tf = transforms.Compose([ResizeWithPad(args.image_size), transforms.ToTensor(), transforms.Normalize(MEAN, STD)])
    train_loader = DataLoader(BlueprintDataset(train_records, train_tf), batch_size=args.batch_size, shuffle=True, num_workers=0)
    val_loader = DataLoader(BlueprintDataset(val_records, eval_tf), batch_size=args.batch_size, num_workers=0)
    model = make_model(len(classes), not args.no_pretrained).to(device)
    optimizer = AdamW(model.parameters(), lr=2e-4, weight_decay=1e-4)
    scheduler = CosineAnnealingLR(optimizer, args.epochs)
    loss_fn, best = nn.CrossEntropyLoss(label_smoothing=0.08), 0.0
    output = ROOT / "models" / "blueprint_classifier.pth"; output.parent.mkdir(exist_ok=True)
    for epoch in range(1, args.epochs + 1):
        model.train()
        for images, labels in train_loader:
            optimizer.zero_grad(); loss = loss_fn(model(images.to(device)), labels.to(device)); loss.backward(); torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0); optimizer.step()
        score = accuracy(model, val_loader, device); scheduler.step(); print(f"epoch={epoch:02d} validation_accuracy={score:.4f}")
        if score > best:
            best = score
            torch.save({"model_state_dict": model.state_dict(), "classes": classes, "image_size": args.image_size, "mean": MEAN, "std": STD, "validation_accuracy": score}, output)
    print(json.dumps({"saved_model": str(output), "best_validation_accuracy": best, "train_images": len(train_records), "validation_images": len(val_records)}))


if __name__ == "__main__": main()
