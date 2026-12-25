import express, { type Express, type Request, type Response } from 'express';
import { OllamaClient } from './ollama/client.ts'; 
import { createApp } from './app.ts';

const port = Number(process.env.PORT ?? 3000);
const app = createApp(new OllamaClient('http://localhost:11434'));

app.listen(port, '127.0.0.1', (error) => {
  if (error) throw error;
});
