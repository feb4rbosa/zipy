// The only service-worker registrar. Never registers in dev, iframes or Lovable previews.
const PREVIEW_LABEL = /^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/;
function refused(): boolean {
  if (!import.meta.env.PROD) return true;
  if (window.self !== window.top) return true;
  const h = window.location.hostname.toLowerCase();
  const label = h.split(".")[0] ?? "";
  if ([".lovable.app", ".gpt-eng.com", ".gptengineer.run"].some((d) => h.endsWith(d)) && (PREVIEW_LABEL.test(label) || /^project--.+-dev$/.test(label))) return true;
  if (["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some((d) => h === d || h.endsWith(`.${d}`))) return true;
  return new URLSearchParams(window.location.search).get("sw") === "off";
}

export async function setupServiceWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (refused()) {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.filter((r) => r.active?.scriptURL.endsWith("/sw.js")).map((r) => r.unregister()));
    return;
  }
  try {
    const reg = await navigator.serviceWorker.register("/sw.js");
    const cache = await caches.open(`workbox-runtime-${reg.scope}`);
    if (!(await cache.match(location.pathname))) await cache.add(location.pathname);
  } catch { /* ignore */ }
}

/** Files shared from the OS share sheet, stashed by public/share-target.js. */
export async function takeSharedFiles(): Promise<File[]> {
  if (!("caches" in window)) return [];
  const cache = await caches.open("zipy-share");
  const keys = await cache.keys();
  const files: File[] = [];
  for (const k of keys) {
    const r = await cache.match(k);
    if (r) files.push(new File([await r.blob()], decodeURIComponent(r.headers.get("x-name") ?? "arquivo"), { type: r.headers.get("content-type") ?? "" }));
    await cache.delete(k);
  }
  return files;
}
