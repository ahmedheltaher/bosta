export interface Product {
	id: string;
	name: string;
	description: string | null;
	categoryId: string;
	supplierId: string;
	basePrice: number | null;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface ProductVariant {
	id: string;
	productId: string;
	sku: string;
	price: number;
	stockQuantity: number;
	salesCount: number;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface VariantAttribute {
	name: string;
	value: string;
}

export interface Category {
	id: string;
	name: string;
	slug: string;
	parentId: string | null;
}

export interface Supplier {
	id: string;
	name: string;
	email: string;
}

export interface ProductSearchResult {
	productId: string;
	variantId: string;
	name: string;
	description: string | null;
	category: {
		id: string;
		name: string;
		slug: string;
	};
	supplier: {
		id: string;
		name: string;
	};
	sku: string;
	price: number;
	stockQuantity: number;
	salesCount: number;
	attributes: VariantAttribute[];
	score: number;
	isActive: boolean;
	createdAt: Date;
	updatedAt: Date;
}

export interface SearchFilters {
	query?: string;
	category?: string;
	supplierId?: string;
	attributes?: Record<string, string>;
	minPrice?: number;
	maxPrice?: number;
	inStock?: boolean;
}

export interface SearchOptions {
	page: number;
	limit: number;
	sortBy: "relevance" | "price_asc" | "price_desc" | "sales" | "newest";
}

export interface SearchResult {
	results: ProductSearchResult[];
	total: number;
	page: number;
	limit: number;
	totalPages: number;
}
