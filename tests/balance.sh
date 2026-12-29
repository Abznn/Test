#!/bin/sh
# Alle Klassen gleichzeitig simulieren. Aufruf: tests/balance.sh [Kämpfe je Feld]
cd "$(dirname "$0")/.." || exit 1
echo "klasse        S1 l/m/s        S3              S5              S7              S10"
for k in barbar barde druide hexenmeister kaempfer kleriker magier moench paladin schurke waldlaeufer zauberer; do echo "$k"; done | xargs -P "$(nproc)" -I{} node tests/simulation.js "${1:-60}" {}
