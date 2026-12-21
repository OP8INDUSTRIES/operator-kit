#!/bin/sh
# Run only the bundled launcher, isolated from third-party Python packages.
cd "$(dirname "$0")" || exit 1
if ! command -v python3 >/dev/null 2>&1; then
    echo "Install Python 3.9 or newer from python.org, then open this file again."
    echo "You can use START-HERE.html without Python."
    exit 1
fi
exec python3 -I -B -S tools/local_ai.py
