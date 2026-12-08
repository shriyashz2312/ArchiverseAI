"""
inject_real_images.py
=====================
Two-mode real-image injector:

MODE A – Programmatic blueprints (always runs):
  Draws pixel-accurate, detailed floor plans that match the 5 terminal
  blueprints the user uploaded, using PIL. Generates 40 augmented variants
  each → 200 high-fidelity extra images spread across the 5 classes.

MODE B – User-supplied real images (runs if files exist):
  If you drop any real JPEG/PNG images into:
      real_images/<classname>/<any_name>.jpg
  this script will load them and generate 30 augmented variants each.

Supported class folder names (must match dataset/):
  lshape, simple_square, rectangle, square, ushape,
  tshape, doublepier, atlanta, heathrow, indira
"""

import os
import random
import math
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

# ─── Config ───────────────────────────────────────────────────────────────────
DATASET_DIR   = "dataset"
REAL_IMG_DIR  = "real_images"          # optional user-drop folder
CANVAS        = 512
AUG_PER_PROG  = 40                     # augmented copies per programmatic image
AUG_PER_REAL  = 30                     # augmented copies per user real image
PROG_CLASSES  = ["lshape", "simple_square", "rectangle", "square", "ushape"]

# ─── Helpers ──────────────────────────────────────────────────────────────────
def make_canvas():
    img = Image.new("RGB", (CANVAS, CANVAS), (252, 252, 254))
    draw = ImageDraw.Draw(img)
    # Fine architectural grid
    for x in range(0, CANVAS, 32):
        draw.line([(x, 0), (x, CANVAS)], fill=(235, 237, 242), width=1)
    for y in range(0, CANVAS, 32):
        draw.line([(0, y), (CANVAS, y)], fill=(235, 237, 242), width=1)
    return img, draw


def wall(draw, x1, y1, x2, y2, w=5, c=(18, 20, 28)):
    draw.rectangle([x1, y1, x2, y2], outline=c, width=w)


def line(draw, pts, w=2, c=(18, 20, 28)):
    draw.line(pts, fill=c, width=w)


def label(draw, text, x, y, size=9):
    try:
        draw.text((x, y), text, fill=(40, 50, 65))
    except Exception:
        pass


def dim_tick(draw, x, y):
    draw.line([(x - 5, y), (x + 5, y)], fill=(90, 100, 115), width=1)
    draw.line([(x, y - 5), (x, y + 5)], fill=(90, 100, 115), width=1)


def gate_arrow(draw, x, y, direction="up", length=18):
    """Draw a small gate arrow."""
    c = (18, 20, 28)
    if direction == "up":
        draw.line([(x, y), (x, y - length)], fill=c, width=2)
        draw.polygon([(x, y - length), (x - 4, y - length + 6), (x + 4, y - length + 6)], fill=c)
    elif direction == "down":
        draw.line([(x, y), (x, y + length)], fill=c, width=2)
        draw.polygon([(x, y + length), (x - 4, y + length - 6), (x + 4, y + length - 6)], fill=c)
    elif direction == "left":
        draw.line([(x, y), (x - length, y)], fill=c, width=2)
        draw.polygon([(x - length, y), (x - length + 6, y - 4), (x - length + 6, y + 4)], fill=c)
    elif direction == "right":
        draw.line([(x, y), (x + length, y)], fill=c, width=2)
        draw.polygon([(x + length, y), (x + length - 6, y - 4), (x + length - 6, y + 4)], fill=c)


# ─── Programmatic Blueprint Drawers ───────────────────────────────────────────

