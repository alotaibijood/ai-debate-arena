# ai-debate-arena

Frontend-only prototype (TanStack Start + Vite + React) for a Dell GB10 booth demo: two AI agents debate a topic while a judge scores it live. `interface2` is being iterated on via Lovable prompts; `main` is the earlier, fully backend-wired version (real Ollama-based streaming, judge, TTS) this was forked from.

## Running the app

```
bash scripts/dev.sh
```

This frees port 8080 if a previous run left a stray process behind, runs `npm install` if `node_modules` is missing, then starts `npm run dev`. Open the printed `http://localhost:8080/` URL.

To stop: kill the background task, then check `netstat -ano | grep ':8080' | grep LISTENING` — the Vite child process sometimes outlives the parent shell and needs `taskkill //F //PID <pid>` separately.

No env vars or backend required — the app runs entirely on mock/dummy data.
