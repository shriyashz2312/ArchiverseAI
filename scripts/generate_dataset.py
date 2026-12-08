import os
import random
import math
import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageDraw

CLASSES = [
    "indira",
    "heathrow",
    "atlanta",
    "square",
    "rectangle",
    "simple_square",
    "lshape",
    "ushape",
    "tshape",
    "doublepier"
]

DATASET_DIR = "dataset"
CANVAS_SIZE = 512

# Classes WITH real injected images use 200; WITHOUT use 250 for better coverage
NUM_SAMPLES_REAL_CLASSES  = 200   # lshape, simple_square, rectangle, square, ushape
NUM_SAMPLES_SYNTH_CLASSES = 250   # atlanta, heathrow, indira, tshape, doublepier

REAL_BOOSTED_CLASSES = {"lshape", "simple_square", "rectangle", "square", "ushape"}

def create_base_canvas():
    """Create a 512x512 blueprint style canvas with faint grid lines."""
    img = Image.new("RGB", (CANVAS_SIZE, CANVAS_SIZE), color=(250, 250, 252))
    draw = ImageDraw.Draw(img)
    
    # Draw subtle background architectural grid
    grid_spacing = random.choice([32, 64])
    grid_color = (230, 235, 240)
    for x in range(0, CANVAS_SIZE, grid_spacing):
        draw.line([(x, 0), (x, CANVAS_SIZE)], fill=grid_color, width=1)
    for y in range(0, CANVAS_SIZE, grid_spacing):
        draw.line([(0, y), (CANVAS_SIZE, y)], fill=grid_color, width=1)
        
    return img, draw

