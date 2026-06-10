#!/bin/bash

# Docker Hub Username
USERNAME="candycandymee"
TAG="v1"

# List of services to push
SERVICES=(
  "auth-service"
  "api-gateway"
  "user-service"
  "hostel-service"
  "attendance-reports-service"
  "complaints-service"
  "hostel-frontend"
)

echo "🚀 Starting to tag and push images for $USERNAME..."

for SERVICE in "${SERVICES[@]}"; do
    LOCAL_IMAGE="$SERVICE:$TAG"
    REMOTE_IMAGE="$USERNAME/$SERVICE:$TAG"
    
    echo "----------------------------------------"
    echo "Processing $SERVICE..."
    
    # Tag the image
    echo "Tagging $LOCAL_IMAGE as $REMOTE_IMAGE..."
    if docker tag "$LOCAL_IMAGE" "$REMOTE_IMAGE"; then
        # Push the image
        echo "Pushing $REMOTE_IMAGE to Docker Hub..."
        if docker push "$REMOTE_IMAGE"; then
            echo "✅ Successfully pushed $REMOTE_IMAGE"
        else
            echo "❌ Failed to push $REMOTE_IMAGE"
        fi
    else
        echo "❌ Failed to tag $SERVICE (image not found?)"
    fi
done

echo "----------------------------------------"
echo "🏁 Finished processing all images."
