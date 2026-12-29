import type { ListModelResponse, ChatRequest, ChatChunk } from './types.ts';

export class OllamaClient {
  readonly #baseUrl: string;

  constructor(baseUrl: string) {
    this.#baseUrl = baseUrl;
  }

  async listModels(): Promise<string[]> {
    const response = await this.#request('/api/tags');
    const body = (await response.json()) as ListModelResponse;
    return body.models.map((model) => model.name)
  }

  async *chat(request: ChatRequest, signal?: AbortSignal): AsyncGenerator<ChatChunk> {
    const response = await this.#request('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...request, stream: true }),
      signal,
    });
    if (!response.body) throw new OllamaError('Ollama returned an empty response');
    
    const decoder = new TextDecoder();
    for await (const bytes of response.body) {
      const text = decoder.decode(bytes, { stream: true });
      const lines = text.split('\n');

      for (const line of lines) {
        if (line === '') continue;
        yield JSON.parse(line) as ChatChunk;
      }
    }
  }

  async #request(path: string, init?: RequestInit): Promise<Response> {
    const res = await fetch(this.#baseUrl + path, init).catch((e) => {
      throw new OllamaError('Could not reach Ollama', { cause: e });
    });
    if (!res.ok) throw new OllamaError(`Ollama ${res.status}: ${await res.text()}`);
    return res;
  }
}

export class OllamaError extends Error {} 
