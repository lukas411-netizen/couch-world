#!/bin/bash
cd /home/user/story/gen
AR=1:1 python3 nb.py p-$1c.png "Keep ONLY $2 exactly as it is: same shape, colours, glossy toy finish, angle and size. Remove everything else, especially the faint see-through green fridge and the cheese puffs bag behind it. Plain clean light grey background." p-$1.png || exit 1
./prop.sh $1c x
