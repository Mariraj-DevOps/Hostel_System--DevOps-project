#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

TAG="${1:-latest}"

build_service() {
  local service="$1"
  local dockerfile="services/${service}/Dockerfile"
  local image="${service}:${TAG}"

  echo "Building ${image}..."
  docker build -f "${dockerfile}" -t "${image}" .
}

SERVICES=(
  auth-service
  user-service
  hostel-service
  attendance-reports-service
  complaints-service
  api-gateway
)

for service in "${SERVICES[@]}"; do
  build_service "${service}"
done

echo "All backend service images built with tag: ${TAG}"