def draw_lshape(seed=0):
    """
    3. L-SHAPED TERMINAL
    ─ Horizontal base (full width), vertical wing top-left.
    Gates top (4), right side (4).
    Zones: Retail, Lift, Lounge, Service Area (left col) +
           Departure Lounge, Check-in Hall, Security, Baggage Claim, Arrival Hall.
    """
    rng = random.Random(seed)
    img, draw = make_canvas()
    cx, cy = CANVAS // 2, CANVAS // 2 + 20

    W = rng.randint(4, 6)
    IW = rng.randint(2, 3)

    # Outer L perimeter
    # Horizontal arm: full width bottom section
    wall(draw, 60, cy - 30, 450, cy + 160, W)
    # Vertical arm: top-left wing
    wall(draw, 60, cy - 200, 200, cy - 30, W)
    # Erase junction seam
    draw.rectangle([62, cy - 32, 198, cy - 28], fill=(252, 252, 254))

    # Interior walls
    # Left column dividers
    line(draw, [(60, cy + 30), (200, cy + 30)], IW)    # Lounge / Check-in split
    line(draw, [(60, cy + 90), (200, cy + 90)], IW)    # Service area top
    line(draw, [(200, cy - 30), (200, cy + 160)], IW)  # Left column right wall

    # Departure lounge top strip
    line(draw, [(200, cy - 30), (450, cy - 30)], IW)
    line(draw, [(310, cy - 30), (310, cy + 10)], IW)   # Departure lounge divider

    # Check-in hall middle
    line(draw, [(200, cy + 30)], IW)
    line(draw, [(200, cy + 30), (450, cy + 30)], IW)

    # Security screening
    line(draw, [(200, cy + 75), (450, cy + 75)], IW)
    # Security lanes
    for gx in range(230, 420, 30):
        draw.rectangle([gx, cy + 35, gx + 18, cy + 72], outline=(18, 20, 28), width=1)

    # Baggage claim oval
    draw.ellipse([230, cy + 85, 420, cy + 125], outline=(18, 20, 28), width=IW)

    # Arrival Hall bottom strip
    line(draw, [(200, cy + 130), (450, cy + 130)], IW)

    # Top gates (on horizontal arm top edge)
    for gx in [160, 240, 320, 400]:
        gate_arrow(draw, gx, cy - 30, "up")
    label(draw, "GATE 1", 145, cy - 55)
    label(draw, "GATE 2", 225, cy - 55)
    label(draw, "GATE 3", 305, cy - 55)
    label(draw, "GATE 4", 385, cy - 55)

    # Right side gates
    for gy, n in [(cy + 10, 5), (cy + 55, 6), (cy + 100, 7), (cy + 140, 8)]:
        gate_arrow(draw, 450, gy, "right")
        label(draw, f"GATE {n}", 455, gy - 5)

    # Zone labels
    label(draw, "RETAIL", 70, cy - 185)
    label(draw, "LIFT", 80, cy - 120)
    label(draw, "LOUNGE", 68, cy + 40)
    label(draw, "SERVICE AREA", 62, cy + 95)
    label(draw, "DEPARTURE LOUNGE", 210, cy - 22)
    label(draw, "CHECK-IN HALL", 220, cy + 8)
    label(draw, "SECURITY SCREENING", 210, cy + 50)
    label(draw, "BAGGAGE CLAIM", 225, cy + 102)
    label(draw, "ARRIVAL HALL", 225, cy + 138)

    # Title
    label(draw, "3. L-SHAPED TERMINAL", 120, 12)

    # Dim ticks
    for _ in range(rng.randint(4, 7)):
        dim_tick(draw, rng.randint(70, 440), rng.randint(70, 440))

    return img


