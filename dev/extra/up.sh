curl -s -o /dev/null http://localhost:8123/game/index.html || { cd /home/claude/volley; (setsid nohup node dev/server.mjs /home/claude/volley 8123 >/tmp/srv.log 2>&1 &); sleep 1; }
curl -s -o /dev/null -w "server %{http_code}\n" http://localhost:8123/game/index.html
