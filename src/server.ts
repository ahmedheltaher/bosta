import Fastify from "fastify";
import qs from "qs";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import config from "./config/index";
import { errorHandler } from "./presentation/middlewares/error-handler";
import { productRoutes } from "./presentation/routes/product.routes";
import { ProductController } from "./presentation/controllers/product.controller";
import { SearchProductsUseCase } from "./application/usecases/search-products.usecase";
import { SearchService } from "./domain/services/search.service";
import { ElasticsearchProductRepository } from "./infrastructure/repositories/elastic-search-product.repository";
import { ElasticsearchClient } from "./infrastructure/search/elastic-search-client";

export async function buildServer() {
	const fastify = Fastify({
		logger: {
			level: config.logging.level,
			transport: config.logging.prettyPrint
				? {
						target: "pino-pretty",
						options: {
							translateTime: "HH:MM:ss Z",
							ignore: "pid,hostname",
						},
					}
				: undefined,
		},
		requestIdLogLabel: "requestId",
		disableRequestLogging: false,
		trustProxy: true,
		querystringParser: (str) => qs.parse(str),
	});

	await fastify.register(helmet, {
		contentSecurityPolicy: false,
	});

	await fastify.register(cors, config.api.cors);

	await fastify.register(rateLimit, {
		max: config.api.rateLimit.max,
		timeWindow: config.api.rateLimit.timeWindow,
	});

	fastify.setErrorHandler(errorHandler);

	const esClient = ElasticsearchClient.getInstance();
	await esClient.initialize();

	const productRepository = new ElasticsearchProductRepository(
		esClient.getClient()
	);
	const searchService = new SearchService(productRepository);
	const searchProductsUseCase = new SearchProductsUseCase(searchService);
	const productController = new ProductController(searchProductsUseCase);

	await fastify.register(
		async (instance) => {
			await productRoutes(instance, productController);
		},
		{ prefix: "/api/v1/products" }
	);

	fastify.get("/health", async () => ({
		status: "ok",
		timestamp: new Date().toISOString(),
	}));

	return fastify;
}
