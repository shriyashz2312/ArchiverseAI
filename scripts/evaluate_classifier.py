"""Comprehensive evaluation script for ArchiVerse AI blueprint classifier.
Generates empirical metrics for IEEE paper: per-class precision/recall/F1,
confusion matrix, rotation ensemble ablation, confidence distributions,
latency profiling, and OOD behavior on Original_Dataset.
"""
from __future__ import annotations

import json
import random
import time
from pathlib import Path

import numpy as np
import torch
from PIL import Image, ImageOps
from sklearn.metrics import confusion_matrix, classification_report
from torch.utils.data import DataLoader, Dataset
from torchvision import models, transforms

ROOT = Path(__file__).resolve().parents[1]
DATASET_DIR = ROOT / "dataset"
MODELS_DIR = ROOT / "models"
CHECKPOINT_PATH = MODELS_DIR / "blueprint_classifier.pth"
MAPPING_PATH = MODELS_DIR / "class_mapping.json"
OUTPUT_DIR = ROOT / "data" / "benchmark_results"
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

MEAN = [0.485, 0.456, 0.406]
STD = [0.229, 0.224, 0.225]


class ResizeWithPad:
    def __init__(self, size: int, fill: int = 255):
        self.size = size
        self.fill = fill

    def __call__(self, image: Image.Image) -> Image.Image:
        image.thumbnail((self.size, self.size), Image.Resampling.LANCZOS)
        x = self.size - image.width
        y = self.size - image.height
        return ImageOps.expand(image, (x // 2, y // 2, x - x // 2, y - y // 2), fill=self.fill)


def load_model(num_classes: int, device: torch.device):
    model = models.efficientnet_b2(weights=None)
    model.classifier[1] = torch.nn.Linear(model.classifier[1].in_features, num_classes)
    checkpoint = torch.load(CHECKPOINT_PATH, map_location=device)
    if isinstance(checkpoint, dict) and "model_state_dict" in checkpoint:
        model.load_state_dict(checkpoint["model_state_dict"])
    else:
        model.load_state_dict(checkpoint)
    model.to(device)
    model.eval()
    return model


def get_validation_records(seed: int = 42, val_ratio: float = 0.20):
    with MAPPING_PATH.open(encoding="utf-8") as f:
        mapping = json.load(f)
    classes = [name for _, name in sorted(mapping["idx_to_class"].items(), key=lambda item: int(item[0]))]

    train_records = []
    val_records = []

    for label, name in enumerate(classes):
        class_folder = DATASET_DIR / name
        images = [p for p in class_folder.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}]
        random.Random(seed + label).shuffle(images)
        split = max(1, round(len(images) * val_ratio))
        val_records.extend([(p, label, name) for p in images[:split]])
        train_records.extend([(p, label, name) for p in images[split:]])

    return classes, train_records, val_records


def predict_single(model, image_path: Path, transform, device: torch.device, use_ensemble: bool = False):
    img = Image.open(image_path).convert("RGB")
    if not use_ensemble:
        tensor = transform(img).unsqueeze(0).to(device)
        with torch.inference_mode():
            logits = model(tensor)
            probs = torch.softmax(logits, dim=1)[0]
    else:
        # Rotation ensemble {0, -3, +3 degrees} as in classify_blueprint.py
        angles = [0.0, -3.0, 3.0]
        logits_list = []
        with torch.inference_mode():
            for angle in angles:
                rotated = img if angle == 0.0 else img.rotate(angle, resample=Image.Resampling.BILINEAR, fillcolor=(255, 255, 255))
                tensor = transform(rotated).unsqueeze(0).to(device)
                logits_list.append(model(tensor))
            stacked = torch.stack(logits_list, dim=0).mean(dim=0)
            probs = torch.softmax(stacked, dim=1)[0]

    top_probs, top_indices = torch.topk(probs, 2)
    top1_prob = top_probs[0].item()
    top2_prob = top_probs[1].item()
    top1_idx = top_indices[0].item()
    margin = top1_prob - top2_prob
    all_probs = probs.cpu().numpy().tolist()

    return top1_idx, top1_prob, margin, all_probs


def main():
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"[1/5] Using device: {device}")

    classes, train_records, val_records = get_validation_records()
    print(f"[2/5] Loaded dataset split: {len(train_records)} train, {len(val_records)} validation across {len(classes)} classes")

    model = load_model(len(classes), device)
    transform = transforms.Compose([
        ResizeWithPad(260),
        transforms.ToTensor(),
        transforms.Normalize(MEAN, STD),
    ])

    # 1. Standard evaluation on validation set
    print("[3/5] Evaluating on validation set (single-crop and ensemble)...")
    y_true = []
    y_pred_single = []
    y_pred_ensemble = []
    conf_single = []
    conf_ensemble = []
    margins_ensemble = []
    latencies = []

    for path, label, name in val_records:
        y_true.append(label)

        # Single crop
        start_t = time.perf_counter()
        idx_s, prob_s, _, _ = predict_single(model, path, transform, device, use_ensemble=False)
        latencies.append((time.perf_counter() - start_t) * 1000.0)
        y_pred_single.append(idx_s)
        conf_single.append(prob_s)

        # Ensemble
        idx_e, prob_e, margin_e, _ = predict_single(model, path, transform, device, use_ensemble=True)
        y_pred_ensemble.append(idx_e)
        conf_ensemble.append(prob_e)
        margins_ensemble.append(margin_e)

    y_true = np.array(y_true)
    y_pred_single = np.array(y_pred_single)
    y_pred_ensemble = np.array(y_pred_ensemble)

    acc_single = float(np.mean(y_true == y_pred_single))
    acc_ensemble = float(np.mean(y_true == y_pred_ensemble))

    report_single = classification_report(y_true, y_pred_single, target_names=classes, output_dict=True)
    report_ensemble = classification_report(y_true, y_pred_ensemble, target_names=classes, output_dict=True)
    cm_ensemble = confusion_matrix(y_true, y_pred_ensemble).tolist()

    print(f"  -> Single crop Accuracy: {acc_single * 100:.2f}%")
    print(f"  -> Ensemble Accuracy:    {acc_ensemble * 100:.2f}%")
    print(f"  -> Mean Latency:         {np.mean(latencies):.2f} ms (+/- {np.std(latencies):.2f} ms)")

    # 2. Evaluation on Original_Dataset (unlabeled out-of-distribution real-world images)
    print("[4/5] Evaluating OOD behavior on Original_Dataset...")
    orig_dir = DATASET_DIR / "Original_Dataset"
    orig_files = [p for p in orig_dir.iterdir() if p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp"}]
    
    ood_confidences = []
    ood_margins = []
    ood_predictions = {c: 0 for c in classes}
    ood_rejections = 0  # Below confidence 0.68 or margin 0.10

    for p in orig_files:
        try:
            idx, prob, margin, _ = predict_single(model, p, transform, device, use_ensemble=True)
            ood_confidences.append(prob)
            ood_margins.append(margin)
            pred_class = classes[idx]
            ood_predictions[pred_class] += 1
            if prob < 0.68 or margin < 0.10:
                ood_rejections += 1
        except Exception as e:
            continue

    ood_rejection_rate = ood_rejections / max(len(orig_files), 1)
    print(f"  -> Original_Dataset total files: {len(orig_files)}")
    print(f"  -> OOD Rejection / Uncertain rate (conf < 0.68 or margin < 0.10): {ood_rejection_rate * 100:.2f}% ({ood_rejections}/{len(orig_files)})")
    print(f"  -> OOD Mean Confidence: {np.mean(ood_confidences):.4f}")

    # 3. Compile full benchmark dictionary
    benchmark_data = {
        "dataset_summary": {
            "total_images": len(train_records) + len(val_records),
            "train_images": len(train_records),
            "val_images": len(val_records),
            "num_classes": len(classes),
            "classes": classes,
        },
        "validation_metrics": {
            "single_crop": {
                "accuracy": acc_single,
                "mean_confidence": float(np.mean(conf_single)),
                "classification_report": report_single,
            },
            "ensemble": {
                "accuracy": acc_ensemble,
                "mean_confidence": float(np.mean(conf_ensemble)),
                "mean_margin": float(np.mean(margins_ensemble)),
                "classification_report": report_ensemble,
                "confusion_matrix": cm_ensemble,
            },
            "latency_ms": {
                "mean": float(np.mean(latencies)),
                "std": float(np.std(latencies)),
                "median": float(np.median(latencies)),
                "p95": float(np.percentile(latencies, 95)),
                "min": float(np.min(latencies)),
                "max": float(np.max(latencies)),
            }
        },
        "ood_metrics": {
            "total_images": len(orig_files),
            "mean_confidence": float(np.mean(ood_confidences)),
            "median_confidence": float(np.median(ood_confidences)),
            "mean_margin": float(np.mean(ood_margins)),
            "rejections_under_threshold": ood_rejections,
            "rejection_rate": float(ood_rejection_rate),
            "class_distribution": ood_predictions,
        }
    }

    out_file = OUTPUT_DIR / "classifier_evaluation.json"
    with out_file.open("w", encoding="utf-8") as f:
        json.dump(benchmark_data, f, indent=2)

    print(f"[5/5] Full benchmark saved to {out_file}")


if __name__ == "__main__":
    main()
