#!/bin/sh
# usage: run.sh <html> ; runs clump.js on 4 seeds in parallel, prints each line
for s in 11 22 33 44; do (SEED=$s OORT_HTML=$1 node clump.js 24000 90 14 | head -1 | sed "s/^/seed $s /" > /tmp/clump_$s.$$) & done; wait; cat /tmp/clump_*.$$; rm /tmp/clump_*.$$
