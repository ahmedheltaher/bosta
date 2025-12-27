import { Client } from "@elastic/elasticsearch";
import config from "../../config/index";
import { productIndexMapping } from "./mappings/product_mapping";

export class ElasticsearchClient {
	private static instance: ElasticsearchClient;
	private client: Client;
	private readonly indexName = config.search.indexName;

	private constructor() {
		this.client = new Client({
			node: config.elasticsearch.node,
			auth: config.elasticsearch.auth,
			maxRetries: config.elasticsearch.maxRetries,
			requestTimeout: config.elasticsearch.requestTimeout,
		});
	}

	static getInstance(): ElasticsearchClient {
		if (!ElasticsearchClient.instance) {
			ElasticsearchClient.instance = new ElasticsearchClient();
		}
		return ElasticsearchClient.instance;
	}

	getClient(): Client {
		return this.client;
	}

	async initialize(): Promise<void> {
		try {
			const exists = await this.client.indices.exists({
				index: this.indexName,
			});

			if (!exists) {
				await this.client.indices.create({
					index: this.indexName,
					body: productIndexMapping,
				});
				console.log(`Index ${this.indexName} created successfully`);
			}
		} catch (error) {
			console.error("Failed to initialize Elasticsearch:", error);
			throw error;
		}
	}

	async healthCheck(): Promise<boolean> {
		try {
			const health = await this.client.cluster.health();
			return health.status !== "red";
		} catch (error) {
			console.error("Elasticsearch health check failed:", error);
			return false;
		}
	}

	async close(): Promise<void> {
		await this.client.close();
	}
}

export default ElasticsearchClient;
