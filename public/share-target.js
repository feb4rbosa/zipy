// Receives files shared to Zipy from the phone's share sheet and hands them to the page.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "POST" || url.pathname !== "/compartilhar") return;
  event.respondWith((async () => {
    const form = await event.request.formData();
    const files = form.getAll("files").filter((f) => f instanceof File);
    const cache = await caches.open("zipy-share");
    await Promise.all((await cache.keys()).map((k) => cache.delete(k)));
    await Promise.all(files.map((f, i) => cache.put(`/__shared/${i}`, new Response(f, { headers: { "x-name": encodeURIComponent(f.name), "content-type": f.type || "application/octet-stream" } }))));
    return Response.redirect("/?compartilhado=1", 303);
  })());
});
