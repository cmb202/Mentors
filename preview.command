#!/bin/bash
# Double-click this file (on a Mac) to preview the app privately.
#
# It starts a small web server on this computer, serving this folder, and
# opens the app in your browser at http://localhost:8000. Only this
# computer can see it. Close this Terminal window to stop it.
#
# Whatever branch GitHub Desktop has checked out is what you'll see.

cd "$(dirname "$0")" || exit 1
PORT=8000

echo "Mentors preview: branch $(git branch --show-current 2>/dev/null || echo unknown)"
echo "Opening http://localhost:$PORT  (close this window to stop)"
echo

( sleep 1; open "http://localhost:$PORT" ) &
python3 -m http.server "$PORT" --bind 127.0.0.1
