import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OllamaClient, OllamaError } from './client.ts';

const urlString = 'http://fake'

test('listModels method should return array of model names', async (t) => {
  t.mock.method(globalThis, 'fetch', async() => 
    Response.json({ models: [{ name: 'claude' }, { name: 'gemma' }]}),
    );

  const client = new OllamaClient(urlString);
  const models = await client.listModels();

  assert.deepEqual(models, ['claude', 'gemma']);
});

test('listModels throws error if Ollama returns it', async(t) =>{
  t.mock.method(globalThis, 'fetch', async() =>
    new Response('boom', { status: 500}),
  )

  const client = new OllamaClient(urlString);

  await assert.rejects(client.listModels(), /500/);
});

test('chat yields each chunk of the stream', async (t) => {
  const body =
    '{"message":{"role":"assistant","content":"Hel"},"done":false}\n' +
    '{"message":{"role":"assistant","content":"lo"},"done":true}\n';
  t.mock.method(globalThis, 'fetch', async () => new Response(body));

  const client = new OllamaClient(urlString);
  const parts: string[] = [];
  for await (const chunk of client.chat({ model: 'gemma', messages: [{ role: 'user', content: 'hi'}]})) {
    parts.push(chunk.message?.content ?? ''); 
  }

  assert.deepEqual(parts, ['Hel', 'lo']);
});

test('returns an error when ollama fails', async (t) => {
  t.mock.method(globalThis, 'fetch', async() => { 
    throw new TypeError('fetch failed')
    })

    const client = new OllamaClient(urlString)

    await assert.rejects(client.listModels(), OllamaError);
});

test('chat passes the signal to fetch', async (t) => {
  let received: AbortSignal | null | undefined;
  t.mock.method(globalThis, 'fetch', async (_url: string, init?: RequestInit) => {
    received = init?.signal
    return new Response('{"done": true}\n');
  });
  const controller = new AbortController();
  const client = new OllamaClient(urlString);

  for await (const chunk of client.chat({ model: 'gemma', messages: [] }, controller.signal)) {}

  assert.equal(received, controller.signal)
})
