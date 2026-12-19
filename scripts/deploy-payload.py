#!/usr/bin/env python3
"""Buat payload cloudflare execute untuk deploy dist/worker.js (gzip+base64
agar argumen CLI di bawah batas 128 KiB). Pakai:
  npm run build && python3 scripts/deploy-payload.py
  /opt/hatch/bin/cloudflare execute --arguments-json "$(cat /tmp/cfdeploy.json)"
"""
import json, gzip, base64, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
src = (root / "dist/worker.js").read_bytes()
b64 = base64.b64encode(gzip.compress(src, 9)).decode()
code = """async () => {
  const b64 = "%s";
  const bin = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const stream = new Blob([bin]).stream().pipeThrough(new DecompressionStream("gzip"));
  const src = await new Response(stream).text();
  const metadata = { main_module: "worker.js", compatibility_date: "2026-12-19",
    bindings: [{ type: "d1", name: "DB", id: "bd91a2ea-e28f-436b-9cb0-5182e1ca3f18" }] };
  const form = new FormData();
  form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
  form.append("worker.js", new Blob([src], { type: "application/javascript+module" }), "worker.js");
  const r = await cloudflare.request({ method: "PUT", path: `/accounts/${accountId}/workers/scripts/farida-bridal`, body: form });
  return { id: r.result.id, etag: r.result.etag, modified_on: r.result.modified_on, bytes: src.length };
}""" % b64
pathlib.Path("/tmp/cfdeploy.json").write_text(json.dumps({"code": code}))
print("payload siap:", len(b64), "chars base64")
