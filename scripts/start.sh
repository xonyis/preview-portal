#!/bin/sh
set -e

i=0
until npx drizzle-kit migrate; do
  i=$((i + 1))
  if [ "$i" -ge 20 ]; then
    echo "Migration impossible."
    exit 1
  fi
  echo "Base pas prête, nouvel essai..."
  sleep 3
done

exec npx next start -H 0.0.0.0 -p "${PORT:-3000}"
