import { ElasticsearchProductRepository } from "../../infrastructure/repositories/elastic-search-product.repository";
import { Client } from "@elastic/elasticsearch";

describe("ElasticsearchProductRepository (Integration)", () => {
	let repository: ElasticsearchProductRepository;
	let mockEsClient: jest.Mocked<Client>;

	beforeEach(() => {
		mockEsClient = {
			search: jest.fn(),
			cluster: {
				health: jest.fn(),
			},
		} as any;

		repository = new ElasticsearchProductRepository(mockEsClient);
	});

	describe("search", () => {
		it("should build correct query for text search", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: {
					hits: [],
					total: { value: 0 },
				},
			} as any);

			await repository.search(
				{ query: "laptop" },
				{ page: 1, limit: 20, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			expect(call?.body?.query?.bool?.must).toContainEqual({

				multi_match: {
					query: "laptop",
					fields: ["name^3", "description", "category.name", "sku"],
					type: "best_fields",
					fuzziness: "AUTO",
				},
			});
		});

		it("should build correct query for category filter", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: { hits: [], total: { value: 0 } },
			} as any);

			await repository.search(
				{ category: "electronics" },
				{ page: 1, limit: 20, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			expect(call?.body?.query?.bool?.filter).toContainEqual({

				term: { "category.slug": "electronics" },
			});
		});

		it("should build correct query for attribute filters with case insensitivity", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: { hits: [], total: { value: 0 } },
			} as any);

			await repository.search(
				{ attributes: { Color: "Red", Size: "Large" } },
				{ page: 1, limit: 20, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			const filters = call?.body?.query?.bool?.filter;

			const colorFilter = filters.find(
				(f: any) =>
					f.nested &&
					f.nested.query.bool.must.some(
						(m: any) =>
							m.term && m.term["attributes.name"]?.value === "Color"
					)
			);

			expect(colorFilter).toBeDefined();
			expect(colorFilter.nested.query.bool.must).toContainEqual({
				term: {
					"attributes.name": { value: "Color", case_insensitive: true },
				},
			});
			expect(colorFilter.nested.query.bool.must).toContainEqual({
				term: {
					"attributes.value": { value: "Red", case_insensitive: true },
				},
			});
		});

		it("should build correct query for in_stock=true", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: { hits: [], total: { value: 0 } },
			} as any);

			await repository.search(
				{ inStock: true },
				{ page: 1, limit: 20, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			expect(call?.body?.query?.bool?.filter).toContainEqual({

				range: { stock_quantity: { gt: 0 } },
			});
		});

		it("should build correct query for in_stock=false", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: { hits: [], total: { value: 0 } },
			} as any);

			await repository.search(
				{ inStock: false },
				{ page: 1, limit: 20, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			expect(call?.body?.query?.bool?.filter).toContainEqual({

				range: { stock_quantity: { lte: 0 } },
			});
		});

		it("should build correct query for price range", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: { hits: [], total: { value: 0 } },
			} as any);

			await repository.search(
				{ minPrice: 100, maxPrice: 500 },
				{ page: 1, limit: 20, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			expect(call?.body?.query?.bool?.filter).toContainEqual({

				range: { price: { gte: 100, lte: 500 } },
			});
		});

		it("should sort by sales_count when no text query", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: { hits: [], total: { value: 0 } },
			} as any);

			await repository.search(
				{ category: "fashion" },
				{ page: 1, limit: 20, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			expect(call?.body?.sort?.[0]).toHaveProperty("sales_count");
		});

		it("should sort by _score when text query present", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: { hits: [], total: { value: 0 } },
			} as any);

			await repository.search(
				{ query: "shirt" },
				{ page: 1, limit: 20, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			expect(call?.body?.sort?.[0]).toBe("_score");
		});


		it("should handle pagination correctly", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: { hits: [], total: { value: 0 } },
			} as any);

			await repository.search(
				{},
				{ page: 3, limit: 25, sortBy: "relevance" }
			);

			const call = mockEsClient.search.mock.calls[0]?.[0] as any;
			expect(call?.body?.from).toBe(50); // (3-1) * 25
			expect(call?.body?.size).toBe(25);
		});

		it("should map ES results to domain models", async () => {
			mockEsClient.search.mockResolvedValue({
				hits: {
					hits: [
						{
							_source: {
								product_id: "p1",
								variant_id: "v1",
								name: "Test",
								description: "Desc",
								category: { id: "c1", name: "Cat", slug: "cat" },
								supplier: { id: "s1", name: "Sup" },
								sku: "SKU1",
								price: 99.99,
								stock_quantity: 10,
								sales_count: 5,
								attributes: [{ name: "Color", value: "Red" }],
								is_active: true,
								created_at: "2024-01-01",
								updated_at: "2024-01-02",
							},
							_score: 1.5,
						},
					],
					total: { value: 1 },
				},
			} as any);

			const result = await repository.search(
				{},
				{ page: 1, limit: 10, sortBy: "relevance" }
			);

			expect(result.results).toHaveLength(1);
			expect(result.results[0]).toMatchObject({
				productId: "p1",
				variantId: "v1",
				name: "Test",
				price: 99.99,
				score: 1.5,
			});
		});
	});

	describe("healthCheck", () => {
		it("should return true when cluster is healthy", async () => {
			(mockEsClient.cluster.health as jest.Mock).mockResolvedValue({
				status: "green",
			} as any);

			const result = await repository.healthCheck();
			expect(result).toBe(true);
		});

		it("should return false when cluster is red", async () => {
			(mockEsClient.cluster.health as jest.Mock).mockResolvedValue({
				status: "red",
			} as any);

			const result = await repository.healthCheck();
			expect(result).toBe(false);
		});

		it("should return false on error", async () => {
			(mockEsClient.cluster.health as jest.Mock).mockRejectedValue(
				new Error("Connection failed")
			);

			const result = await repository.healthCheck();
			expect(result).toBe(false);
		});
	});
});
