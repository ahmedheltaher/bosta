import {
	SearchFilters,
	SearchOptions,
	SearchResult,
} from "../entities/product";

/**
 * Repository interface - defines contract for data access
 * Implementation is in infrastructure layer
 */
export interface IProductRepository {
	/**
	 * Search products with filters and options
	 */
	search(filters: SearchFilters, options: SearchOptions): Promise<SearchResult>;

	/**
	 * Check if repository is healthy
	 */
	healthCheck(): Promise<boolean>;
}
