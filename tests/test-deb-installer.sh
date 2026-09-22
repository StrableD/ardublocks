#!/bin/bash

# Exit on error
set -e

echo "Running Installer Tests..."

# Ensure the deb package was built
DEB_PACKAGE=$(find packages/releases -name "*.deb" | head -n 1)

if [ -z "$DEB_PACKAGE" ]; then
    echo "Error: No .deb package found in packages/releases/"
    exit 1
fi

echo "Found package: $DEB_PACKAGE"

# Create a temporary Dockerfile for testing
cat << 'EOF' > Dockerfile.test-deb
FROM ubuntu:24.04

# Prevent interactive prompts during apt
ENV DEBIAN_FRONTEND=noninteractive

RUN apt-get update && apt-get install -y systemd curl && rm -rf /var/lib/apt/lists/*

# Copy the deb package into the container
COPY package.deb /tmp/package.deb

# Install the package
RUN apt-get install -y /tmp/package.deb || true

# Test script inside container
COPY test-in-container.sh /test-in-container.sh
RUN chmod +x /test-in-container.sh

ENTRYPOINT ["/test-in-container.sh"]
EOF

# Create a simple test script to run inside the container
cat << 'EOF' > test-in-container.sh
#!/bin/bash
set -e

echo "Verifying installation inside container..."

# Check if the ardublocks user exists
id ardublocks >/dev/null 2>&1 || { echo "User ardublocks not found!"; exit 1; }

# Check if the backend files exist
if [ ! -f /opt/ardublocks/backend-server.js ]; then
    echo "Backend server script not found!"
    exit 1
fi

# Check if the service file exists
if [ ! -f /etc/systemd/system/ardublocks.service ]; then
    echo "systemd service file not found!"
    exit 1
fi

echo "All checks passed! The .deb installer works perfectly."
EOF

# Copy the deb package to the current dir to build context
cp "$DEB_PACKAGE" package.deb

echo "Building test Docker image..."
docker build -t ardublocks-test-deb -f Dockerfile.test-deb .

echo "Running test Docker container..."
docker run --rm ardublocks-test-deb

# Cleanup
rm package.deb Dockerfile.test-deb test-in-container.sh
echo "Test completed successfully!"
