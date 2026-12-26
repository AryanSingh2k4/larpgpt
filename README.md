# LarpGPT

Independent ChatGPT interface prototype. Unaffiliated with OpenAI.

Use Node 24 and run `npm ci`, `npm run build`, then `npm start`. Visit http://localhost:3000. Run `npm test` for the mocked API test.

Set OPENAI_API_KEY in a local .env file and restart for live responses. OPENAI_MODEL defaults to gpt-5-mini. Choose a model supporting reasoning, web search and image generation. API calls and tools may incur charges. Keep this server private. Add authentication and rate limits before exposing it publicly.

History and projects use browser storage. Temporary chats skip local history. Submitted text, including attached text files, goes to the configured model provider. Speech input uses the browser recognition service when available. The profile and offers are visual placeholders.
