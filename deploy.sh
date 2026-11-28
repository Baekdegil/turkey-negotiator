#!/bin/bash
# Deploy the Turkey Negotiator to a Fly.io Sprite.
# Requires: sprite CLI logged in (sprite login), OpenRouter connector enabled
# in the Fly dashboard with access granted to this Sprite.
set -e
export PATH="$HOME/.local/bin:$PATH"
NAME="turkey-negotiator"
sprite create "$NAME" || true
sprite file push -s "$NAME" server.js /home/sprite/turkey-negotiator/server.js
sprite file push -s "$NAME" package.json /home/sprite/turkey-negotiator/package.json
sprite file push -s "$NAME" treaty.json /home/sprite/turkey-negotiator/treaty.json
# Connection ID comes from the connector detail page in the Fly dashboard.
# Set it before running: export OPENROUTER_CONNECTION_ID=<id from dashboard>
sprite exec -s "$NAME" -- bash -c "cd /home/sprite/turkey-negotiator && OPENROUTER_CONNECTION_ID=${OPENROUTER_CONNECTION_ID:-} PORT=8080 nohup node server.js > server.log 2>&1 &"
sprite exec -s "$NAME" -- sprite-env services create turkey-negotiator --cmd "node /home/sprite/turkey-negotiator/server.js" --http-port 8080 || true
sprite info -s "$NAME"
echo "Demo URL is shown above (https://<name>.sprites.app or the sprite URL)."
