import { Client } from "@elastic/elasticsearch";
import { IProductRepository } from "../../domain/repositories/product-repository.port";
import {
	SearchFilters,
	SearchOptions,
	SearchResult,
	ProductSearchResult,
} from "../../domain/entities/product";
import config from "../../config/index";


export class ElasticsearchProductRepository implements IProductRepository {
	private readonly indexName = config.search.indexName;

	constructor(private readonly esClient: Client) {}

	async search(
		filters: SearchFilters,
		options: SearchOptions
	): Promise<SearchResult> {
		const { page, limit, sortBy } = options;
		const from = (page - 1) * limit;

		const query = this.buildQuery(filters);
		const sort = this.buildSort(sortBy, filters.query);

		try {
			const response = await this.esClient.search({
				index: this.indexName,
				body: {
					query,
					sort,
					from,
					size: limit,
					track_total_hits: true,
				},
			});

			const results = this.mapHitsToResults(response.hits.hits);
			const total =
				typeof response.hits.total === "number"
					? response.hits.total
					: response.hits.total?.value || 0;

			return {
				results,
				total,
				page,
				limit,
				totalPages: Math.ceil(total / limit),
			};
		} catch (error) {
			console.error("Elasticsearch search error:", error);
			throw new Error("Search failed");
		}
	}

	private buildQuery(filters: SearchFilters) {
		const mustClauses: any[] = [];
		const filterClauses: any[] = [];

		filterClauses.push({ term: { is_active: true } });

		if (filters.query) {
			mustClauses.push({
				multi_match: {
					query: filters.query,
					fields: ["name^3", "description", "category.name", "sku"],
					type: "best_fields",
					fuzziness: "AUTO",
				},
			});
		}

		if (filters.category) {
			filterClauses.push({
				term: { "category.slug": filters.category },
			});
		}

		if (filters.supplierId) {
			filterClauses.push({
				term: { "supplier.id": filters.supplierId },
			});
		}

		if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
			const priceRange: any = {};
			if (filters.minPrice !== undefined) priceRange.gte = filters.minPrice;
			if (filters.maxPrice !== undefined) priceRange.lte = filters.maxPrice;
			filterClauses.push({ range: { price: priceRange } });
		}

		if (filters.inStock !== undefined) {
			if (filters.inStock) {
				filterClauses.push({ range: { stock_quantity: { gt: 0 } } });
			} else {
				filterClauses.push({ range: { stock_quantity: { lte: 0 } } });
			}
		}

		if (filters.attributes) {
			for (const [name, value] of Object.entries(filters.attributes)) {
				filterClauses.push({
					nested: {
						path: "attributes",
						query: {
							bool: {
								must: [
									{ term: { "attributes.name": { value: name, case_insensitive: true } } },
									{ term: { "attributes.value": { value: value, case_insensitive: true } } }

								],
							},
						},
					},
				});
			}
		}

		const boolQuery: any = {};
		if (mustClauses.length > 0) boolQuery.must = mustClauses;
		if (filterClauses.length > 0) boolQuery.filter = filterClauses;

		if (mustClauses.length === 0 && filterClauses.length === 0) {
			return { match_all: {} };
		}

		return { bool: boolQuery };
	}

	private buildSort(sortBy: string, hasQuery?: string) {
		switch (sortBy) {
			case "price_asc":
				return [{ price: { order: "asc" as const } }];
			case "price_desc":
				return [{ price: { order: "desc" as const } }];
			case "sales":
				return [{ sales_count: { order: "desc" as const } }];
			case "newest":
				return [{ created_at: { order: "desc" as const } }];
			case "relevance":
			default:
				if (hasQuery) {
					return ["_score", { sales_count: { order: "desc" as const } }];
				}
				return [{ sales_count: { order: "desc" as const } }];
		}
	}

	private mapHitsToResults(hits: any[]): ProductSearchResult[] {
		return hits.map((hit) => {
			const source = hit._source;
			return {
				productId: source.product_id,
				variantId: source.variant_id,
				name: source.name,
				description: source.description,
				category: source.category,
				supplier: source.supplier,
				sku: source.sku,
				price: source.price,
				stockQuantity: source.stock_quantity,
				salesCount: source.sales_count,
				attributes: source.attributes || [],
				score: hit._score || 0,
				isActive: source.is_active,
				createdAt: new Date(source.created_at),
				updatedAt: new Date(source.updated_at),
			};
		});
	}

	async healthCheck(): Promise<boolean> {
		try {
			const health = await this.esClient.cluster.health();
			return health.status !== "red";
		} catch {
			return false;
		}
	}
}
