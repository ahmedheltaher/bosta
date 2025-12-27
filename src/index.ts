import { buildServer } from "./server";
import config from "./config/index";

async function start() {
	try {
		const server = await buildServer();

		await server.listen({
			port: config.port,
			host: "0.0.0.0",
		});

		// Graceful shutdown
		const signals = ["SIGINT", "SIGTERM"];
		signals.forEach((signal) => {
			process.on(signal, async () => {
				server.log.info(`Received ${signal}, shutting down gracefully`);
				await server.close();
				process.exit(0);
			});
		});
	} catch (err) {
		console.error("Failed to start server:", err);
		process.exit(1);
	}
}

start();
