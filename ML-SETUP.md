# Improved blueprint classifier

The original archive is missing both scripts that its server calls for model inference. This folder now provides them.

1. Install Python 3.10 or later, then run `py -m pip install -r requirements-ml.txt`.
2. Train a new model with `py scripts/train_classifier.py`. The first run downloads ImageNet weights unless `--no-pretrained` is supplied.
3. Start the app normally. The server will automatically call `scripts/classify_blueprint.py` for each uploaded image.

The new pipeline preserves the plan aspect ratio, trains with small scan/export variations, holds out 20% of every layout class for validation, saves only the best validation checkpoint, and returns `uncertain` when the model cannot safely distinguish layouts. Add correctly labelled examples to the matching folder in `dataset/`, then retrain whenever production uploads differ from the provided samples.
