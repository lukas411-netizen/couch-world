#!/bin/bash
cd /home/user/story/gen
run() { ./prop.sh $1 x > p-$1.log 2>&1; }
(run deer; run pump; run slush; run picnic; run payphonec) &
(run coon; run counter; run capsule; run shelf; run signc) &
(run tankerc; run icec; run dumpster) &
wait; echo ALLDONE
