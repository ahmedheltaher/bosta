import { FastifyInstance } from "fastify";
import { ProductController } from "../controllers/product.controller";

export async function productRoutes(
	fastify: FastifyInstance,
	controller: ProductController
) {
	fastify.get(
		"/search",
		{
			schema: {
				description: "Search products with filters",
				tags: ["products"],
				querystring: {
					type: "object",
					properties: {
						q: { type: "string", description: "Search query" },
						category: { type: "string", description: "Category slug" },
						supplier: {
							type: "string",
							format: "uuid",
							description: "Supplier ID",
						},
						attributes: {
							type: "object",
							description: "Attribute filters (e.g., color=red)",
						},
						min_price: { type: "number", minimum: 0 },
						max_price: { type: "number", minimum: 0 },
						in_stock: { type: "boolean" },
						page: { type: "number", minimum: 1, default: 1 },
						limit: { type: "number", minimum: 1, maximum: 100, default: 20 },
						sort: {
							type: "string",
							enum: ["relevance", "price_asc", "price_desc", "sales", "newest"],
							default: "relevance",
						},
					},
				},
				response: {
					200: {
						type: "object",
						properties: {
							success: { type: "boolean" },
						data: {
							type: "object",
							properties: {
								results: { type: "array" },
								pagination: {
									type: "object",
									properties: {
										page: { type: "number" },
										limit: { type: "number" },
										total: { type: "number" },
										total_pages: { type: "number" },
									},
								},
							},
						},
						},
					},
				},
			},
		},
		(req, reply) => controller.search(req as any, reply)
	);
}
