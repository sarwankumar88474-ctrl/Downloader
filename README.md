# Downloader — Cloudflare Workers + Containers

A public web app with a Cloudflare Worker frontend/API gateway and a Cloudflare Container running FFmpeg for media conversion.

## Architecture
- Cloudflare Workers Static Assets serves `public/index.html`.
- Worker routes `/api/*` to a Cloudflare Container.
- Container runs Node.js, Express and FFmpeg for MP4/MP3 conversion.
- YouTube URLs are preview-only; this app does not extract or download YouTube streams.

## Requirements
- Cloudflare Workers Paid plan: Containers are a paid feature.
- Docker-compatible engine for local development or local image builds.
- Node.js 20+.

## Deploy
1. Install dependencies: `npm install`
2. Authenticate: `npx wrangler login`
3. Ensure Docker is running.
4. Deploy Worker and container: `npm run deploy`
5. Open the workers.dev URL shown by Wrangler.

For Git-connected deployment, configure Cloudflare Workers Builds to run `npm install` and `npm run deploy`. Container builds require Docker support in the build environment.

## Limits and production hardening
Uploads are capped at 100 MB in this starter because requests pass through the Worker before reaching the container. Add rate limiting, abuse monitoring, per-IP quotas, and authentication if needed before accepting public high-volume use. Temporary files are removed after processing.

## Responsible use
Upload only media you own or are authorized to convert. YouTube URLs remain preview-only. Do not use this app to bypass platform restrictions or copyright protections.
