import express, { type Express } from 'express';
import type { OllamaClient } from './ollama/client.ts';

export function createApp(ollama: OllamaClient): Express {
  const app = express();
  app.use(express.static('public'));
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/models', async (_req, res) => {
    res.json(await ollama.listModels());
    });

  app.post('/api/chat', async (req, res) => {
    const { model, messages } = req.body;

    res.type('application/x-ndjson');
    for await (const chunk of ollama.chat({ model, messages})) {
      res.write(JSON.stringify(chunk) + '\n');
    }
    res.end()
  });

  return app;
}
