import {
	MappingTypeMapping,
	IndicesIndexSettings,
} from "@elastic/elasticsearch/lib/api/types";

export const productIndexMapping: {
	settings: IndicesIndexSettings;
	mappings: MappingTypeMapping;
} = {
	settings: {
		number_of_shards: 5,
		number_of_replicas: 1,
		analysis: {
			analyzer: {
				product_analyzer: {
					type: "custom",
					tokenizer: "standard",
					filter: ["lowercase", "asciifolding", "edge_ngram_filter"],
				},
			},
			filter: {
				edge_ngram_filter: {
					type: "edge_ngram",
					min_gram: 2,
					max_gram: 20,
				},
			},
		},
	},
	mappings: {
		properties: {
			product_id: { type: "keyword" },
			variant_id: { type: "keyword" },
			name: {
				type: "text",
				analyzer: "product_analyzer",
				fields: {
					keyword: { type: "keyword" },
				},
			},
			description: { type: "text" },
			category: {
				type: "object",
				properties: {
					id: { type: "keyword" },
					name: { type: "text" },
					slug: { type: "keyword" },
				},
			},
			supplier: {
				type: "object",
				properties: {
					id: { type: "keyword" },
					name: { type: "text" },
				},
			},
			sku: { type: "keyword" },
			price: { type: "scaled_float", scaling_factor: 100 },
			stock_quantity: { type: "integer" },
			sales_count: { type: "integer" },
			attributes: {
				type: "nested",
				properties: {
					name: { type: "keyword" },
					value: { type: "keyword" },
				},
			},
			is_active: { type: "boolean" },
			created_at: { type: "date" },
			updated_at: { type: "date" },
			images: {
				type: "object",
				properties: {
					primary_url: { type: "keyword", index: false },
					all_urls: { type: "keyword", index: false },
				},
			},
			average_rating: { type: "half_float" },
			review_count: { type: "integer" },
			tags: { type: "keyword" },
			original_price: { type: "scaled_float", scaling_factor: 100 },
			discount_percentage: { type: "byte" },
		},

	},
};