def draw_simple_square(seed=0):
    """
    4. SIMPLE SQUARE TERMINAL
    ─ Square perimeter, symmetric, gates on 3 sides, retail corners.
    Zones: Retail (corners), Departure Lounge (centre-top),
           Check-in Hall, Security Screening, Baggage Claim, Arrival Hall.
    """
    rng = random.Random(seed)
    img, draw = make_canvas()
    cx, cy = CANVAS // 2, CANVAS // 2

    W = rng.randint(4, 6)
    IW = rng.randint(2, 3)
    S = rng.randint(160, 175)  # half-size

    # Outer perimeter
    wall(draw, cx - S, cy - S, cx + S, cy + S, W)

    # Horizontal internal dividers
    line(draw, [(cx - S, cy - 60), (cx + S, cy - 60)], IW)  # Departure lounge bottom
    line(draw, [(cx - S, cy - 10), (cx + S, cy - 10)], IW)  # Check-in top
    line(draw, [(cx - S, cy + 50), (cx + S, cy + 50)], IW)  # Security top
    line(draw, [(cx - S, cy + 90), (cx + S, cy + 90)], IW)  # Baggage top
    line(draw, [(cx - S, cy + 120), (cx + S, cy + 120)], IW)  # Arrival hall

    # Vertical dividers (retail vs departure)
    line(draw, [(cx - 80, cy - S), (cx - 80, cy - 60)], IW)
    line(draw, [(cx + 80, cy - S), (cx + 80, cy - 60)], IW)

    # Lift boxes
    for lx in [cx - S + 8, cx + S - 30]:
        draw.rectangle([lx, cy - 10, lx + 22, cy + 22], outline=(18, 20, 28), width=IW)
        label(draw, "LIFT", lx + 2, cy + 4)

    # Check-in counters
    for gx in range(cx - 70, cx + 75, 28):
        draw.rectangle([gx, cy - 8, gx + 20, cy + 8], outline=(18, 20, 28), width=1)

    # Security lanes
    for gx in range(cx - 60, cx + 65, 30):
        draw.rectangle([gx, cy + 53, gx + 20, cy + 85], outline=(18, 20, 28), width=1)

    # Baggage claim oval
    draw.ellipse([cx - 90, cy + 94, cx + 90, cy + 118], outline=(18, 20, 28), width=IW)

    # Top gates (3)
    for gx, n in [(cx - 80, 1), (cx, 2), (cx + 80, 3)]:
        gate_arrow(draw, gx, cy - S, "up")
        label(draw, f"GATE {n}", gx - 10, cy - S - 22)

    # Left gates
    gate_arrow(draw, cx - S, cy, "left")
    label(draw, "GATE 6", cx - S - 50, cy - 5)

    # Right gates
    for gy, n in [(cy - 60, 4), (cy + 10, 5 if False else 7)]:
        gate_arrow(draw, cx + S, gy, "right")
        label(draw, f"GATE {4 if gy == cy - 60 else 7}", cx + S + 4, gy - 5)

    # Bottom entry arrow
    draw.polygon([(cx, cy + S + 18), (cx - 6, cy + S + 6), (cx + 6, cy + S + 6)], fill=(18, 20, 28))
    label(draw, "MAIN ENTRANCE", cx - 35, cy + S + 20)

    # Zone labels
    label(draw, "RETAIL", cx - S + 5, cy - S + 8)
    label(draw, "RETAIL", cx + 90, cy - S + 8)
    label(draw, "DEPARTURE LOUNGE", cx - 55, cy - 52)
    label(draw, "CHECK-IN HALL", cx - 45, cy - 7)
    label(draw, "SECURITY SCREENING", cx - 60, cy + 54)
    label(draw, "BAGGAGE CLAIM", cx - 48, cy + 98)
    label(draw, "ARRIVAL HALL", cx - 40, cy + 124)
    label(draw, "LOUNGE", cx - S + 5, cy + 55)
    label(draw, "LOUNGE", cx + 90, cy + 55)

    label(draw, "4. SIMPLE SQUARE TERMINAL", cx - 80, 12)

    for _ in range(rng.randint(4, 7)):
        dim_tick(draw, rng.randint(70, 440), rng.randint(70, 440))

    return img


