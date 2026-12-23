from pathlib import Path

import cv2
import numpy as np
from PIL import Image


root = Path(__file__).resolve().parents[1]
atlas = Image.new('RGBA', (1280, 1680))
for i in range(3):
    with Image.open(root/'build'/f'car-{i}.png') as photo:
        rgb = cv2.bilateralFilter(np.asarray(photo.convert('RGB')), 7, 31, 3)
        filtered = Image.fromarray(rgb)
        filtered.putalpha(photo.getchannel('A'))
        atlas.paste(filtered, (0, i*560))
atlas.save(root/'media/garage.webp', quality=94, method=6)
