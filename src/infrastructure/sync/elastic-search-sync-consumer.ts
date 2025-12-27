import { Kafka, Consumer, EachMessagePayload } from "kafkajs";
import { Client } from "@elastic/elasticsearch";
import { Pool } from "pg";
import config from "../../config/index";

interface DebeziumEvent {
	schema?: any;
	op?: "c" | "u" | "d" | "r"; // create, update, delete, read
	before?: any;
	after?: any;
	source?: {
		table: string;
		db: string;
		schema: string;
		version: string;
		connector: string;
		name: string;
		ts_ms: number;
	};
	ts_ms?: number;
	transaction?: any;
}

export class ElasticsearchSyncConsumer {
	private kafka: Kafka;
	private consumer: Consumer;
	private esClient: Client;
	private pgPool: Pool;
	private readonly indexName = config.search.indexName;

	constructor() {
		this.kafka = new Kafka({
			clientId: config.kafka.clientId,
			brokers: config.kafka.brokers,
		});

		this.consumer = this.kafka.consumer({
			groupId: config.kafka.groupId,
		});

		this.esClient = new Client({
			node: config.elasticsearch.node,
			auth: config.elasticsearch.auth,
		});

		this.pgPool = new Pool(config.postgres);
	}

	async start() {
		await this.consumer.connect();
		console.log("Kafka consumer connected");

		await this.consumer.subscribe({
			topics: [
				"postgres.public.products",
				"postgres.public.product_variants",
				"postgres.public.variant_attributes",
			],
			fromBeginning: false,
		});

		await this.consumer.run({
			eachBatch: async ({ batch, resolveOffset, heartbeat, isRunning, isStale }) => {
				if (!isRunning() || isStale()) return;

				console.log(`Processing batch of ${batch.messages.length} messages`);

				const concurrency = 10;
				const messages = batch.messages;

				for (let i = 0; i < messages.length; i += concurrency) {
					const chunk = messages.slice(i, i + concurrency);
					await Promise.all(chunk.map(async (message) => {
						try {
							await this.handleMessage({ topic: batch.topic, partition: batch.partition, message, heartbeat, pause: () => {} } as any);
							resolveOffset(message.offset);
						} catch (err) {
							console.error(`Failed to process message offset ${message.offset}`, err);
							// In a real app, decide whether to skip or stop. For now, log.
						}
					}));
					await heartbeat();
				}

			},
		});
	}


	private async handleMessage(payload: EachMessagePayload) {
		const { message } = payload;

		if (!message.value) return;

		try {
			const event: DebeziumEvent = JSON.parse(message.value.toString());

			if (!event.op || !event.source) {
				console.log("Skipping message without operation or source");
				return;
			}

			if (event.op === "d" && !event.before) {
				console.log("Skipping tombstone message");
				return;
			}

			const { op, after, before, source } = event;
			const table = source.table;

			console.log(`Processing ${op} operation on ${table}`);

			switch (table) {
				case "products":
				case "product_variants":
				case "variant_attributes":
					await this.handleProductChange(op, after, before, table);
					break;
			}
		} catch (error) {
			console.error("Error processing message:", error);
			console.error(
				"Message value:",
				message.value?.toString().substring(0, 200)
			);
		}
	}

	private async handleProductChange(
		op: string,
		after: any,
		before: any,
		table: string
	) {
		try {
			if (op === "d") {
				const id = before.id;
				if (table === "product_variants") {
					await this.deleteVariantFromES(id);
				} else if (table === "products") {
					await this.deleteProductVariantsFromES(id);
				}
			} else {
				if (table === "product_variants") {
					await this.syncVariantToES(after.id);
				} else if (table === "products") {
					await this.syncProductVariantsToES(after.id);
				} else if (table === "variant_attributes") {
					await this.syncVariantToES(after.variant_id);
				}
			}
		} catch (error) {
			console.error("Error syncing to Elasticsearch:", error);
			throw error;
		}
	}

