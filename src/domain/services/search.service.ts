import { IProductRepository } from "../repositories/product-repository.port";
import {
	SearchFilters,
	SearchOptions,
	SearchResult,
} from "../entities/product";

export class SearchService {
	constructor(private readonly productRepository: IProductRepository) {}

	async searchProducts(
		filters: SearchFilters,
		options: SearchOptions
	): Promise<SearchResult> {
		this.validateSearchFilters(filters);
		this.validateSearchOptions(options);

		return this.productRepository.search(filters, options);
	}

	private validateSearchFilters(filters: SearchFilters): void {
		if (filters.minPrice !== undefined && filters.minPrice < 0) {
			throw new Error("Minimum price cannot be negative");
		}

		if (filters.maxPrice !== undefined && filters.maxPrice < 0) {
			throw new Error("Maximum price cannot be negative");
		}

		if (
			filters.minPrice !== undefined &&
			filters.maxPrice !== undefined &&
			filters.minPrice > filters.maxPrice
		) {
			throw new Error("Minimum price cannot be greater than maximum price");
		}
	}

	private validateSearchOptions(options: SearchOptions): void {
		if (options.page < 1) {
			throw new Error("Page must be greater than 0");
		}

		if (options.limit < 1) {
			throw new Error("Limit must be greater than 0");
		}

		if (options.limit > 100) {
			throw new Error("Limit cannot exceed 100");
		}
	}
}
