import { Container, getRandom } from "@cloudflare/containers";

const INSTANCE_COUNT = 3;

export class MediaConverter extends Container {
  defaultPort = 8080;
  sleepAfter = "10m";
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/health") {
      return Response.json({ ok: true, platform: "cloudflare-workers", converter: "container" });
    }
    if (url.pathname.startsWith("/api/")) {
      const container = await getRandom(env.MEDIA_CONVERTER, INSTANCE_COUNT);
      return container.fetch(request);
    }
    return env.ASSETS.fetch(request);
  }
};