def draw_rectangle(seed=0):
    """
    2. RECTANGULAR TERMINAL
    ─ Wide 2:1 landscape rectangle. Gates on top (4) + both sides (3 each).
    Two Retail/Lift/Lounge columns on left & right.
    Central: Departure Lounge, Check-in, Security, Baggage, Arrival.
    """
    rng = random.Random(seed)
    img, draw = make_canvas()
    cx, cy = CANVAS // 2, CANVAS // 2 + 10

    W = rng.randint(4, 6)
    IW = rng.randint(2, 3)

    # Outer rectangle (wide)
    wall(draw, 40, cy - 170, 470, cy + 170, W)

    # Vertical column dividers
    line(draw, [(155, cy - 170), (155, cy + 170)], IW)   # Left col right edge
    line(draw, [(355, cy - 170), (355, cy + 170)], IW)   # Right col left edge

    # Horizontal rows
    line(draw, [(155, cy - 80), (355, cy - 80)], IW)     # Dep lounge bottom
    line(draw, [(155, cy - 20), (355, cy - 20)], IW)     # Check-in top
    line(draw, [(155, cy + 40), (355, cy + 40)], IW)     # Security top
    line(draw, [(155, cy + 80), (355, cy + 80)], IW)     # Baggage top
    line(draw, [(155, cy + 120), (355, cy + 120)], IW)   # Arrival hall top

    # Left column sub-dividers
    line(draw, [(40, cy - 50), (155, cy - 50)], IW)      # Lift
    line(draw, [(40, cy + 30), (155, cy + 30)], IW)      # Restroom
    line(draw, [(40, cy + 90), (155, cy + 90)], IW)      # Lounge top

    # Right column sub-dividers
    line(draw, [(355, cy - 50), (470, cy - 50)], IW)
    line(draw, [(355, cy + 30), (470, cy + 30)], IW)
    line(draw, [(355, cy + 90), (470, cy + 90)], IW)

    # Lift boxes left
    for ly in [cy - 168, cy - 140]:
        draw.rectangle([45, ly, 80, ly + 24], outline=(18, 20, 28), width=IW)
        label(draw, "LIFT", 48, ly + 6)

    # Lift boxes right
    for ly in [cy - 168, cy - 140]:
        draw.rectangle([388, ly, 422, ly + 24], outline=(18, 20, 28), width=IW)
        label(draw, "LIFT", 392, ly + 6)

    # Restroom icons left & right
    for xr in [60, 400]:
        draw.rectangle([xr, cy + 35, xr + 20, cy + 55], outline=(18, 20, 28), width=1)

    # Check-in counters
    for gx in range(175, 340, 24):
        draw.rectangle([gx, cy - 18, gx + 16, cy + 0], outline=(18, 20, 28), width=1)

    # Security lanes
    for gx in range(175, 345, 28):
        draw.rectangle([gx, cy + 44, gx + 18, cy + 76], outline=(18, 20, 28), width=1)

    # Baggage claim oval
    draw.ellipse([185, cy + 84, 365, cy + 116], outline=(18, 20, 28), width=IW)

    # Top gates (4)
    for gx, n in [(cx - 90, 1), (cx - 30, 2), (cx + 30, 3), (cx + 90, 4)]:
        gate_arrow(draw, gx, cy - 170, "up")
        label(draw, f"GATE {n}", gx - 10, cy - 192)

    # Left gates (3)
    for gy, n in [(cy - 100, 8), (cy + 0, 7), (cy + 100, 6)]:
        gate_arrow(draw, 40, gy, "left")
        label(draw, f"GATE {n}", 0, gy - 5)

    # Right gates (3)
    for gy, n in [(cy - 100, 5), (cy + 0, 9), (cy + 100, 10)]:
        gate_arrow(draw, 470, gy, "right")
        label(draw, f"GATE {n}", 474, gy - 5)

    # Main entrance bottom
    draw.polygon([(cx, cy + 188), (cx - 6, cy + 174), (cx + 6, cy + 174)], fill=(18, 20, 28))
    label(draw, "MAIN ENTRANCE", cx - 38, cy + 190)

    # Zone labels
    label(draw, "RETAIL", 50, cy - 162)
    label(draw, "RETAIL", 380, cy - 162)
    label(draw, "DEPARTURE LOUNGE", cx - 60, cy - 74)
    label(draw, "CHECK-IN HALL", cx - 45, cy - 16)
    label(draw, "SECURITY SCREENING", cx - 60, cy + 44)
    label(draw, "BAGGAGE CLAIM", cx - 48, cy + 90)
    label(draw, "ARRIVAL HALL", cx - 40, cy + 124)
    label(draw, "LOUNGE", 55, cy + 95)
    label(draw, "LOUNGE", 375, cy + 95)

    label(draw, "2. RECTANGULAR TERMINAL", cx - 75, 12)

    for _ in range(rng.randint(4, 8)):
        dim_tick(draw, rng.randint(50, 460), rng.randint(50, 460))

    return img


