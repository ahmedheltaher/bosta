import { buildServer } from "../../server";
import { ElasticsearchClient } from "../../infrastructure/search/elastic-search-client";

// Mock ES client
jest.mock("../../infrastructure/search/elastic-search-client", () => {
	return {
		ElasticsearchClient: {
			getInstance: jest.fn().mockReturnValue({
				initialize: jest.fn().mockResolvedValue(true),
				getClient: jest.fn().mockReturnValue({
					search: jest.fn().mockResolvedValue({
						hits: {
							hits: [
								{
									_source: {
										product_id: "p1",
										variant_id: "v1",
										name: "Classic Cotton T-Shirt",
										description: "Comfortable shirt",
										category: { id: "c1", name: "Fashion", slug: "fashion" },
										supplier: { id: "s1", name: "Supplier A" },
										sku: "TSH-RED-M",
										price: 29.99,
										stock_quantity: 100,
										sales_count: 500,
										attributes: [
											{ name: "Color", value: "Red" },
											{ name: "Size", value: "Medium" },
										],
										is_active: true,
										created_at: "2024-01-01",
										updated_at: "2024-01-01",
									},
									_score: 1.5,
								},
							],
							total: { value: 1 },
						},
					}),
					indices: {
						exists: jest.fn().mockResolvedValue(true),
						create: jest.fn().mockResolvedValue(true),
					},
					cluster: {
						health: jest.fn().mockResolvedValue({ status: "green" }),
					},
					close: jest.fn().mockResolvedValue(undefined),
				}),
				close: jest.fn().mockResolvedValue(undefined),
			}),
		},
	};
});

describe("Search API E2E", () => {
	let server: any;

	beforeAll(async () => {
		server = await buildServer();
	});

	afterAll(async () => {
		await server.close();
	});

	describe("GET /api/v1/products/search", () => {
		it("should return 200 with search results", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?q=shirt",
			});

			expect(response.statusCode).toBe(200);
			const body = JSON.parse(response.body);
			expect(body.success).toBe(true);
			expect(body.data.results).toBeInstanceOf(Array);
			expect(body.data.pagination).toBeDefined();
		});

		it("should filter by category", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?category=fashion",
			});

			expect(response.statusCode).toBe(200);
			const body = JSON.parse(response.body);
			expect(body.success).toBe(true);
		});

		it("should filter by attributes", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?attributes[Color]=Red",
			});

			expect(response.statusCode).toBe(200);
			const body = JSON.parse(response.body);
			expect(body.success).toBe(true);
		});

		it("should filter by price range", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?min_price=20&max_price=50",
			});

			expect(response.statusCode).toBe(200);
			const body = JSON.parse(response.body);
			expect(body.success).toBe(true);
		});

		it("should filter by in_stock", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?in_stock=true",
			});

			expect(response.statusCode).toBe(200);
			const body = JSON.parse(response.body);
			expect(body.success).toBe(true);
		});

		it("should handle pagination", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?page=2&limit=10",
			});

			expect(response.statusCode).toBe(200);
			const body = JSON.parse(response.body);
			expect(body.data.pagination).toBeDefined();
		});

		it("should return 400 for invalid pagination", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?page=0",
			});

			expect(response.statusCode).toBe(400);
		});

		it("should handle combined filters", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?q=shirt&category=fashion&attributes[Color]=Red&min_price=20&in_stock=true",
			});

			expect(response.statusCode).toBe(200);
			const body = JSON.parse(response.body);
			expect(body.success).toBe(true);
		});

		it("should return proper response structure", async () => {
			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?q=test",
			});

			const body = JSON.parse(response.body);
			expect(body).toHaveProperty("success");
			expect(body).toHaveProperty("data");
			expect(body.data).toHaveProperty("results");
			expect(body.data).toHaveProperty("pagination");
			expect(body.data.results[0]).toHaveProperty("product_id");
			expect(body.data.results[0]).toHaveProperty("name");
			expect(body.data.results[0]).toHaveProperty("price");
			expect(body.data.results[0]).toHaveProperty("attributes");
		});

		it("should handle empty results", async () => {
			const esClient = ElasticsearchClient.getInstance().getClient() as any;
			esClient.search.mockResolvedValueOnce({
				hits: { hits: [], total: { value: 0 } },
			});

			const response = await server.inject({
				method: "GET",
				url: "/api/v1/products/search?q=nonexistent",
			});

			expect(response.statusCode).toBe(200);
			const body = JSON.parse(response.body);
			expect(body.data.results).toHaveLength(0);
			expect(body.data.pagination).toBeDefined();
		});
	});
});
