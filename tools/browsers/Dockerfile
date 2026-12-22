# Chromium, Firefox and WebKit (the engine of Safari) for tools/browsers/test.mjs.
FROM mcr.microsoft.com/playwright:v1.66.1-noble
# a virtual sound card and a window manager, without which Firefox has no full screen
RUN apt-get update && apt-get install -y --no-install-recommends pulseaudio openbox && rm -rf /var/lib/apt/lists/*
WORKDIR /test
RUN npm init -y > /dev/null && npm install --no-audit --no-fund playwright@1.66.1