def draw_layout(class_name, draw, variation_seed):
    """Draw floorplan layout geometry corresponding to the class type."""
    rng = random.Random(variation_seed)
    wall_color = (20, 24, 30)
    wall_width = rng.randint(4, 7)
    inner_wall_width = rng.randint(2, 4)

    cx, cy = CANVAS_SIZE // 2, CANVAS_SIZE // 2
    
    if class_name == "indira":
        # Indira Gandhi T3: Large central hub with bilateral extended piers & double-sided gates
        # Main Terminal Hub
        draw.rectangle([cx - 140, cy - 80, cx + 140, cy + 80], outline=wall_color, width=wall_width)
        # Left Pier Concourse
        draw.rectangle([cx - 230, cy - 35, cx - 140, cy + 35], outline=wall_color, width=wall_width)
        # Right Pier Concourse
        draw.rectangle([cx + 140, cy - 35, cx + 230, cy + 35], outline=wall_color, width=wall_width)
        # Internal check-in islands & security dividers
        draw.line([(cx - 80, cy - 80), (cx - 80, cy + 20)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx + 80, cy - 80), (cx + 80, cy + 20)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - 80, cy - 20), (cx + 80, cy - 20)], fill=wall_color, width=inner_wall_width)
        # Gate piers
        for gx in range(cx - 220, cx - 140, 25):
            draw.line([(gx, cy - 35), (gx, cy - 50)], fill=wall_color, width=2)
            draw.line([(gx, cy + 35), (gx, cy + 50)], fill=wall_color, width=2)
        for gx in range(cx + 150, cx + 230, 25):
            draw.line([(gx, cy - 35), (gx, cy - 50)], fill=wall_color, width=2)
            draw.line([(gx, cy + 35), (gx, cy + 50)], fill=wall_color, width=2)

    elif class_name == "heathrow":
        # London Heathrow T5: Broad multi-tier rectangular block + parallel satellite concourses
        # Main Terminal 5A
        draw.rectangle([cx - 180, cy - 140, cx + 180, cy - 40], outline=wall_color, width=wall_width)
        # Satellite Concourse 5B
        draw.rectangle([cx - 160, cy + 10, cx + 160, cy + 60], outline=wall_color, width=wall_width)
        # Satellite Concourse 5C
        draw.rectangle([cx - 160, cy + 90, cx + 160, cy + 140], outline=wall_color, width=wall_width)
        # Transit tunnels / link lines
        draw.line([(cx, cy - 40), (cx, cy + 90)], fill=wall_color, width=3)
        # Divider rooms in main building
        draw.line([(cx - 60, cy - 140), (cx - 60, cy - 40)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx + 60, cy - 140), (cx + 60, cy - 40)], fill=wall_color, width=inner_wall_width)

    elif class_name == "atlanta":
        # Atlanta Concourse: Very long linear concourse strip with perpendicular central stem
        # Main concourse strip
        draw.rectangle([cx - 220, cy - 40, cx + 220, cy + 40], outline=wall_color, width=wall_width)
        # Central landside hub stem
        draw.rectangle([cx - 40, cy - 150, cx + 40, cy - 40], outline=wall_color, width=wall_width)
        # Linear gate nodes
        for gx in range(cx - 200, cx + 210, 35):
            draw.line([(gx, cy - 40), (gx, cy - 60)], fill=wall_color, width=2)
            draw.line([(gx, cy + 40), (gx, cy + 60)], fill=wall_color, width=2)
        # Spine centerline
        draw.line([(cx - 200, cy), (cx + 200, cy)], fill=wall_color, width=1)

    elif class_name == "square":
        # Square Terminal: Distinct square perimeter with central open atrium & interior rooms
        draw.rectangle([cx - 140, cy - 140, cx + 140, cy + 140], outline=wall_color, width=wall_width)
        # Inner central atrium square
        draw.rectangle([cx - 50, cy - 50, cx + 50, cy + 50], outline=wall_color, width=wall_width)
        # Cross corridor walls
        draw.line([(cx - 140, cy - 50), (cx - 50, cy - 50)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx + 50, cy - 50), (cx + 140, cy - 50)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - 140, cy + 50), (cx - 50, cy + 50)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx + 50, cy + 50), (cx + 140, cy + 50)], fill=wall_color, width=inner_wall_width)

    elif class_name == "rectangle":
        # Rectangular Terminal: Long 2:1 aspect ratio rectangular layout
        draw.rectangle([cx - 180, cy - 90, cx + 180, cy + 90], outline=wall_color, width=wall_width)
        # Longitudinal corridor
        draw.line([(cx - 180, cy), (cx + 180, cy)], fill=wall_color, width=inner_wall_width)
        # Transverse room partitions
        draw.line([(cx - 90, cy - 90), (cx - 90, cy + 90)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx + 90, cy - 90), (cx + 90, cy + 90)], fill=wall_color, width=inner_wall_width)

    elif class_name == "simple_square":
        # Simple Square: Symmetric square, retail corners, lift boxes both sides,
        # departure lounge top-centre, check-in + security + baggage + arrival.
        S = rng.randint(140, 165)
        draw.rectangle([cx - S, cy - S, cx + S, cy + S], outline=wall_color, width=wall_width)
        # Column dividers
        draw.line([(cx - 80, cy - S), (cx - 80, cy - 60)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx + 80, cy - S), (cx + 80, cy - 60)], fill=wall_color, width=inner_wall_width)
        # Row dividers
        draw.line([(cx - S, cy - 60), (cx + S, cy - 60)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - S, cy - 10), (cx + S, cy - 10)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - S, cy + 50), (cx + S, cy + 50)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - S, cy + 90), (cx + S, cy + 90)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - S, cy + 120), (cx + S, cy + 120)], fill=wall_color, width=inner_wall_width)
        # Check-in counters
        for gx in range(cx - 60, cx + 65, 26):
            draw.rectangle([gx, cy - 8, gx + 18, cy + 6], outline=wall_color, width=1)
        # Security lanes
        for gx in range(cx - 55, cx + 60, 28):
            draw.rectangle([gx, cy + 53, gx + 18, cy + 85], outline=wall_color, width=1)
        # Baggage oval
        draw.ellipse([cx - 80, cy + 93, cx + 80, cy + 116], outline=wall_color, width=inner_wall_width)

    elif class_name == "lshape":
        # L Shape: Wide horizontal arm (full bottom), narrower vertical wing top-left.
        # Gates on top of horizontal arm + right side.
        # Horizontal arm
        draw.rectangle([cx - 150, cy - 30, cx + 150, cy + 150], outline=wall_color, width=wall_width)
        # Vertical wing top-left
        draw.rectangle([cx - 150, cy - 200, cx - 50, cy - 30], outline=wall_color, width=wall_width)
        # Clear junction
        draw.rectangle([cx - 148, cy - 32, cx - 52, cy - 28], fill=(250, 250, 252))
        # Left column right wall
        draw.line([(cx - 50, cy - 30), (cx - 50, cy + 150)], fill=wall_color, width=inner_wall_width)
        # Departure lounge top
        draw.line([(cx - 50, cy - 30), (cx + 150, cy - 30)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - 50, cy + 20), (cx + 150, cy + 20)], fill=wall_color, width=inner_wall_width)
        # Security row
        draw.line([(cx - 50, cy + 65), (cx + 150, cy + 65)], fill=wall_color, width=inner_wall_width)
        for gx in range(cx - 20, cx + 130, 28):
            draw.rectangle([gx, cy + 25, gx + 18, cy + 62], outline=wall_color, width=1)
        # Baggage oval
        draw.ellipse([cx + 0, cy + 72, cx + 140, cy + 108], outline=wall_color, width=inner_wall_width)
        # Arrival hall
        draw.line([(cx - 50, cy + 115), (cx + 150, cy + 115)], fill=wall_color, width=inner_wall_width)

    elif class_name == "ushape":
        # U Shape: Wide base + two tall vertical wings. Gates at top.
        BW = rng.randint(140, 160)  # half-base-width
        WW = rng.randint(55, 72)    # wing width
        WH = rng.randint(155, 175)  # wing height above base
        BH = rng.randint(45, 60)    # base height
        # Base
        draw.rectangle([cx - BW, cy + WH - BH, cx + BW, cy + WH], outline=wall_color, width=wall_width)
        # Left wing
        draw.rectangle([cx - BW, cy - WH + 20, cx - BW + WW, cy + WH - BH], outline=wall_color, width=wall_width)
        # Right wing
        draw.rectangle([cx + BW - WW, cy - WH + 20, cx + BW, cy + WH - BH], outline=wall_color, width=wall_width)
        # Clear junctions
        draw.rectangle([cx - BW + 2, cy + WH - BH - 2, cx - BW + WW - 2, cy + WH - BH + 2], fill=(250, 250, 252))
        draw.rectangle([cx + BW - WW + 2, cy + WH - BH - 2, cx + BW - 2, cy + WH - BH + 2], fill=(250, 250, 252))
        # Interior rows
        draw.line([(cx - BW + WW, cy - 20), (cx + BW - WW, cy - 20)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - BW + WW, cy + 35), (cx + BW - WW, cy + 35)], fill=wall_color, width=inner_wall_width)
        draw.line([(cx - BW + WW, cy + 80), (cx + BW - WW, cy + 80)], fill=wall_color, width=inner_wall_width)
        # Security lanes
        for gx in range(cx - BW + WW + 8, cx + BW - WW - 8, 26):
            draw.rectangle([gx, cy + 38, gx + 16, cy + 76], outline=wall_color, width=1)
        # Baggage oval
        draw.ellipse([cx - 75, cy + 83, cx + 75, cy + WH - BH - 5], outline=wall_color, width=inner_wall_width)

    elif class_name == "tshape":
        # T Shape: Long top horizontal bar + perpendicular central stem
        # Top crossbar
        draw.rectangle([cx - 180, cy - 130, cx + 180, cy - 40], outline=wall_color, width=wall_width)
        # Central stem
        draw.rectangle([cx - 50, cy - 40, cx + 50, cy + 140], outline=wall_color, width=wall_width)
        # Clear junction
        draw.rectangle([cx - 48, cy - 42, cx + 48, cy - 38], fill=(250, 250, 252))

    elif class_name == "doublepier":
        # Double Pier: Central spine with two parallel transverse pier concourses at both ends
        # Central spine
        draw.rectangle([cx - 40, cy - 140, cx + 40, cy + 140], outline=wall_color, width=wall_width)
        # Top pier concourse
        draw.rectangle([cx - 170, cy - 140, cx + 170, cy - 70], outline=wall_color, width=wall_width)
        # Bottom pier concourse
        draw.rectangle([cx - 170, cy + 70, cx + 170, cy + 140], outline=wall_color, width=wall_width)
        # Clear junctions
        draw.rectangle([cx - 38, cy - 138, cx + 38, cy - 72], fill=(250, 250, 252))
        draw.rectangle([cx - 38, cy + 72, cx + 38, cy + 138], fill=(250, 250, 252))

    # Add random architectural label markings / dimension ticks
    for _ in range(rng.randint(2, 5)):
        tx = rng.randint(50, CANVAS_SIZE - 50)
        ty = rng.randint(50, CANVAS_SIZE - 50)
        draw.line([(tx - 5, ty), (tx + 5, ty)], fill=(100, 110, 120), width=1)
        draw.line([(tx, ty - 5), (tx, ty + 5)], fill=(100, 110, 120), width=1)

