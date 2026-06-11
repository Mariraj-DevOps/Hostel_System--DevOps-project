#!/bin/bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
NAMESPACE="${NAMESPACE:-hostel}"
DEPLOYMENT="${DEPLOYMENT:-api-gateway}"
KUBECTL="${KUBECTL:-kubectl}"

if command -v microk8s >/dev/null 2>&1 && ! command -v kubectl >/dev/null 2>&1; then
  KUBECTL="microk8s kubectl"
fi

echo "Applying ConfigMap api-gateway-service-urls in namespace ${NAMESPACE}..."
${KUBECTL} apply -f "${ROOT_DIR}/api-gateway-service-urls.yaml"

echo "Attaching service URLs to deployment/${DEPLOYMENT}..."
${KUBECTL} set env "deployment/${DEPLOYMENT}" -n "${NAMESPACE}" \
  --from="configmap/api-gateway-service-urls"

echo "Restarting deployment/${DEPLOYMENT}..."
${KUBECTL} rollout restart "deployment/${DEPLOYMENT}" -n "${NAMESPACE}"
${KUBECTL} rollout status "deployment/${DEPLOYMENT}" -n "${NAMESPACE}" --timeout=120s

echo "Done. Test login with:"
echo "  curl -X POST http://api.local/api/auth/login -H 'Content-Type: application/json' -d '{\"email\":\"admin@hostel.com\",\"password\":\"Admin@123\"}'"
