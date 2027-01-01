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
- Review-page rules (missing important fields, document mismatches) live in src/lib/review-fields.ts with tests; mismatches are only flagged, never auto-resolved — tenant must correct and confirm.
- Assessment calculations (rent change, budget, stress scenarios, option comparison, deadline) live in src/lib/assessment.ts with tests; null means unavailable and is never estimated, and no housing option is recommended while comparison data is missing.
- Mount RenewalStateProvider above the root Outlet: keep File objects, extracted/editable values, and confirmation snapshots in per-tree memory across navigation, never in browser storage or module-global state.
- Map confirmed review snapshots through review-assessment.ts for the dashboard; never fill unavailable inputs with demo data, and gate explicit dashboard demo rendering to development.
- Keep the n8n webhook secret in the server route's proxy; forward original PDFs as multipart and return the documented wire contract so client and server use the same parser.
- Use isAcceptableDraft across parsing, state, display and approval: only explicitly validated draft_ready responses requiring tenant approval may retain a draft, preventing alternate paths from bypassing the contract.
- Send the confirmed review values to n8n as the confirmed_* form fields listed in renewal-api.ts and validate them in the proxy; the workflow must prefer them over its own extraction.
- Keep tenant-edited draft text in RenewalState next to draftApproved; every change of the displayed text resets approval so approval always refers to the text shown.
