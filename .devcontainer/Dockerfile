FROM mcr.microsoft.com/devcontainers/base:ubuntu-24.04

# PowerShell 7 is required by the legacy backend and the cross-platform test runner.
RUN apt-get update \
    && apt-get install -y --no-install-recommends wget ca-certificates apt-transport-https build-essential pkg-config \
    && wget -q https://packages.microsoft.com/config/ubuntu/24.04/packages-microsoft-prod.deb -O /tmp/packages-microsoft-prod.deb \
    && dpkg -i /tmp/packages-microsoft-prod.deb \
    && rm -f /tmp/packages-microsoft-prod.deb \
    && apt-get update \
    && apt-get install -y --no-install-recommends powershell \
    && rm -rf /var/lib/apt/lists/*
