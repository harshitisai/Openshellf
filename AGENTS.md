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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Case data is read publicly through server functions in `src/lib/cases.functions.ts` (published rows only); the owner area under `src/routes/_authenticated/` writes with the browser client and relies on RLS (`has_role(..., 'admin')`). Why: one enforcement point for who may change cases.
- Owner access comes from `public.admin_emails` + the signup trigger that fills `public.user_roles`; never hardcode an owner check in app code. Why: adding public accounts later must not grant edit rights.
- Interview rules (question count, order, when a score is allowed) live in `src/lib/practice.ts` and are enforced on the server by restricting the model's allowed `kind`; change the rule there and in `src/test/practice.test.ts`, not in prompts alone. Why: prompts alone do not guarantee the flow.
- All AI calls go through `@lovable.dev/ai-gateway` in `*.server.ts` / `src/routes/api/`, loading the case text from the database by id, never from the client. Why: the AI must only see the stored case.
- Chats keep no history beyond the page session. Why: owner's choice; no public accounts in version 1.
- AI Elements `message.tsx` has the Streamdown math/mermaid/code/cjk plugins removed. Why: keeps the server bundle small.
- Bulk import parsing lives in `src/lib/case-import.ts` (pure, tested); it only fills the form, saving stays in the case form. Why: owner reviews before anything is stored.
- Company profiles mirror cases: one `public.companies` table, public reads via `src/lib/companies.functions.ts` (published rows only), owner writes with the browser client under RLS. Why: same single enforcement point as cases.
- Company honesty rules (revenue needs a source link, only http(s) links rendered, name search and filters, case matching) live in `src/lib/companies.ts` with tests in `src/test/companies.test.ts`; empty fields render as "Not available yet", never a default value. Why: the owner forbids unverified company facts.
- Company logos are stored as image links, not uploads. Why: public file storage is blocked in this workspace.
