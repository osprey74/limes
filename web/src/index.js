// limes.osprey74.com
//   /data/manifest.json and /data/<name>.sqlite.zst are read from the R2 bucket
//   (objects at the top level of the bucket, same names). Nothing else in the
//   bucket is served. Every other path is answered by the static assets.
const DATA_FILE = /^(manifest\.json|[A-Za-z0-9._-]+\.sqlite\.zst)$/;

function notFound() {
  return new Response("Not Found\n", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
}

function baseHeaders(object, name) {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("accept-ranges", "bytes");
  if (name === "manifest.json") {
    headers.set("content-type", "application/json");
    headers.set("cache-control", "no-cache");
  } else {
    headers.set("content-type", "application/zstd");
  }
  return headers;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/data/")) {
      return env.ASSETS.fetch(request);
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("Method Not Allowed\n", { status: 405, headers: { allow: "GET, HEAD" } });
    }
    const name = url.pathname.slice("/data/".length);
    if (!DATA_FILE.test(name)) {
      return notFound();
    }

    if (request.method === "HEAD") {
      const meta = await env.DATA.head(name);
      if (meta === null) return notFound();
      const headers = baseHeaders(meta, name);
      headers.set("content-length", String(meta.size));
      return new Response(null, { status: 200, headers });
    }

    let object;
    try {
      object = await env.DATA.get(name, { onlyIf: request.headers, range: request.headers });
    } catch (e) {
      // R2 throws when the requested range cannot be satisfied.
      const meta = await env.DATA.head(name);
      if (meta === null) return notFound();
      return new Response("Range Not Satisfiable\n", { status: 416, headers: { "content-range": "bytes */" + meta.size } });
    }
    if (object === null) return notFound();

    const headers = baseHeaders(object, name);
    if (!("body" in object) || object.body === undefined) {
      // Conditional request (If-None-Match and so on) whose condition did not hold.
      return new Response(null, { status: 304, headers });
    }

    let status = 200;
    if (request.headers.has("range") && object.range) {
      const r = object.range;
      let start = 0;
      let length = object.size;
      if (r.suffix !== undefined) {
        length = Math.min(r.suffix, object.size);
        start = object.size - length;
      } else {
        start = r.offset !== undefined ? r.offset : 0;
        length = r.length !== undefined ? r.length : object.size - start;
      }
      if (length < object.size) {
        status = 206;
        headers.set("content-range", "bytes " + start + "-" + (start + length - 1) + "/" + object.size);
      }
    }
    return new Response(object.body, { status, headers });
  },
};
