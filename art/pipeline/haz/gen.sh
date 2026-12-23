#!/bin/bash
NB=/home/user/couch-world/tools/who/nb.py
REF=/mnt/project-files/plunge/one-look/2-toy-world-four-stops.jpg
S="Match the glossy 3D vinyl toy style of the reference picture (smooth rounded plastic shapes, soft studio light, saturated colours, no ink outlines). Show ONLY the one object, centred, whole thing in frame with a margin, on a perfectly flat pure magenta #FF00FF background, no shadow on the background, no text."
AR=16:9 python3 $NB raw/semi.png "A chunky toy semi truck with a long box trailer, seen from the side and slightly behind as it overtakes, bright red cab, cream trailer, big black rubber tyres caked with brown mud, mud flaps. $S" $REF > raw/semi.log 2>&1 &
AR=16:9 python3 $NB raw/bird.png "A cheeky chubby toy seagull flying straight toward the viewer seen from slightly below, wings spread wide, orange beak, big cartoon eyes looking down, smug grin. $S" $REF > raw/bird.log 2>&1 &
AR=21:9 python3 $NB raw/branch.png "A long horizontal tree branch, thick brown bark with knots, lots of chunky glossy green leaves hanging down along it, running left to right across the whole picture. $S" $REF > raw/branch.log 2>&1 &
AR=1:1 python3 $NB raw/mud.png "A big wet splatter of thick brown mud flung flat onto a window, seen straight on, glossy chocolate-brown blobs with long spray streaks and drips and small flecks, like sculpted toy slime. $S" $REF > raw/mud.log 2>&1 &
AR=1:1 python3 $NB raw/birdsplat.png "A fresh bird dropping splat flat on a window seen straight on, glossy white and pale grey toy slime with a round middle, splash arms and a few drips. $S" $REF > raw/birdsplat.log 2>&1 &
AR=1:1 python3 $NB raw/frost.png "A patch of white frost ice crystals grown on a window, feathery fern-like frost with a dense white middle fading out to delicate branches at the edges, seen straight on, on a perfectly flat pure black background, nothing else, no text." > raw/frost.log 2>&1 &
wait
