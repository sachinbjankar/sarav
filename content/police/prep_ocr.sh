#!/bin/bash
export TESSDATA_PREFIX=/home/claude/tess OMP_THREAD_LIMIT=1
p="$1"
python3 -c "
import sys
from PIL import Image, ImageOps, ImageFilter, ImageChops
im=ImageOps.autocontrast(Image.open(sys.argv[1]).convert('L'),cutoff=2)
bg=im.filter(ImageFilter.GaussianBlur(40))
n=ImageOps.invert(ImageOps.autocontrast(ImageChops.subtract(bg,im),cutoff=1))
n.save(sys.argv[2])" "$p" "${p%.png}.pre.png"
tesseract "${p%.png}.pre.png" "${p%.png}" -l mar+eng --psm 6 >/dev/null 2>&1
