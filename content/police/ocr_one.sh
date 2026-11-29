#!/bin/bash
# usage: ocr_one.sh <pdf> <outdir>
export TESSDATA_PREFIX=/home/claude/tess OMP_THREAD_LIMIT=1
f="$1"; o="$2"; mkdir -p "$o"
pdftoppm -r 300 -png "$f" "$o/p"
for p in "$o"/p-*.png; do tesseract "$p" "${p%.png}" -l mar+eng --psm 6 >/dev/null 2>&1; done