def draw_square(seed=0):
    """
    1. SQUARE / CENTRAL TERMINAL
    ─ Large square, gates on ALL 4 sides (12 total).
    Retail corners, Lift boxes, Departure Lounge, Check-in,
    Security Screening, Baggage Claim, Arrival Hall, Service Areas.
    """
    rng = random.Random(seed)
    img, draw = make_canvas()
    cx, cy = CANVAS // 2, CANVAS // 2 + 5

    W = rng.randint(5, 7)
    IW = rng.randint(2, 3)
    S = rng.randint(170, 185)

    # Outer perimeter
    wall(draw, cx - S, cy - S, cx + S, cy + S, W)

    # Column dividers
    line(draw, [(cx - 80, cy - S), (cx - 80, cy + S)], IW)
    line(draw, [(cx + 80, cy - S), (cx + 80, cy + S)], IW)

    # Row dividers
    line(draw, [(cx - S, cy - 80), (cx + S, cy - 80)], IW)   # Dep lounge bottom
    line(draw, [(cx - S, cy - 20), (cx + S, cy - 20)], IW)   # Check-in top
    line(draw, [(cx - S, cy + 40), (cx + S, cy + 40)], IW)   # Security top
    line(draw, [(cx - S, cy + 80), (cx + S, cy + 80)], IW)   # Baggage top
    line(draw, [(cx - S, cy + 120), (cx + S, cy + 120)], IW) # Arrival hall top

    # Corner sub-dividers
    line(draw, [(cx - S, cy - 100), (cx - 80, cy - 100)], IW)
    line(draw, [(cx + 80, cy - 100), (cx + S, cy - 100)], IW)
    line(draw, [(cx - S, cy + 100), (cx - 80, cy + 100)], IW)
    line(draw, [(cx + 80, cy + 100), (cx + S, cy + 100)], IW)

    # Lift boxes
    for lx, ly in [(cx - S + 5, cy - S + 5), (cx - S + 5, cy - S + 38),
                   (cx + S - 40, cy - S + 5), (cx + S - 40, cy - S + 38)]:
        draw.rectangle([lx, ly, lx + 30, ly + 26], outline=(18, 20, 28), width=IW)
        label(draw, "LIFT", lx + 5, ly + 6)

    # Check-in counters
    for gx in range(cx - 65, cx + 70, 22):
        draw.rectangle([gx, cy - 18, gx + 14, cy + 0], outline=(18, 20, 28), width=1)

    # Security lanes
    for gx in range(cx - 65, cx + 70, 26):
        draw.rectangle([gx, cy + 44, gx + 16, cy + 76], outline=(18, 20, 28), width=1)

    # Baggage claim oval
    draw.ellipse([cx - 90, cy + 84, cx + 90, cy + 116], outline=(18, 20, 28), width=IW)

    # Gates - all 4 sides
    # Top (4 gates)
    for gx, n in [(cx - 90, 1), (cx - 30, 2), (cx + 30, 3), (cx + 90, 4)]:
        gate_arrow(draw, gx, cy - S, "up")
        label(draw, f"GATE {n}", gx - 10, cy - S - 22)

    # Bottom (2 gates)
    for gx, n in [(cx - 40, 9), (cx + 40, 8)]:
        gate_arrow(draw, gx, cy + S, "down")
        label(draw, f"GATE {n}", gx - 10, cy + S + 8)

    # Left (3 gates)
    for gy, n in [(cy - 130, 12), (cy - 10, 11), (cy + 80, 10)]:
        gate_arrow(draw, cx - S, gy, "left")
        label(draw, f"GATE {n}", cx - S - 48, gy - 5)

    # Right (2 gates)
    for gy, n in [(cy - 80, 5), (cy + 30, 6 if False else 7)]:
        gate_arrow(draw, cx + S, gy, "right")
        label(draw, f"GATE {5 if gy == cy - 80 else 7}", cx + S + 4, gy - 5)

    # Zone labels
    label(draw, "RETAIL", cx - S + 5, cy - S + 8)
    label(draw, "RETAIL", cx + 85, cy - S + 8)
    label(draw, "DEPARTURE LOUNGE", cx - 60, cy - 76)
    label(draw, "CHECK-IN HALL", cx - 50, cy - 17)
    label(draw, "SECURITY SCREENING", cx - 65, cy + 44)
    label(draw, "BAGGAGE CLAIM", cx - 50, cy + 88)
    label(draw, "ARRIVAL HALL", cx - 42, cy + 124)
    label(draw, "LOUNGE", cx - S + 5, cy + 84)
    label(draw, "LOUNGE", cx + 85, cy + 84)
    label(draw, "SERVICE AREA", cx - S + 5, cy + 105)
    label(draw, "SERVICE AREA", cx + 85, cy + 105)

    label(draw, "1. SQUARE / CENTRAL TERMINAL", cx - 95, 12)

    for _ in range(rng.randint(5, 9)):
        dim_tick(draw, rng.randint(50, 460), rng.randint(50, 460))

    return img


