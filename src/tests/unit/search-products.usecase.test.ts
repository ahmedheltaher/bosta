import { SearchProductsUseCase } from "../../application/usecases/search-products.usecase";
import { SearchService } from "../../domain/services/search.service";
import { SearchRequestDto } from "../../application/dtos/search-request.dto";

describe("SearchProductsUseCase", () => {
	let useCase: SearchProductsUseCase;
	let mockSearchService: jest.Mocked<SearchService>;

	beforeEach(() => {
		mockSearchService = {
			searchProducts: jest.fn(),
		} as any;

		useCase = new SearchProductsUseCase(mockSearchService);
	});

	describe("execute", () => {
		it("should map DTO to domain models correctly", async () => {
			const request: SearchRequestDto = {
				q: "laptop",
				category: "electronics",
				supplier: "550e8400-e29b-41d4-a716-446655440000",
				attributes: { Color: "Silver", Storage: "512GB" },
				min_price: 500,
				max_price: 2000,
				in_stock: true,
				page: 2,
				limit: 30,
				sort: "price_asc",
			};

			mockSearchService.searchProducts.mockResolvedValue({
				results: [],
				total: 0,
				page: 2,
				limit: 30,
				totalPages: 0,
			});

			await useCase.execute(request);

			expect(mockSearchService.searchProducts).toHaveBeenCalledWith(
				{
					query: "laptop",
					category: "electronics",
					supplierId: "550e8400-e29b-41d4-a716-446655440000",
					attributes: { Color: "Silver", Storage: "512GB" },
					minPrice: 500,
					maxPrice: 2000,
					inStock: true,
				},
				{
					page: 2,
					limit: 30,
					sortBy: "price_asc",
				}
			);
		});

		it("should handle optional parameters", async () => {
			const request: SearchRequestDto = {
				page: 1,
				limit: 20,
				sort: "relevance",
			};

			mockSearchService.searchProducts.mockResolvedValue({
				results: [],
				total: 0,
				page: 1,
				limit: 20,
				totalPages: 0,
			});

			await useCase.execute(request);

			expect(mockSearchService.searchProducts).toHaveBeenCalledWith(
				{
					query: undefined,
					category: undefined,
					supplierId: undefined,
					attributes: undefined,
					minPrice: undefined,
					maxPrice: undefined,
					inStock: undefined,
				},
				{
					page: 1,
					limit: 20,
					sortBy: "relevance",
				}
			);
		});

		it("should return domain result unchanged", async () => {
			const request: SearchRequestDto = {
				q: "test",
				page: 1,
				limit: 10,
				sort: "relevance",
			};

			const mockResult = {
				results: [
					{
						productId: "id1",
						variantId: "v1",
						name: "Test Product",
						description: "Test",
						category: { id: "c1", name: "Cat", slug: "cat" },
						supplier: { id: "s1", name: "Sup" },
						sku: "SKU1",
						price: 100,
						stockQuantity: 50,
						salesCount: 10,
						attributes: [],
						score: 1.5,
						isActive: true,
						createdAt: new Date(),
						updatedAt: new Date(),
					},
				],
				total: 1,
				page: 1,
				limit: 10,
				totalPages: 1,
			};

			mockSearchService.searchProducts.mockResolvedValue(mockResult);

			const result = await useCase.execute(request);

			expect(result).toEqual(mockResult);
		});
	});
});
