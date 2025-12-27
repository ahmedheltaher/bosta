import { z } from "zod";

export const searchRequestSchema = z.object({
	q: z.string().optional(),
	category: z.string().optional(),
	supplier: z.string().uuid().optional(),
	attributes: z.record(z.string()).optional(),
	min_price: z.coerce.number().min(0).optional(),
	max_price: z.coerce.number().min(0).optional(),
	in_stock: z.coerce.boolean().optional(),
	page: z.coerce.number().int().min(1).default(1),
	limit: z.coerce.number().int().min(1).max(100).default(20),
	sort: z
		.enum(["relevance", "price_asc", "price_desc", "sales", "newest"])
		.default("relevance"),
});

export type SearchRequestDto = z.infer<typeof searchRequestSchema>;

export interface ProductAttributeDto {
	name: string;
	value: string;
}

export interface CategoryDto {
	id: string;
	name: string;
	slug: string;
}

export interface SupplierDto {
	id: string;
	name: string;
}

export interface ProductSearchResultDto {
	product_id: string;
	variant_id: string;
	name: string;
	description: string | null;
	category: CategoryDto;
	supplier: SupplierDto;
	sku: string;
	price: number;
	stock_quantity: number;
	sales_count: number;
	attributes: ProductAttributeDto[];
	score: number;
}

export interface SearchResponseDto {
	success: boolean;
	data: {
		results: ProductSearchResultDto[];
		pagination: {
			page: number;
			limit: number;
			total: number;
			total_pages: number;
		};
	};
}

export interface ErrorResponseDto {
	success: false;
	error: {
		message: string;
		code?: string;
		details?: unknown;
	};
}
