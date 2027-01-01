#!/bin/bash
cd "$(dirname "$0")"
git add -A
git commit -m "${1:-Update site}" || echo "Nothing new to commit"
git pull --rebase origin main && git push