def draw_ushape(seed=0):
    """
    5. U-SHAPED TERMINAL
    ─ Wide base + two vertical wings. Gates top (5) + sides.
    Retail (top corners), Lift boxes, Security, Baggage, Arrival.
    """
    rng = random.Random(seed)
    img, draw = make_canvas()
    cx, cy = CANVAS // 2, CANVAS // 2 + 10

    W = rng.randint(4, 6)
    IW = rng.randint(2, 3)

    BW = rng.randint(140, 155)  # half base width
    WW = rng.randint(55, 68)    # wing width
    WH = rng.randint(170, 185)  # wing height
    BH = rng.randint(50, 62)    # base height

    # Base
    wall(draw, cx - BW, cy + WH - BH, cx + BW, cy + WH, W)
    # Left wing
    wall(draw, cx - BW, cy - WH + 30, cx - BW + WW, cy + WH - BH, W)
    # Right wing
    wall(draw, cx + BW - WW, cy - WH + 30, cx + BW, cy + WH - BH, W)

    # Clear junctions
    draw.rectangle([cx - BW + 2, cy + WH - BH - 2, cx - BW + WW - 2, cy + WH - BH + 2], fill=(252, 252, 254))
    draw.rectangle([cx + BW - WW + 2, cy + WH - BH - 2, cx + BW - 2, cy + WH - BH + 2], fill=(252, 252, 254))

    # Interior of centre open space — horizontal rows
    line(draw, [(cx - BW + WW, cy - WH + 30), (cx + BW - WW, cy - WH + 30)], IW)
    line(draw, [(cx - BW + WW, cy - 30), (cx + BW - WW, cy - 30)], IW)  # Check-in top
    line(draw, [(cx - BW + WW, cy + 30), (cx + BW - WW, cy + 30)], IW)  # Security top
    line(draw, [(cx - BW + WW, cy + 80), (cx + BW - WW, cy + 80)], IW)  # Baggage top

    # Lift boxes in wings
    for lx, ly in [(cx - BW + 5, cy - WH + 35), (cx + BW - WW + 5, cy - WH + 35)]:
        draw.rectangle([lx, ly, lx + 30, ly + 25], outline=(18, 20, 28), width=IW)
        label(draw, "LIFT", lx + 5, ly + 6)

    # Restroom icons in wings
    for lx in [cx - BW + 12, cx + BW - WW + 12]:
        draw.rectangle([lx, cy - 10, lx + 18, cy + 18], outline=(18, 20, 28), width=1)

    # Check-in counters
    for gx in range(cx - BW + WW + 10, cx + BW - WW - 10, 25):
        draw.rectangle([gx, cy - 28, gx + 16, cy - 12], outline=(18, 20, 28), width=1)

    # Security lanes
    for gx in range(cx - BW + WW + 10, cx + BW - WW - 10, 28):
        draw.rectangle([gx, cy + 34, gx + 18, cy + 75], outline=(18, 20, 28), width=1)

    # Baggage claim oval
    draw.ellipse([cx - 90, cy + 84, cx + 90, cy + WH - BH - 5], outline=(18, 20, 28), width=IW)

    # Top gates (5)
    for gx, n in [(cx - 100, 1), (cx - 50, 2), (cx, 3), (cx + 50, 4), (cx + 100, 5)]:
        gate_arrow(draw, gx, cy - WH + 30, "up")
        label(draw, f"GATE {n}", gx - 12, cy - WH + 8)

    # Left side gates
    for gy, n in [(cy - WH + 80, 12), (cy - WH + 130, 11), (cy - WH + 180, 10)]:
        gate_arrow(draw, cx - BW, gy, "left")
        label(draw, f"GATE {n}", cx - BW - 48, gy - 5)

    # Right side gates
    for gy, n in [(cy - WH + 80, 6), (cy - WH + 130, 7), (cy - WH + 180, 8)]:
        gate_arrow(draw, cx + BW, gy, "right")
        label(draw, f"GATE {n}", cx + BW + 4, gy - 5)

    # Main entrance
    draw.polygon([(cx, cy + WH + 18), (cx - 6, cy + WH + 5), (cx + 6, cy + WH + 5)], fill=(18, 20, 28))
    label(draw, "MAIN ENTRANCE", cx - 38, cy + WH + 20)

    # Zone labels
    label(draw, "RETAIL", cx - BW + 5, cy - WH + 35)
    label(draw, "RETAIL", cx + BW - WW + 5, cy - WH + 35)
    label(draw, "CHECK-IN HALL", cx - 45, cy - 28)
    label(draw, "SECURITY SCREENING", cx - 60, cy + 34)
    label(draw, "BAGGAGE CLAIM", cx - 45, cy + 88)
    label(draw, "LOUNGE", cx - BW + 5, cy + 30)
    label(draw, "LOUNGE", cx + BW - WW + 5, cy + 30)
    label(draw, "SERVICE AREA", cx - BW + 5, cy + WH - BH - 25)
    label(draw, "SERVICE AREA", cx + BW - WW + 5, cy + WH - BH - 25)

    label(draw, "5. U-SHAPED TERMINAL", cx - 70, 12)

    for _ in range(rng.randint(4, 8)):
        dim_tick(draw, rng.randint(50, 460), rng.randint(50, 460))

    return img


