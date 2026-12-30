import assert from "node:assert/strict";
import { once } from "node:events";
import type { AddressInfo } from "node:net";
import { test, type TestContext } from "node:test";
import { OllamaClient, OllamaError } from "./ollama/client.ts";
import { createApp } from "./app.ts";
import type { ChatRequest } from "./ollama/types.ts";
import { setTimeout } from "node:timers/promises";

const urlString = "http://fake";

async function start(t: TestContext, ollama: OllamaClient): Promise<string> {
	const server = createApp(ollama).listen(0, "127.0.0.1");
	await once(server, "listening");
	t.after(() => server.close());
	const { port } = server.address() as AddressInfo;
	return `http://127.0.0.1:${port}`;
}

test("GET /api/models returns the model names", async (t) => {
	const ollama = new OllamaClient(urlString);
	t.mock.method(ollama, "listModels", async () => ["gemma"]);
	const url = await start(t, ollama);
	const res = await fetch(`${url}/api/models`);

	assert.equal(res.status, 200);
	assert.deepEqual(await res.json(), ["gemma"]);
});

test("post to /api/chat streams the response", async (t) => {
	const ollama = new OllamaClient(urlString);
	t.mock.method(ollama, "chat", async function* () {
		yield { message: { role: "assistant", content: "Hel" }, done: false };
		yield { message: { role: "assistant", content: "lo" }, done: true };
	});
	const url = await start(t, ollama);

	const res = await fetch(`${url}/api/chat`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			model: "gemma",
			messages: [{ role: "user", content: "hi" }],
		}),
	});

	assert.equal(res.status, 200);
	const lines = (await res.text()).trim().split("\n");
	const parts = lines.map((line) => JSON.parse(line).message.content);
	assert.deepEqual(parts, ["Hel", "lo"]);
});

test("returns JSON error if Ollama fails", async (t) => {
	const client = new OllamaClient(urlString);
	t.mock.method(client, "listModels", async () => {
		throw new OllamaError("Could not reach Ollama");
	});
	const url = await start(t, client);
	const res = await fetch(`${url}/api/models`);

	assert.equal(res.status, 502);
	assert.deepEqual(await res.json(), { error: "Could not reach Ollama" });
});

test("post returns 400 if user sent bad request", async (t) => {
	const url = await start(t, new OllamaClient(urlString));
	const res = await fetch(`${url}/api/chat`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({}),
	});

	assert.equal(res.status, 400);
	assert.deepEqual(await res.json(), {
		error: "Model and message are required",
	});
});

test("post returns 400 if json is broken", async (t) => {
	const url = await start(t, new OllamaClient(urlString));
	const res = await fetch(`${url}/api/chat`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: '{"model":',
	});

	assert.equal(res.status, 400);
});

test("aborts Ollama connection when browser closes", async (t) => {
	const client = new OllamaClient(urlString);
	let signal: AbortSignal | undefined;
	t.mock.method(
		client,
		"chat",
		async function* (_request: ChatRequest, s?: AbortSignal) {
			signal = s;
			yield { message: { role: "assistant", content: "Hel" }, done: false };
			await setTimeout(200);
		},
	);

	const url = await start(t, client);
	const browser = new AbortController();

	await fetch(`${url}/api/chat`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			model: "gemma",
			messages: [{ role: "user", content: "hi" }],
		}),
		signal: browser.signal,
	});
	browser.abort();
	await setTimeout(50);
	assert.equal(signal?.aborted, true);
});
