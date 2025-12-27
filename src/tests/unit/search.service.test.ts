import { SearchService } from "../../domain/services/search.service";
import { IProductRepository } from "../../domain/repositories/product-repository.port";
import { SearchFilters, SearchOptions } from "../../domain/entities/product";

describe("SearchService", () => {
	let searchService: SearchService;
	let mockRepository: jest.Mocked<IProductRepository>;

	beforeEach(() => {
		mockRepository = {
			search: jest.fn(),
			healthCheck: jest.fn(),
		} as jest.Mocked<IProductRepository>;

		searchService = new SearchService(mockRepository);
	});

	describe("searchProducts", () => {
		it("should call repository with valid filters and options", async () => {
			const filters: SearchFilters = {
				query: "shirt",
				category: "fashion",
			};
			const options: SearchOptions = {
				page: 1,
				limit: 20,
				sortBy: "relevance",
			};

			mockRepository.search.mockResolvedValue({
				results: [],
				total: 0,
				page: 1,
				limit: 20,
				totalPages: 0,
			});

			await searchService.searchProducts(filters, options);

			expect(mockRepository.search).toHaveBeenCalledWith(filters, options);
		});

		it("should throw error for negative minimum price", async () => {
			const filters: SearchFilters = {
				minPrice: -10,
			};
			const options: SearchOptions = {
				page: 1,
				limit: 20,
				sortBy: "relevance",
			};

			await expect(
				searchService.searchProducts(filters, options)
			).rejects.toThrow("Minimum price cannot be negative");
		});

		it("should throw error for negative maximum price", async () => {
			const filters: SearchFilters = {
				maxPrice: -5,
			};
			const options: SearchOptions = {
				page: 1,
				limit: 20,
				sortBy: "relevance",
			};

			await expect(
				searchService.searchProducts(filters, options)
			).rejects.toThrow("Maximum price cannot be negative");
		});

		it("should throw error when minPrice > maxPrice", async () => {
			const filters: SearchFilters = {
				minPrice: 100,
				maxPrice: 50,
			};
			const options: SearchOptions = {
				page: 1,
				limit: 20,
				sortBy: "relevance",
			};

			await expect(
				searchService.searchProducts(filters, options)
			).rejects.toThrow("Minimum price cannot be greater than maximum price");
		});

		it("should throw error for page < 1", async () => {
			const filters: SearchFilters = {};
			const options: SearchOptions = {
				page: 0,
				limit: 20,
				sortBy: "relevance",
			};

			await expect(
				searchService.searchProducts(filters, options)
			).rejects.toThrow("Page must be greater than 0");
		});

		it("should throw error for limit < 1", async () => {
			const filters: SearchFilters = {};
			const options: SearchOptions = {
				page: 1,
				limit: 0,
				sortBy: "relevance",
			};

			await expect(
				searchService.searchProducts(filters, options)
			).rejects.toThrow("Limit must be greater than 0");
		});

		it("should throw error for limit > 100", async () => {
			const filters: SearchFilters = {};
			const options: SearchOptions = {
				page: 1,
				limit: 150,
				sortBy: "relevance",
			};

			await expect(
				searchService.searchProducts(filters, options)
			).rejects.toThrow("Limit cannot exceed 100");
		});

		it("should accept valid price range", async () => {
			const filters: SearchFilters = {
				minPrice: 10,
				maxPrice: 100,
			};
			const options: SearchOptions = {
				page: 1,
				limit: 20,
				sortBy: "relevance",
			};

			mockRepository.search.mockResolvedValue({
				results: [],
				total: 0,
				page: 1,
				limit: 20,
				totalPages: 0,
			});

			await searchService.searchProducts(filters, options);

			expect(mockRepository.search).toHaveBeenCalled();
		});
	});
});