	private async syncVariantToES(variantId: string) {
		const query = `
      SELECT
        pv.id as variant_id,
        pv.product_id,
        pv.sku,
        pv.price,
        pv.stock_quantity,
        pv.sales_count,
        pv.is_active as variant_active,
        pv.created_at as variant_created_at,
        pv.updated_at as variant_updated_at,
        p.name as product_name,
        p.description as product_description,
        p.is_active as product_active,
        c.id as category_id,
        c.name as category_name,
        c.slug as category_slug,
        s.id as supplier_id,
        s.name as supplier_name,
        json_agg(
          json_build_object(
            'name', ad.name,
            'value', va.value
          )
        ) FILTER (WHERE va.id IS NOT NULL) as attributes
      FROM product_variants pv
      JOIN products p ON pv.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      LEFT JOIN variant_attributes va ON va.variant_id = pv.id
      LEFT JOIN attribute_definitions ad ON va.attribute_definition_id = ad.id
      WHERE pv.id = $1
      GROUP BY pv.id, p.id, c.id, s.id
    `;

		const result = await this.pgPool.query(query, [variantId]);

		if (result.rows.length === 0) {
			console.log(`Variant ${variantId} not found, skipping sync`);
			return;
		}

		const row = result.rows[0];

		if (!row.product_active || !row.variant_active) {
			await this.deleteVariantFromES(variantId);
			return;
		}

		const document = {
			product_id: row.product_id,
			variant_id: row.variant_id,
			name: row.product_name,
			description: row.product_description,
			category: {
				id: row.category_id,
				name: row.category_name,
				slug: row.category_slug,
			},
			supplier: {
				id: row.supplier_id,
				name: row.supplier_name,
			},
			sku: row.sku,
			price: parseFloat(row.price),
			stock_quantity: row.stock_quantity,
			sales_count: row.sales_count,
			attributes: row.attributes || [],
			is_active: row.variant_active && row.product_active,
			created_at: row.variant_created_at,
			updated_at: row.variant_updated_at,
		};

		await this.esClient.index({
			index: this.indexName,
			id: variantId,
			document,
			refresh: "wait_for",
		});

		console.log(`Synced variant ${variantId} to Elasticsearch`);
	}

	private async syncProductVariantsToES(productId: string) {
		const variantsQuery = `
      SELECT id FROM product_variants WHERE product_id = $1
    `;
		const result = await this.pgPool.query(variantsQuery, [productId]);

		for (const row of result.rows) {
			await this.syncVariantToES(row.id);
		}
	}

	private async deleteVariantFromES(variantId: string) {
		try {
			await this.esClient.delete({
				index: this.indexName,
				id: variantId,
				refresh: "wait_for",
			});
			console.log(`Deleted variant ${variantId} from Elasticsearch`);
		} catch (error: any) {
			if (error.meta?.statusCode !== 404) {
				throw error;
			}
		}
	}

	private async deleteProductVariantsFromES(productId: string) {
		await this.esClient.deleteByQuery({
			index: this.indexName,
			body: {
				query: {
					term: { product_id: productId },
				},
			},
			refresh: true,
		});
		console.log(
			`Deleted all variants of product ${productId} from Elasticsearch`
		);
	}

	async stop() {
		await this.consumer.disconnect();
		await this.pgPool.end();
		await this.esClient.close();
		console.log("Consumer stopped");
	}
}

if (require.main === module) {
	const consumer = new ElasticsearchSyncConsumer();

	consumer.start().catch((error) => {
		console.error("Failed to start consumer:", error);
		process.exit(1);
	});

	// Graceful shutdown
	const signals = ["SIGINT", "SIGTERM"];
	signals.forEach((signal) => {
		process.on(signal, async () => {
			console.log(`Received ${signal}, shutting down`);
			await consumer.stop();
			process.exit(0);
		});
	});
}
