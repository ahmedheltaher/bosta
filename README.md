
# Product Catalog Service

This repository contains the implementation of the **Product Catalog Service**, designed as part of the Bosta Senior Backend Technical Assessment. It provides a scalable, high-performance search engine for an e-commerce platform using **Node.js**, **PostgreSQL**, **Elasticsearch**, and **Kafka**.

**[DESIGN.md](./DESIGN.md)** - Complete system design document with architecture and Q&A



## Architecture Overview

The services uses a **CQRS-inspired** pattern (Command Query Responsibility Segregation) with **Clean Architecture**:
*   **Write Side**: PostgreSQL (Source of Truth).
*   **Read/Search Side**: Elasticsearch (Optimization for high-volume search).
*   **Synchronization**: Near Real-Time sync via Debezium (CDC) and Kafka.

For a deep dive into the architecture, database schema, and design decisions, please read the **[System Design Document](./DESIGN.md)**.

### Visual Overview

**System Architecture**:
![Architecture](./system_architecture.svg)

**Database Schema**:
![DB Schema](./db_schema.svg)

*Note: See [DESIGN.md](./DESIGN.md) for detailed explanations of all components.*


---

## Getting Started

### Prerequisites
*   **Docker** & **Docker Compose** (Latest versions recommended)
*   **Node.js** 18+ and **npm** (for running seed scripts locally)

### Quick Start Guide

Follow these steps to get the Product Catalog Service up and running:

#### 1. **Start All Services**
Start the entire infrastructure stack (PostgreSQL, Elasticsearch, Kafka, Zookeeper, Debezium Connect, and the API):
```bash
docker-compose up -d
```
*This command starts all required services in detached mode.*

#### 2. **Wait for Services to Initialize**
Give the services a moment to fully start (approximately 30-60 seconds). You can monitor the logs:
```bash
docker-compose logs -f app
```
Press `Ctrl+C` to exit log view.

#### 3. **Setup CDC Pipeline**
Configure the Debezium Change Data Capture connector to sync PostgreSQL changes to Elasticsearch:
```bash
bash scripts/quickstart.sh
```
*This script waits for Debezium Connect to be ready and creates the PostgreSQL CDC connector. It will automatically retry if services aren't ready yet.*

#### 4. **Seed Sample Data** (Recommended)
Populate the database with sample data including:
```bash
npm run seed
```

**Note**: The seed script runs **outside** of Docker on your host machine. Make sure you have Node.js 18+ installed and run `npm install` first if you haven't already.

#### 5. **Verify the Setup**
Wait a few seconds for the CDC pipeline to sync data to Elasticsearch, then test the search API:
```bash
# Basic search
curl "http://localhost:3000/api/v1/products/search"

# Search with query
curl "http://localhost:3000/api/v1/products/search?q=shirt"

# Search with filters
curl "http://localhost:3000/api/v1/products/search?q=shirt&attributes[Color]=Black&in_stock=true"
```

### Database Schema Setup

The database schema is automatically created when the `app` service starts via migrations defined in the application. The schema includes:
- **categories** - Hierarchical product categories
- **suppliers** - Product suppliers/vendors
- **products** - Product master data
- **product_variants** - Specific SKU variants with pricing and inventory
- **attribute_definitions** - Valid attributes per category
- **variant_attributes** - Actual attribute values for each variant

See the [Database Schema Diagram](./db_schema.svg) for visual reference.

### Troubleshooting

**Services not starting?**
```bash
docker-compose down -v  # Remove all containers and volumes
docker-compose up -d    # Start fresh
```

**Debezium connector fails?**
Wait a bit longer and re-run `bash scripts/quickstart.sh`. Debezium Connect can take 30-60 seconds to fully initialize.

**No search results?**
Ensure you've run the seed script (`npm run seed`) and waited a few seconds for CDC sync to complete.

---

## API Documentation

### Search API (Implemented)

The core requirement of the assessment.

#### **Search Products**
`GET /api/v1/products/search`

Retrieves products based on free text search, attribute filters, availability, and category.
*   **Sorting**:
    *   If **Query (`q`)** is provided: Sorts by **Relevance** > **Sales Count**.
    *   If **No Query**: Sorts by **Sales Count** (Best-selling) > **Relevance**.

**Parameters**:

| Name | Type | Description | Example |
| :--- | :--- | :--- | :--- |
| `q` | `string` | Free text search query | `shirt` |
| `category` | `string` | Category slug filter | `electronics` or `smartphones` |
| `attributes` | `object` | Key-value attribute filters | `attributes[Color]=Red` |
| `in_stock` | `boolean` | Filter by stock status | `true` (In stock), `false` (Out of stock) |
| `min_price` | `number` | Minimum price filter | `100` |
| `max_price` | `number` | Maximum price filter | `500` |
| `page` | `number` | Page number (default: 1) | `1` |
| `limit` | `number` | Items per page (default: 10) | `20` |

**Example Request**:
```bash
curl "http://localhost:3000/api/v1/products/search?q=shirt&attributes[color]=black&in_stock=true"
```

**Example Response**:
```json
{
  "success": true,
  "data": {
    "results": [
      {
        "product_id": "uuid...",
        "name": "Classic Cotton T-Shirt",
        "price": 29.99,
        "attributes": [
          {"name": "Color", "value": "Black"}
        ],
        "score": 4.5
      }
    ],
    "pagination": {
      "total": 50,
      "page": 1,
      "pages": 5
    }
  }
}
```

---

### Management APIs (Designed / Not Implemented)

These endpoints represent the standard CRUD operations required for a full Product Catalog service as per the design document.

#### **Create Product**
`POST /api/v1/products`
Create a new product with basic details.
*   **Body**: `{ name, description, category_id, supplier_id, base_price }`

#### **Add Variant**
`POST /api/v1/products/:id/variants`
Add a specific SKU variant to a product.
*   **Body**: `{ sku, price, stock_quantity, attributes: { Color: "Red", Size: "M" } }`

#### **Get Product Details**
`GET /api/v1/products/:id`
Retrieve full product details including all variants.

#### **Update Product**
`PUT /api/v1/products/:id`
Update product metadata.

#### **Update Stock**
`PATCH /api/v1/products/variants/:sku/stock`
Update inventory count for a specific SKU.

---

## Testing

To run the integration tests:
```bash
npm run test
```

## Answers to Assessment Questions

See [DESIGN.md](./DESIGN.md#6-assessment-questions) for detailed answers to:
1.  Ranking by "Most Viewed" / "Best Reviewed"?
2.  Linking relevant products?
3.  Securing the service?
4.  Server Hardware (RAM vs CPU)?
