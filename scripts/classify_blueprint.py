"""Run robust blueprint-layout inference and return JSON for the Node server."""
from __future__ import annotations


import argparse
import base64
import io
import json
import sys
from pathlib import Path

import torch
from PIL import Image, ImageOps
from torchvision import models, transforms


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MODEL = ROOT / "models" / "blueprint_classifier.pth"
DEFAULT_MAPPING = ROOT / "models" / "class_mapping.json"


class ResizeWithPad:
    """Keep the complete floorplan visible; stretching changes its topology."""
    def __init__(self, size: int, fill: int = 255):
        self.size, self.fill = size, fill

    def __call__(self, image: Image.Image) -> Image.Image:
        image.thumbnail((self.size, self.size), Image.Resampling.LANCZOS)
        pad_x = self.size - image.width
        pad_y = self.size - image.height
        return ImageOps.expand(
            image,
            border=(pad_x // 2, pad_y // 2, pad_x - pad_x // 2, pad_y - pad_y // 2),
            fill=self.fill,
        )


def build_model(class_count: int) -> torch.nn.Module:
    model = models.efficientnet_b2(weights=None)
    model.classifier[1] = torch.nn.Linear(model.classifier[1].in_features, class_count)
    return model


def load_checkpoint(path: Path, device: torch.device):
    checkpoint = torch.load(path, map_location=device, weights_only=False)
    if not isinstance(checkpoint, dict):
        raise RuntimeError("Unsupported checkpoint format. Retrain with train_classifier.py.")

    state = checkpoint.get("model_state_dict") or checkpoint.get("state_dict") or checkpoint
    classes = checkpoint.get("classes")
    image_size = int(checkpoint.get("image_size", 260))
    mean = checkpoint.get("mean", [0.485, 0.456, 0.406])
    std = checkpoint.get("std", [0.229, 0.224, 0.225])
    if not classes:
        with DEFAULT_MAPPING.open(encoding="utf-8") as file:
            classes = [label for _, label in sorted(json.load(file)["idx_to_class"].items(), key=lambda item: int(item[0]))]

    model = build_model(len(classes))
    # DataParallel checkpoints prefix each parameter with "module.".
    state = {key.removeprefix("module."): value for key, value in state.items()}
    model.load_state_dict(state, strict=True)
    model.to(device).eval()
    return model, classes, image_size, mean, std


def predict_blueprint(
    image: Image.Image,
    model: torch.nn.Module,
    classes: list[str],
    image_size: int,
    mean: list[float],
    std: list[float],
    mapping: dict,
    device: torch.device,
    threshold: float = 0.68,
    margin: float = 0.10,
) -> dict:
    prepare = transforms.Compose([ResizeWithPad(image_size), transforms.ToTensor(), transforms.Normalize(mean, std)])

    # Averaging a small rotation ensemble makes scans and exports less brittle.
    variants = [image, image.rotate(-3, fillcolor="white"), image.rotate(3, fillcolor="white")]
    with torch.inference_mode():
        logits = torch.stack([model(prepare(variant).unsqueeze(0).to(device)).squeeze(0) for variant in variants]).mean(dim=0)
        probabilities = torch.softmax(logits, dim=0).cpu()

    values, indices = torch.topk(probabilities, k=min(2, len(classes)))
    winner, runner_up = int(indices[0]), float(values[1]) if len(values) > 1 else 0.0
    confidence = float(values[0])
    confident = confidence >= threshold and confidence - runner_up >= margin

    label = classes[winner]
    preset = mapping.get(label, {})
    return {
        "success": True,
        "classLabel": label if confident else None,
        "detectedBlueprint": label if confident else "uncertain",
        "matchedLayout": preset.get("presetId") if confident else None,
        "confidenceScore": confidence,
        "confidencePercent": round(confidence * 100, 1),
        "isConfident": confident,
        "reason": None if confident else "The top two layouts are too similar or the image is outside the training set.",
        "topPredictions": [{"classLabel": classes[int(i)], "confidenceScore": round(float(p), 6)} for p, i in zip(values, indices)],
        "allProbabilities": {name: round(float(probability), 6) for name, probability in zip(classes, probabilities)},
    }


def load_image_from_request(req: dict) -> Image.Image:
    if "imagePath" in req and req["imagePath"]:
        return Image.open(req["imagePath"]).convert("RGB")
    if "imageBase64" in req and req["imageBase64"]:
        raw = req["imageBase64"]
        if "," in raw:
            raw = raw.split(",", 1)[1]
        img_bytes = base64.b64decode(raw)
        return Image.open(io.BytesIO(img_bytes)).convert("RGB")
    raise ValueError("Neither imagePath nor imageBase64 provided in request")


def run_worker(model, classes, image_size, mean, std, mapping, device: torch.device, default_threshold: float, default_margin: float):
    # Signal readiness to the parent process
    sys.stdout.write(json.dumps({"status": "ready"}) + "\n")
    sys.stdout.flush()

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
            cmd = req.get("command")
            if cmd == "ping":
                sys.stdout.write(json.dumps({"status": "pong"}) + "\n")
                sys.stdout.flush()
                continue
            if cmd == "exit":
                break

            threshold = float(req.get("threshold", default_threshold))
            margin = float(req.get("margin", default_margin))
            image = load_image_from_request(req)
            result = predict_blueprint(
                image=image,
                model=model,
                classes=classes,
                image_size=image_size,
                mean=mean,
                std=std,
                mapping=mapping,
                device=device,
                threshold=threshold,
                margin=margin,
            )
            req_id = req.get("requestId")
            if req_id is not None:
                result["requestId"] = req_id
            sys.stdout.write(json.dumps(result) + "\n")
            sys.stdout.flush()
        except Exception as err:
            err_resp = {"success": False, "error": str(err)}
            if "req" in locals() and isinstance(req, dict) and "requestId" in req:
                err_resp["requestId"] = req["requestId"]
            sys.stdout.write(json.dumps(err_resp) + "\n")
            sys.stdout.flush()


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("image", type=Path, nargs="?", default=None, help="Path to blueprint image for single-shot classification")
    parser.add_argument("--worker", action="store_true", help="Run as persistent line-delimited JSON worker")
    parser.add_argument("--model", type=Path, default=DEFAULT_MODEL)
    parser.add_argument("--threshold", type=float, default=0.68, help="Minimum probability for an automatic layout choice")
    parser.add_argument("--margin", type=float, default=0.10, help="Minimum gap between first and second choice")
    args = parser.parse_args()

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model, classes, image_size, mean, std = load_checkpoint(args.model, device)

    with DEFAULT_MAPPING.open(encoding="utf-8") as file:
        mapping = json.load(file).get("preset_mapping", {})

    if args.worker or args.image is None:
        run_worker(model, classes, image_size, mean, std, mapping, device, args.threshold, args.margin)
    else:
        image = Image.open(args.image).convert("RGB")
        result = predict_blueprint(
            image=image,
            model=model,
            classes=classes,
            image_size=image_size,
            mean=mean,
            std=std,
            mapping=mapping,
            device=device,
            threshold=args.threshold,
            margin=args.margin,
        )
        print(json.dumps(result))


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        print(json.dumps({"success": False, "error": str(error)}))
        sys.exit(1)
