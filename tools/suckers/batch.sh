#!/bin/bash
# batch.sh out src "prompt"  (aspect taken from src)
ar=$(python3 -c "
from PIL import Image; import sys
w,h=Image.open(sys.argv[1]).size; r=w/h
c={'1:1':1,'3:4':.75,'4:3':1.333,'9:16':.5625,'16:9':1.778}
print(min(c,key=lambda k:abs(c[k]-r)))" "$2")
python3 /tmp/gs/tools/gen.py "$1" "$3" "$ar" "$2" > "log_$1.txt" 2>&1