# ─── Augmentation Pipeline ────────────────────────────────────────────────────

def augment(img, seed=None):
    """Full augmentation pipeline — returns a PIL Image."""
    if seed is not None:
        random.seed(seed)
        np.random.seed(seed)

    img_np = np.array(img)

    # 1. Random rotation ±15°
    angle = random.uniform(-15, 15)
    h, w = img_np.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2, h / 2), angle, 1.0)
    img_np = cv2.warpAffine(img_np, M, (w, h), borderValue=(252, 252, 254))

    # 2. Random translation ±20px
    dx, dy = random.randint(-20, 20), random.randint(-20, 20)
    T = np.float32([[1, 0, dx], [0, 1, dy]])
    img_np = cv2.warpAffine(img_np, T, (w, h), borderValue=(252, 252, 254))

    # 3. Scale ±15%
    scale = random.uniform(0.85, 1.15)
    new_w, new_h = int(w * scale), int(h * scale)
    img_np = cv2.resize(img_np, (new_w, new_h))
    canvas = np.full((h, w, 3), (252, 252, 254), dtype=np.uint8)
    ox, oy = (w - new_w) // 2, (h - new_h) // 2
    if new_w <= w and new_h <= h:
        canvas[oy:oy + new_h, ox:ox + new_w] = img_np
    else:
        canvas = img_np[:h, :w]
    img_np = canvas

    # 4. Horizontal flip (50%)
    if random.random() > 0.5:
        img_np = cv2.flip(img_np, 1)

    # 5. Vertical flip (25%)
    if random.random() > 0.75:
        img_np = cv2.flip(img_np, 0)

    img = Image.fromarray(img_np)

    # 6. Brightness
    img = ImageEnhance.Brightness(img).enhance(random.uniform(0.80, 1.20))

    # 7. Contrast
    img = ImageEnhance.Contrast(img).enhance(random.uniform(0.80, 1.20))

    # 8. Sharpness (50%)
    if random.random() > 0.5:
        img = ImageEnhance.Sharpness(img).enhance(random.uniform(0.5, 2.5))

    # 9. Blur (40%)
    if random.random() > 0.6:
        img = img.filter(ImageFilter.GaussianBlur(radius=random.uniform(0.3, 1.2)))

    img_np = np.array(img, dtype=np.float32)

    # 10. Gaussian noise
    if random.random() > 0.3:
        noise = np.random.normal(0, random.uniform(2, 10), img_np.shape)
        img_np = np.clip(img_np + noise, 0, 255).astype(np.uint8)
    else:
        img_np = img_np.astype(np.uint8)

    # 11. JPEG compression sim (50%)
    if random.random() > 0.5:
        q = random.randint(50, 92)
        _, enc = cv2.imencode('.jpg', img_np, [int(cv2.IMWRITE_JPEG_QUALITY), q])
        img_np = cv2.imdecode(enc, 1)

    return Image.fromarray(img_np)


