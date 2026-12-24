cd /home/claude/volley
for lv in ${LVS:-easy normal hard}; do for a in iron bolt crown; do for s in ${SG:-60 90}; do node dev/ai.mjs ${N:-20} $a $lv $s ${ST:-mixed} | sed 's/ calls.*//'; done; done; done
