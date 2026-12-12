# Build context: ../backend
FROM node:22-alpine AS build
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@10 --activate
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm build && pnpm prune --prod

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production

# yt-dlp extracts the audio stream URL for /audio/:videoId. The musl build is a
# self-contained binary (bundled Python + EJS solver scripts), so no Python is
# needed. It is downloaded on every image build because YouTube changes often
# and old releases stop working. YouTube's player challenge needs a JavaScript
# runtime: point yt-dlp at the Node.js that is already in the image.
ARG TARGETARCH
RUN apk add --no-cache ffmpeg \
  && case "$TARGETARCH" in arm64) asset=yt-dlp_musllinux_aarch64 ;; *) asset=yt-dlp_musllinux ;; esac \
  && wget -qO /usr/local/bin/yt-dlp "https://github.com/yt-dlp/yt-dlp/releases/latest/download/$asset" \
  && chmod a+rx /usr/local/bin/yt-dlp \
  && printf -- '--js-runtimes node\n' > /etc/yt-dlp.conf \
  && yt-dlp --version

COPY --from=build /app/package.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
EXPOSE 3000
USER node
CMD ["node", "dist/main"]
