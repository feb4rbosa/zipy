// Server-only iLoveAPI (iLovePDF REST) client. Keys never reach the browser.
// Flow: auth -> start/{tool} -> upload -> process -> download.
const API = "https://api.ilovepdf.com/v1";

export type RemoteResult = { status: "no-key" } | { status: "failed" } | { status: "ok"; name: string; data: string };

const b64ToBytes = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
function bytesToB64(bytes: Uint8Array) {
  let s = ""; const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) s += String.fromCharCode(...bytes.subarray(i, i + step));
  return btoa(s);
}

export async function officeToPdf(name: string, data: string): Promise<RemoteResult> {
  const publicKey = process.env["ILOVEAPI_PUBLIC_KEY"];
  if (!publicKey || !process.env["ILOVEAPI_SECRET_KEY"]) return { status: "no-key" };
  try {
    const auth = await fetch(`${API}/auth`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ public_key: publicKey }) });
    if (!auth.ok) throw new Error(`auth ${auth.status}`);
    const { token } = (await auth.json()) as { token: string };
    const h = { Authorization: `Bearer ${token}` };

    const start = await fetch(`${API}/start/officepdf`, { headers: h });
    if (!start.ok) throw new Error(`start ${start.status}`);
    const { server, task } = (await start.json()) as { server: string; task: string };
    const base = `https://${server}/v1`;

    const form = new FormData();
    form.append("task", task);
    form.append("file", new Blob([b64ToBytes(data)]), name);
    const up = await fetch(`${base}/upload`, { method: "POST", headers: h, body: form });
    if (!up.ok) throw new Error(`upload ${up.status}`);
    const { server_filename } = (await up.json()) as { server_filename: string };

    const proc = await fetch(`${base}/process`, {
      method: "POST", headers: { ...h, "Content-Type": "application/json" },
      body: JSON.stringify({ task, tool: "officepdf", files: [{ server_filename, filename: name }] }),
    });
    if (!proc.ok) throw new Error(`process ${proc.status}`);

    const dl = await fetch(`${base}/download/${task}`, { headers: h });
    if (!dl.ok) throw new Error(`download ${dl.status}`);
    return { status: "ok", name: name.replace(/\.[^.]+$/, "") + ".pdf", data: bytesToB64(new Uint8Array(await dl.arrayBuffer())) };
  } catch (e) {
    console.error("iLoveAPI", e);
    return { status: "failed" };
  }
}
