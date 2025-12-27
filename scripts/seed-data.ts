
import { Pool } from "pg";
import config from "../src/config";


async function seed() {
	const pool = new Pool(config.postgres);

	try {
		console.log("Starting data seed...");

		const categories = [
			{ id: '11111111-1111-1111-1111-111111111111', name: 'Fashion', slug: 'fashion', parent_id: null },
			{ id: '22222222-2222-2222-2222-222222222222', name: 'Electronics', slug: 'electronics', parent_id: null },
			{ id: '44444444-4444-4444-4444-444444444444', name: 'Smartphones', slug: 'smartphones', parent_id: '22222222-2222-2222-2222-222222222222' },
			{ id: '33333333-3333-3333-3333-333333333333', name: 'T-Shirts', slug: 't-shirts', parent_id: '11111111-1111-1111-1111-111111111111' },
		];


		for (const cat of categories) {
			await pool.query(
				`INSERT INTO categories (id, name, slug, parent_id)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT (id) DO NOTHING`,
				[cat.id, cat.name, cat.slug, cat.parent_id]
			);
		}
		console.log(`✓ Inserted/Verified ${categories.length} categories`);

		const suppliers = [
			{ id: 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', name: 'Supplier A', email: 'supplier.a@example.com' },
			{ id: 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', name: 'Supplier B', email: 'supplier.b@example.com' },
		];

		for (const sup of suppliers) {
			await pool.query(
				`INSERT INTO suppliers (id, name, email)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (id) DO NOTHING`,
				[sup.id, sup.name, sup.email]
			);
		}
		console.log(`✓ Inserted/Verified ${suppliers.length} suppliers`);

		const attrDefs = [
			{ id: 'd1111111-1111-1111-1111-111111111111', name: 'Color', category_id: '33333333-3333-3333-3333-333333333333' },
			{ id: 'd2222222-2222-2222-2222-222222222222', name: 'Size', category_id: '33333333-3333-3333-3333-333333333333' },
			{ id: 'd3333333-3333-3333-3333-333333333333', name: 'Neck Style', category_id: '33333333-3333-3333-3333-333333333333' },
			{ id: 'd4444444-4444-4444-4444-444444444444', name: 'Storage', category_id: '44444444-4444-4444-4444-444444444444' },
			{ id: 'd5555555-5555-5555-5555-555555555555', name: 'Memory', category_id: '44444444-4444-4444-4444-444444444444' },
		];


		for (const attr of attrDefs) {
			await pool.query(
				`INSERT INTO attribute_definitions (id, name, category_id)
                 VALUES ($1, $2, $3)
                 ON CONFLICT (id) DO NOTHING`,
				[attr.id, attr.name, attr.category_id]
			);
		}
		console.log(`✓ Inserted/Verified ${attrDefs.length} attribute definitions`);

		const products = [
			{
				id: "11111111-1111-1111-1111-111111111111",
				name: "Classic Cotton T-Shirt",
				description: "Comfortable 100% cotton t-shirt, perfect for everyday wear",
				category_id: "33333333-3333-3333-3333-333333333333",
				supplier_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
				base_price: 29.99,
			},
			{
				id: "22222222-2222-2222-2222-222222222222",
				name: "Premium V-Neck Tee",
				description: "Soft premium fabric with modern v-neck design",
				category_id: "33333333-3333-3333-3333-333333333333",
				supplier_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
				base_price: 39.99,
			},
			{
				id: "33333333-3333-3333-3333-333333333333",
				name: "Athletic Performance Shirt",
				description: "Moisture-wicking fabric for active lifestyle",
				category_id: "33333333-3333-3333-3333-333333333333",
				supplier_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
				base_price: 44.99,
			},
			{
				id: "44444444-4444-4444-4444-444444444444",
				name: "Vintage Graphic Tee",
				description: "Retro style graphic print with distressed finish",
				category_id: "33333333-3333-3333-3333-333333333333",
				supplier_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
				base_price: 34.99,
			},
			{
				id: "55555555-5555-5555-5555-555555555555",
				name: "Long Sleeve Henley",
				description: "Warm long sleeve waffle knit henley",
				category_id: "33333333-3333-3333-3333-333333333333",
				supplier_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
				base_price: 49.99,
			},
			{
				id: "66666666-6666-6666-6666-666666666666",
				name: "Pro Smartphone X",
				description: "High-end smartphone with professional camera system",
				category_id: "44444444-4444-4444-4444-444444444444",
				supplier_id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
				base_price: 999.00,
			},
			{
				id: "77777777-7777-7777-7777-777777777777",
				name: "Budget Phone Lite",
				description: "Affordable smartphone with great battery life",
				category_id: "44444444-4444-4444-4444-444444444444",
				supplier_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
				base_price: 299.00,
			}
		];


		for (const product of products) {
			await pool.query(
				`INSERT INTO products (id, name, description, category_id, supplier_id, base_price)
                 VALUES ($1, $2, $3, $4, $5, $6)
                 ON CONFLICT (id) DO NOTHING`,
				[
					product.id,
					product.name,
					product.description,
					product.category_id,
					product.supplier_id,
					product.base_price,
				]
			);
		}
		console.log(`✓ Inserted ${products.length} products`);

		const colors = ["Red", "Blue", "Green", "Black", "White", "Gray"];
		const sizes = ["Small", "Medium", "Large", "X-Large"];
		const styles = ["V-Neck", "Round"];

		let variantCount = 0;

		const generateVariants = (prod: any, availableColors: string[], availableStyles: string[]) => {
			const variants: any[] = [];
			for (const color of availableColors) {
				for (const size of sizes) {
					for (const style of availableStyles) {
						const sku = `${prod.name.substring(0, 3).toUpperCase()}-${color.substring(0, 3).toUpperCase()}-${size.substring(0, 1).toUpperCase()}-${style.substring(0, 1).toUpperCase()}`;

						const priceDiff = size === 'X-Large' ? 2.00 : 0;

						const isOutOfStock = Math.random() < 0.15;
						const stock = isOutOfStock ? 0 : Math.floor(Math.random() * 200) + 10;

						const sales = Math.floor(Math.random() * 5000);


						variants.push({
							product_id: prod.id,
							sku: sku,
							price: prod.base_price + priceDiff,
							stock: stock,
							sales: sales,
							attrs: { "Color": color, "Size": size, "Neck Style": style }
						});
					}
				}
			}
			return variants;
		};

		const productVariants = [];

		productVariants.push(...generateVariants(products[0], colors, styles));

		productVariants.push(...generateVariants(products[1], ["Black", "White", "Gray", "Navy"], ["V-Neck"]));

		productVariants.push(...generateVariants(products[2], ["Black", "Blue", "Red", "Neon Green"], ["Round"]));

		productVariants.push(...generateVariants(products[3], ["Black", "Gray", "Brown", "Olive"], ["Round"]));

		productVariants.push(...generateVariants(products[4], ["Black", "White", "Navy", "Burgundy"], ["Round"]));

		const generateElectronics = (prod: any, colors: string[], storages: string[], rams: string[]) => {
			const variants: any[] = [];
			for (const color of colors) {
				for (const storage of storages) {
					for (const ram of rams) {
						const sku = `${prod.name.substring(0, 3).toUpperCase()}-${color.substring(0, 3).toUpperCase()}-${storage.replace('GB','').replace('TB','T')}`;

						let priceDiff = 0;
						if (storage === '256GB') priceDiff = 100;
						if (storage === '512GB') priceDiff = 200;
						if (storage === '1TB') priceDiff = 400;

						const isOutOfStock = Math.random() < 0.15;
						const stock = isOutOfStock ? 0 : Math.floor(Math.random() * 50) + 5;

						const sales = Math.floor(Math.random() * 1000);


						variants.push({
							product_id: prod.id,
							sku: sku,
							price: prod.base_price + priceDiff,
							stock: stock,
							sales: sales,
							attrs: { "Color": color, "Storage": storage, "Memory": ram }
						});
					}
				}
			}
			return variants;
		};

		productVariants.push(...generateElectronics(products[5], ["Black", "Silver", "Gold"], ["128GB", "256GB", "512GB"], ["8GB", "12GB"]));

		productVariants.push(...generateElectronics(products[6], ["Black", "Blue"], ["64GB", "128GB"], ["4GB", "6GB"]));

		for (const variant of productVariants) {
			let variantId;
			try {
				const insertRes = await pool.query(
					`INSERT INTO product_variants (product_id, sku, price, stock_quantity, sales_count)
                     VALUES ($1, $2, $3, $4, $5)
                     ON CONFLICT (sku) DO UPDATE SET stock_quantity = EXCLUDED.stock_quantity -- touch to return id if needed, or just select
                     RETURNING id`,
					[
						variant.product_id,
						variant.sku,
						variant.price,
						variant.stock,
						variant.sales,
					]
				);
				variantId = insertRes.rows[0].id;
			} catch (e) {
				const selectRes = await pool.query("SELECT id FROM product_variants WHERE sku = $1", [variant.sku]);
				if (selectRes.rows.length > 0) variantId = selectRes.rows[0].id;
			}

			if (variantId) {
				for (const [attrName, attrValue] of Object.entries(variant.attrs)) {
					const attrDefResult = await pool.query(
						"SELECT id FROM attribute_definitions WHERE name = $1",
						[attrName]
					);

					if (attrDefResult.rows.length > 0) {
						await pool.query(
							`INSERT INTO variant_attributes (variant_id, attribute_definition_id, value)
                             VALUES ($1, $2, $3)
                             ON CONFLICT (variant_id, attribute_definition_id) DO NOTHING`,
							[variantId, attrDefResult.rows[0].id, attrValue]
						);
					}
				}
				variantCount++;
			}
		}

		console.log(
			`✓ Inserted/Verified ${variantCount} product variants with attributes`
		);
		console.log("\n✓ Seed completed successfully!");
		console.log(
			"\nNote: Data will be automatically synced to Elasticsearch via Debezium CDC"
		);
		console.log(
			'Wait a few seconds, then try: curl "http://localhost:3000/api/v1/products/search"'
		);
	} catch (error) {
		console.error("Seed failed:", error);
		throw error;
	} finally {
		await pool.end();
	}
}

seed();
