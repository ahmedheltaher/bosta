import { SearchService } from "../../domain/services/search.service";
import {
	SearchFilters,
	SearchOptions,
	SearchResult,
} from "../../domain/entities/product";
import { SearchRequestDto } from "../dtos/search-request.dto";


export class SearchProductsUseCase {
	constructor(private readonly searchService: SearchService) {}

	async execute(request: SearchRequestDto): Promise<SearchResult> {
		const filters: SearchFilters = {
			query: request.q,
			category: request.category,
			supplierId: request.supplier,
			attributes: request.attributes,
			minPrice: request.min_price,
			maxPrice: request.max_price,
			inStock: request.in_stock,
		};

		const options: SearchOptions = {
			page: request.page,
			limit: request.limit,
			sortBy: request.sort,
		};

		return this.searchService.searchProducts(filters, options);
	}
}
