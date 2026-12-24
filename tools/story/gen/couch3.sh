#!/bin/bash
cd /home/user/story/gen
AR=1:1 python3 nb.py p-couch3.png "Keep ONLY this couch, same shape, same view, same orange and yellow plaid pattern, same plain light grey background. Change the material: it is now a soft MATTE woven fabric couch, slightly worn and lived-in, a little saggy in the seat cushions, colours a touch more muted (burnt orange, mustard, brown). No glossy highlights, no shine, no reflections anywhere. Wooden feet." p-couch2c.png || exit 1
./prop.sh couch3 x
