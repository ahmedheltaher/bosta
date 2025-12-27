import { FastifyRequest, FastifyReply } from "fastify";
import { SearchProductsUseCase } from "../../application/usecases/search-products.usecase";
import {
	SearchRequestDto,
	searchRequestSchema,
	SearchResponseDto,
	ProductSearchResultDto,
} from "../../application/dtos/search-request.dto";
import { ProductSearchResult } from "../../domain/entities/product";


export class ProductController {
	constructor(private readonly searchProductsUseCase: SearchProductsUseCase) {}

	async search(
		request: FastifyRequest<{ Querystring: SearchRequestDto }>,
		reply: FastifyReply
	): Promise<SearchResponseDto> {
		const validatedQuery = searchRequestSchema.parse(request.query);
		const result = await this.searchProductsUseCase.execute(validatedQuery);

		const response: SearchResponseDto = {
			success: true,
			data: {
				results: result.results.map(this.mapToDto),
				pagination: {
					page: result.page,
					limit: result.limit,
					total: result.total,
					total_pages: result.totalPages,
				},
			},
		};

		return reply.code(200).send(response);
	}

	private mapToDto(result: ProductSearchResult): ProductSearchResultDto {
		return {
			product_id: result.productId,
			variant_id: result.variantId,
			name: result.name,
			description: result.description,
			category: result.category,
			supplier: result.supplier,
			sku: result.sku,
			price: result.price,
			stock_quantity: result.stockQuantity,
			sales_count: result.salesCount,
			attributes: result.attributes,
			score: result.score,
		};
	}
}