# ─── Drawer Map ───────────────────────────────────────────────────────────────
PROG_DRAWERS = {
    "lshape":        draw_lshape,
    "simple_square": draw_simple_square,
    "rectangle":     draw_rectangle,
    "square":        draw_square,
    "ushape":        draw_ushape,
}


# ─── Main ─────────────────────────────────────────────────────────────────────

def inject_programmatic():
    print("\n[Mode A] Injecting programmatic high-fidelity blueprints...")
    for cls, drawer in PROG_DRAWERS.items():
        out_dir = os.path.join(DATASET_DIR, cls)
        os.makedirs(out_dir, exist_ok=True)

        # Count existing files to avoid overwriting
        existing = [f for f in os.listdir(out_dir) if f.startswith("real_prog_")]
        start_idx = len(existing)

        print(f"  -> [{cls}] Generating {AUG_PER_PROG} augmented variants of programmatic blueprint...")
        base_img = drawer(seed=42)  # deterministic base image

        for i in range(AUG_PER_PROG):
            aug = augment(base_img, seed=1000 + i)
            path = os.path.join(out_dir, f"real_prog_{cls}_{start_idx + i + 1:04d}.jpg")
            aug.save(path, "JPEG", quality=92)

        # Also vary the base shape slightly
        for variant in range(5):
            base_v = drawer(seed=100 + variant)
            for j in range(4):
                aug = augment(base_v, seed=2000 + variant * 10 + j)
                path = os.path.join(out_dir, f"real_prog_{cls}_v{variant}_{j:02d}.jpg")
                aug.save(path, "JPEG", quality=92)

        total_new = AUG_PER_PROG + 5 * 4
        print(f"     Saved {total_new} images to '{out_dir}/'")


def inject_user_real():
    if not os.path.exists(REAL_IMG_DIR):
        print(f"\n[Mode B] '{REAL_IMG_DIR}/' folder not found — skipping user real images.")
        print(f"  Tip: Create '{REAL_IMG_DIR}/<classname>/<image>.jpg' to add real images next time.\n")
        return

    print(f"\n[Mode B] Scanning '{REAL_IMG_DIR}/' for user-supplied real images...")
    total_added = 0
    for cls in os.listdir(REAL_IMG_DIR):
        src_dir = os.path.join(REAL_IMG_DIR, cls)
        if not os.path.isdir(src_dir):
            continue
        out_dir = os.path.join(DATASET_DIR, cls)
        os.makedirs(out_dir, exist_ok=True)

        imgs = [f for f in os.listdir(src_dir) if f.lower().endswith(('.jpg', '.jpeg', '.png', '.webp'))]
        if not imgs:
            continue

        print(f"  -> [{cls}] Found {len(imgs)} real image(s). Augmenting {AUG_PER_REAL}x each...")
        for fname in imgs:
            try:
                img = Image.open(os.path.join(src_dir, fname)).convert("RGB").resize((CANVAS, CANVAS), Image.LANCZOS)
                stem = os.path.splitext(fname)[0]
                for i in range(AUG_PER_REAL):
                    aug = augment(img, seed=3000 + i)
                    path = os.path.join(out_dir, f"real_user_{stem}_{i + 1:04d}.jpg")
                    aug.save(path, "JPEG", quality=92)
                    total_added += 1
            except Exception as e:
                print(f"     Warning: Could not process '{fname}': {e}")

    if total_added:
        print(f"  Total user-real images injected: {total_added}")
    else:
        print("  No valid images found in real_images/.")


if __name__ == "__main__":
    print("=" * 60)
    print("  Blueprint Real-Image Injector")
    print("=" * 60)
    inject_programmatic()
    inject_user_real()
    print("\nDone! Re-run train_classifier.py to retrain with new data.")