def apply_augmentations(img):
    """Apply the required augmentations:
    - Rotation ±5°
    - Scale ±10%
    - Brightness
    - Contrast
    - Gaussian Noise
    - JPEG Compression
    - Small Translation
    - Minor Blur
    """
    # 1. Small Translation (±10px)
    dx = random.randint(-10, 10)
    dy = random.randint(-10, 10)
    translation_matrix = np.float32([[1, 0, dx], [0, 1, dy]])
    img_np = np.array(img)
    img_np = cv2.warpAffine(img_np, translation_matrix, (CANVAS_SIZE, CANVAS_SIZE), borderValue=(250, 250, 252))
    img = Image.fromarray(img_np)

    # 2. Rotation ±5°
    angle = random.uniform(-5.0, 5.0)
    img = img.rotate(angle, resample=Image.BICUBIC, fillcolor=(250, 250, 252))

    # 3. Scale ±10%
    scale = random.uniform(0.90, 1.10)
    w, h = img.size
    new_w, new_h = int(w * scale), int(h * scale)
    scaled_img = img.resize((new_w, new_h), resample=Image.BICUBIC)
    
    # Crop or pad back to CANVAS_SIZE
    canvas = Image.new("RGB", (CANVAS_SIZE, CANVAS_SIZE), color=(250, 250, 252))
    offset_x = (CANVAS_SIZE - new_w) // 2
    offset_y = (CANVAS_SIZE - new_h) // 2
    canvas.paste(scaled_img, (offset_x, offset_y))
    img = canvas

    # 4. Brightness
    brightness_factor = random.uniform(0.85, 1.15)
    img = ImageEnhance.Brightness(img).enhance(brightness_factor)

    # 5. Contrast
    contrast_factor = random.uniform(0.85, 1.15)
    img = ImageEnhance.Contrast(img).enhance(contrast_factor)

    # 6. Minor Blur (50% probability)
    if random.random() > 0.5:
        blur_radius = random.uniform(0.3, 0.8)
        img = img.filter(ImageFilter.GaussianBlur(radius=blur_radius))

    # Convert to numpy array for noise & JPEG compression
    img_np = np.array(img, dtype=np.float32)

    # 7. Gaussian Noise
    if random.random() > 0.3:
        noise_std = random.uniform(2.0, 8.0)
        noise = np.random.normal(0, noise_std, img_np.shape)
        img_np = np.clip(img_np + noise, 0, 255).astype(np.uint8)
    else:
        img_np = img_np.astype(np.uint8)

    # 8. JPEG Compression simulation
    if random.random() > 0.3:
        quality = random.randint(40, 85)
        encode_param = [int(cv2.IMWRITE_JPEG_QUALITY), quality]
        _, enc_img = cv2.imencode('.jpg', img_np, encode_param)
        img_np = cv2.imdecode(enc_img, 1)

    return Image.fromarray(img_np)

def generate_dataset():
    print(f"Generating dataset in '{DATASET_DIR}/' across {len(CLASSES)} classes...")
    os.makedirs(DATASET_DIR, exist_ok=True)

    total_generated = 0
    for cls in CLASSES:
        cls_dir = os.path.join(DATASET_DIR, cls)
        os.makedirs(cls_dir, exist_ok=True)

        # Use fewer synthetic samples for classes that already have real injected images
        n = NUM_SAMPLES_REAL_CLASSES if cls in REAL_BOOSTED_CLASSES else NUM_SAMPLES_SYNTH_CLASSES
        print(f"  -> Generating {n} augmented images for class '{cls}'...")

        for i in range(n):
            base_img, draw = create_base_canvas()
            draw_layout(cls, draw, variation_seed=i)
            augmented_img = apply_augmentations(base_img)

            output_path = os.path.join(cls_dir, f"{cls}_{i+1:04d}.jpg")
            augmented_img.save(output_path, "JPEG", quality=90)
            total_generated += 1

    print(f"Dataset generation complete! Successfully created {total_generated} images in '{DATASET_DIR}/'.")

if __name__ == "__main__":
    generate_dataset()
