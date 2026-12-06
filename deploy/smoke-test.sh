#!/usr/bin/env bash
set -euo pipefail

BASE_URL="${1:?Usage: deploy/smoke-test.sh https://host.example/aqar}"
BASE_URL="${BASE_URL%/}"

check() {
  local path="$1"
  local expected="${2:-200}"
  local status
  status="$(curl --silent --show-error --location --output /dev/null --write-out '%{http_code}' "$BASE_URL$path")"
  if [[ "$status" != "$expected" ]]; then
    echo "FAILED $path: expected $expected, got $status" >&2
    exit 1
  fi
  echo "OK $path ($status)"
}

check "/api/health"
check "/ar"
check "/en"
check "/robots.txt"
check "/sitemap.xml"
