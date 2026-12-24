#!/bin/bash
# run the pinned Meshy CLI with the standard output flags
exec npm exec --yes --package=meshy-cli@0.4.0 -- meshy "$@" --output-schema v1 --format json --no-update-check
