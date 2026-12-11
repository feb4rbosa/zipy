<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- PDF tools run fully in the browser (pdf-lib, pdfjs-dist, jszip) in src/lib/pdf-ops.ts and src/lib/pdf-markdown.ts, imported lazily so SSR never loads them.
- Home flows send Word/Excel → PDF to iLoveAPI (officepdf) through src/lib/iloveapi.functions.ts and PDF → Word to ConvertAPI through src/lib/convertapi.functions.ts. Each reads its server secrets, and Auto and manual flows share cloudEngine/runPlan routing. No key → silent local fallback. The legacy /ferramenta pages call the same server functions; no API key ever lives in the browser.
- Home is a single no-scroll screen with flow pills (src/lib/convert.ts: FLOWS, planFor, runPlan); format detected by extension in Auto.
- Themes light/dark/orange are classes on <html> (.dark, .orange) set by src/lib/theme.ts.
- PWA: vite-plugin-pwa generateSW (/sw.js) registered only from src/lib/pwa.ts with preview/dev guards; public/share-target.js (importScripts) handles the manifest share_target POST /compartilhar and stashes files in the zipy-share cache for the home page.
- Tool catalog lives in src/lib/tools.ts; one dynamic route /ferramenta/$id renders every tool.
- iLoveAPI tasks are deleted (DELETE /v1/task/{task}) in a finally block right after download; ConvertAPI runs with StoreFile=false so nothing is stored.
- Upload rules (15 MB, allowed extensions/MIME, 3 s cooldown, name sanitizing) live in src/lib/guard.ts and are reused by the iLoveAPI server function validator — one source of truth for client and server.
- External-route consent (LGPD) is gated in one place: src/lib/convert.ts flowSendsToCloud decides which flows render src/components/app/CloudNotice.tsx, and handle() in src/routes/index.tsx refuses to run any job whose plan isCloud until the user confirms — Auto is decided per file.
