# LarpGPT

Private single-user web workspace. Independent interface, unaffiliated with OpenAI.

Use Node 24. Run `npm ci`, `npm run build`, then `npm start`. Open http://localhost:3000. Run `npm test` for local analysis and simulated API integrations. Rebuild after frontend edits.

## Connect a model

- In the composer, select **+ → Model connection**. Enter an OpenAI-compatible base URL including its version path and a model ID. Direct requests use the browser, so the provider must allow CORS. Only use trusted endpoints. The URL and model persist locally. Re-enter the key on reload.
- For a server connection, set OPENAI_BASE_URL, OPENAI_MODEL and optionally OPENAI_API_KEY in a private .env file and restart. For example, use http://127.0.0.1:11434/v1 with a locally installed model on the server. The server must be able to reach that address.
- For OpenAI, leave OPENAI_BASE_URL unset and provide OPENAI_API_KEY. Native Research and Image modes use the Responses API and require model and account access. Usage can incur charges.
- Chat requires streaming /chat/completions. Agent also requires function calling. Think adds an instruction for careful checking in compatible chat. No third-party endpoint receives the server key unless configured by the server operator.

## Workspace

Select **Plugins → Agent**. Without a connection, try 53476b3d for local decoding. With a model, Vercel AI SDK runs up to seven steps with text decoding and line-count tools. File inspection is local and never executes uploads. Review extracted text before sending. Workspace notes, library, and projects live in this browser. Profile settings include personal instructions and JSON export. Temporary mode skips local chat history and personal instructions. Provider retention policies still apply.

## Deployment limits

Keep behind private access and TLS. Set APP_PASSWORD for optional HTTP Basic authentication with username admin. Without it anyone reaching the server can consume the configured API account. No multi-user isolation, billing, rate limits or background execution. Speech input may use a browser-operated recognition service. HTML previews are static and sandboxed. The offer and profile labels are illustrative.
