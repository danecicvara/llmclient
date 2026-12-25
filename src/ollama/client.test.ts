import assert from 'node:assert/strict';
import { test } from 'node:test';
import { OllamaClient } from './client.ts';

test('listModels method should return array of model names', async (t) => {
  t.mock.method(globalThis, 'fetch', async() => 
    Response.json({ models: [{ name: 'claude' }, { name: 'gemma' }]}),
    );

  const client = new OllamaClient('http://fake');
  const models = await client.listModels();

  assert.deepEqual(models, ['claude', 'gemma']);
});

test('listModels throws error if Ollama returns it', async(t) =>{
  t.mock.method(globalThis, 'fetch', async() =>
    new Response('boom', { status: 500}),
  )

  const client = new OllamaClient('http://fake');

  await assert.rejects(client.listModels(), /500/);
})

test('chat yields each chunk of the stream', async (t) => {
  const body =
    '{"message":{"role":"assistant","content":"Hel"},"done":false}\n' +
    '{"message":{"role":"assistant","content":"lo"},"done":true}\n';
  t.mock.method(globalThis, 'fetch', async () => new Response(body));

  const client = new OllamaClient('http://fake');
  const parts: string[] = [];
  for await (const chunk of client.chat({ model: 'gemma', messages: [{ role: 'user', content: 'hi'}]})) {
    parts.push(chunk.message?.content ?? ''); 
  }

  assert.deepEqual(parts, ['Hel', 'lo']);
})
