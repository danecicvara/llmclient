import express, {
	type Express,
	type Request,
	type Response,
	type NextFunction,
} from "express";
import { type OllamaClient, OllamaError } from "./ollama/client.ts";

export function createApp(ollama: OllamaClient): Express {
	const app = express();
	app.use(express.static("public"));
	app.use(express.json({ limit: "10mb" }));

	app.get("/api/models", async (_req, res) => {
		res.json(await ollama.listModels());
	});

	app.post("/api/chat", async (req, res) => {
		const { model, messages } = req.body ?? {};
		const controller = new AbortController();
		if (!model || !Array.isArray(messages)) {
			res.status(400).json({ error: "Model and message are required" });
			return;
		}

		res.type("application/x-ndjson");
		res.on("close", () => controller.abort());
		for await (const chunk of ollama.chat(
			{ model, messages },
			controller.signal,
		)) {
			res.write(JSON.stringify(chunk) + "\n");
		}
		res.end();
	});

	app.use(
		(
			e: Error & { status?: number },
			req: Request,
			res: Response,
			next: NextFunction,
		) => {
			if (res.headersSent) return next(e);
			const status = e instanceof OllamaError ? 502 : (e.status ?? 500);
			res.status(status).json({ error: e.message });
		},
	);

	return app;
}
