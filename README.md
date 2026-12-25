# llmclient

a simple chat app for talking to local LLMs through [Ollama](https://ollama.com). i had a python version of this and i'm rewriting it from scratch in Express and TypeScript.

**heads up:** this is still a work in progress. the backend works and streams replies, but there's no real UI yet, so for now you talk to it with curl lol

## what works

- listing the models you have installed
- chatting with a model, with the reply streamed as it's generated
- tests for both

## what's next

- better error handling, and a stop button that actually stops the model
- the actual chat UI
- tool calling

## running it

you need [Ollama](https://ollama.com) running with at least one model pulled, and a recent version of Node (i'm on 26). there's no build step, Node runs the TypeScript files directly.

```bash
npm install
npm run dev
```

it runs on `http://localhost:3000`, and you can change the port with `PORT`.

to see your models:

```bash
curl http://localhost:3000/api/models
```

to chat (swap in a model you have):

```bash
curl -N http://localhost:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"model":"gemma4:12b","messages":[{"role":"user","content":"hi, who are you?"}]}'
```

## how it's built

i wanted to use OOP where it's needed but not overdo it, since it's a relatively simple app. so it's a few layers, and each one only talks to the one below it:

| file | what it does |
|---|---|
| `src/server.ts` | creates everything, connects it and starts the server |
| `src/app.ts` | the Express app and the routes |
| `src/ollama/client.ts` | the only part that talks to Ollama |

a few decisions i made:

- **the client gets passed into the app** instead of the app creating it, so the tests can fake it and don't need Ollama running
- **replies are streamed as NDJSON**, which is just one JSON object per line. it works with a normal POST request and it's what Ollama uses too. i don't need websockets since the streaming only goes one way
- **the server doesn't store chats**, you send the whole conversation with each message

there will also be a chat service between the routes and the client, that's where tool calling is gonna go.

## tests

```bash
npm test
npm run typecheck
```

the tests use Node's built-in test runner, so there's nothing extra to install.
