cd /home/claude/volley; node dev/lab/fig.mjs $1 2>&1 | grep -v -E "agent|accounts|llow|README|If a host|Use the|Allowed" | tail -12
