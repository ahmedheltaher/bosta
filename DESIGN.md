
# Product Catalog Service - System Design

**Author**: Ahmed  
**Date**: December 2025  
**Status**: Implemented  

---

## Table of Contents
1. [Executive Summary](#1-executive-summary)
2. [Requirements Analysis](#2-requirements-analysis)
3. [High-Level Architecture](#3-high-level-architecture)
4. [Database Design](#4-database-design)
5. [Deployment & Infrastructure](#5-deployment--infrastructure)
6. [Sample Data and Testing](#6-sample-data-and-testing)
7. [Assessment Questions](#7-assessment-questions)
8. [Assumptions](#8-assumptions)

---

## Deliverables Checklist

This implementation addresses all requirements from the original assessment:

### Required Deliverables
- **Complete System Design Document** - This document (DESIGN.md)
- **Database Design** - Section 4 below + [Schema Diagram](./db_schema.svg)
- **Infrastructure Design** - Section 5 below + [docker-compose.yml](./docker-compose.yml)
- **Search REST API Implementation** - Fully functional at `/api/v1/products/search`
  - Free text search
  - Attribute-based filtering
  - Best-selling product ranking
  - Category filtering
  - Stock availability filtering
- **Dockerized Solution** - Complete with `docker-compose up`
- **Setup Scripts** - `scripts/quickstart.sh` for CDC setup, `npm run seed` for data
- **Schema Diagram** - [db_schema.svg](./db_schema.svg)
- **Answers to Questions** - Section 7 below

### Technical Requirements Met
- **Node.js** - Implementation using Node.js 18 with TypeScript
- **Database** - PostgreSQL (SQL) + Elasticsearch (NoSQL/Search Engine)
- **Error Handling** - Comprehensive error handling with meaningful responses
- **Product Variants** - Full support for product variants with attributes
- **Categories** - Hierarchical category structure
- **Suppliers** - Products linked to suppliers
- **Scale Requirements** - Designed for 50M products, 10M MAU

---

## 1. Executive Summary
This document details the system design for a scalable Product Catalog microservice responsible for storing and searching over **50 million products**. The system is designed to handle high-read throughput (**10M Monthly Active Users**) while providing Near Real-Time (NRT) updates from the write-model.

## 2. Requirements Analysis

### Functional Requirements
*   **Product Management**: Support products with multiple variants (e.g., T-Shirt with different colors/sizes).
*   **Search**: Full-text search and attribute-based filtering (Category, Price, Custom Attributes).
*   **Ranking**: Rank results by relevance (text match) and sales performance (best-selling).
*   **Categorization**: Hierarchical category structure (Fashion -> T-Shirts).
*   **Suppliers**: Link products to suppliers.

### Non-Functional Requirements
*   **Scalability**: Support 50M products.
*   **Performance**: Low latency search (< 100ms p95).
*   **Availability**: High availability for read operations.
*   **Consistency**: Eventual consistency is acceptable for search/read models.

---

## 3. High-Level Architecture

The system adopts a **Command Query Responsibility Segregation (CQRS)** pattern to separate heavy write logic from high-performance read logic.

![Architecture](./system_architecture.svg)


### Components
1.  **Product Service (Node.js)**:
    *   **API Layer**: Exposes REST endpoints.
    *   **Domain Layer**: Handles business logic.
    *   **Infrastructure**: Repositories for SQL and Elasticsearch.
2.  **PostgreSQL (Write Store)**:
    *   Relational Source of Truth.
    *   Ensures ACID properties for inventory and product management.
    *   Configured with **logical replication** enabled for CDC.
3.  **Elasticsearch (Read Store)**:
    *   Inverted Index for high-performance search.
    *   Denormalized data structure optimized for filtering and sorting.
    *   Mapping configured for full-text search on `name` and `description`.
4.  **CDC Pipeline (Debezium + Kafka)**:
    *   **Debezium Connect**: Captures row-level changes in PostgreSQL using logical replication slots.
    *   **Kafka**: Message broker for reliable event streaming.
    *   **Sync Service**: Consumes Kafka events and updates Elasticsearch indices.
    *   Decouples the write path from the read path, ensuring reliability and zero-data-loss syncing.
    *   **Setup**: Automated via `scripts/quickstart.sh` which configures the PostgreSQL connector.

#### CDC Pipeline Details

The Change Data Capture pipeline is a critical component that maintains eventual consistency between PostgreSQL and Elasticsearch:

1. **PostgreSQL Configuration**:
   - `wal_level = logical` - Enables logical replication
   - `max_replication_slots = 10` - Allows Debezium to create replication slots
   - Publication named `dbz_publication` for tracked tables

2. **Debezium Connector**:
   - Monitors tables: `products`, `product_variants`, `variant_attributes`, `suppliers`, `categories`
   - Uses `pgoutput` plugin (native PostgreSQL logical replication)
   - Publishes changes to Kafka topics with prefix `postgres`
   - Configured via REST API (see `scripts/quickstart.sh`)

3. **Data Synchronization**:
   - Application consumes Kafka events in real-time
   - Transforms relational data into denormalized Elasticsearch documents
   - Handles create, update, and delete operations
   - Typically syncs within 1-2 seconds (near real-time)

---

## 4. Database Design

### 4.1. Relational Schema (PostgreSQL)

Normalized schema to efficient storage and integrity.

*   **`categories`**
    *   `id` (UUID, PK)
    *   `parent_id` (UUID, FK) - Adjacency List for hierarchy.
    *   `name`, `slug`
*   **`suppliers`**
    *   `id` (UUID, PK)
    *   `name`, `email`
*   **`products`**
    *   `id` (UUID, PK)
    *   `category_id` (UUID, FK)
    *   `supplier_id` (UUID, FK)
    *   `name`, `description`
*   **`product_variants`**
    *   `id` (UUID, PK)
    *   `product_id` (UUID, FK)
    *   `sku` (Unique)
    *   `price`, `stock_quantity`
    *   `sales_count` (Aggregated periodically or incremented)
*   **`attribute_definitions`**
    *   `id`, `name`, `category_id` (Defines valid attributes for a category)
*   **`variant_attributes`**
    *   `variant_id`, `attribute_definition_id`, `value`

#### Database Schema Diagram

![Database Schema](./db_schema.svg)

**Key Design Decisions:**
- **UUIDs**: Used for all primary keys to enable distributed ID generation
- **Hierarchical Categories**: Self-referencing `parent_id` for unlimited nesting
- **EAV Pattern**: `attribute_definitions` + `variant_attributes` for flexible product attributes
- **Soft Deletes**: `is_active` flags instead of hard deletes for audit trails
- **Denormalization**: `sales_count` cached on variants for search performance
- **Indexes**: Strategic indexes on foreign keys and frequently queried fields


### 4.2. Search Schema (Elasticsearch)

Denormalized Document model. We flatten the relation to avoid costly joins at query time. We choose a **Nested Object** approach for attributes to allow accurate filtering (e.g., ensuring "Color=Red" AND "Size=Small" match the *same* variant, though for this specific simple requirement, a flattened list often suffices. The implementation uses a simplified structure for performance).

**Index**: `products`

```json
{
  "product_id": "uuid",
  "name": "Classic T-Shirt",
  "description": "...",
  "category": { "id": "...", "slug": "fashion" },
  "supplier": { "id": "...", "name": "Supplier A" },
  "price": 29.99,
  "stock_quantity": 100,
  "sales_count": 500,
  "attributes": [
    { "name": "Color", "value": "Red" },
    { "name": "Size", "value": "M" }
  ],
  "images": {
    "primary_url": "https://cdn.example.com/shirt-red.jpg",
    "all_urls": ["url1", "url2"]
  },
  "average_rating": 4.5,
  "review_count": 120,
  "tags": ["summer", "casual", "bestseller"]
}
```

### 4.3. Catalog Enhancement Tables

For a complete product catalog beyond search:
- **`product_images`**: Product/variant images with display order and primary flag
- **`product_reviews`**: Customer reviews with ratings (1-5 stars)
- **`review_votes`**: Helpful/not helpful votes on reviews
- **`product_tags`**: Flexible tagging for categorization
- **`stock_movements`**: Audit trail for all inventory changes
- **`price_history`**: Track pricing changes over time
- **`product_ratings_summary`**: Materialized view for performance

These tables support:
- Rich product detail pages
- Customer review features
- Inventory audit/compliance
- Price tracking and analytics
- Flexible product discovery (tags)

---

## 5. Deployment & Infrastructure

### 5.1. Containerization
The solution is fully Dockerized using `docker-compose` for easy replication of the production environment locally.

*   **App Service**: Node.js 18-alpine image.
*   **Postgres**: Standard 15.x image.
*   **Elasticsearch**: 8.11.0 (Single node for assessment, Cluster for prod).
*   **Kafka/Zookeeper**: Bitnami images for reliable messaging.

### 5.2. Scaling Strategy
*   **App API**: Stateless. Scale horizontally behind a Load Balancer (Nginx/ALB).
*   **Elasticsearch**:
    *   **Sharding**: With 50M products, assume ~1KB per doc = 50GB data. 2-3 Primary Shards are sufficient.
    *   **Replication**: At least 1 Replica per shard for High Availability.
    *   **Nodes**: 3 Data Nodes recommended for generic redundancy.

---

## 6. Sample Data and Testing

### 6.1. Seed Script

The repository includes a comprehensive seed script (`scripts/seed-data.ts`) that populates the database with realistic sample data:

**Data Included**:
- **4 Categories**: 
  - Fashion (with T-Shirts subcategory)
  - Electronics (with Smartphones subcategory)
- **2 Suppliers**: Supplier A and Supplier B
- **7 Products**:
  - 5 Fashion items (T-Shirts with different styles)
  - 2 Electronics items (Smartphones)
- **100+ Product Variants**:
  - Various combinations of colors, sizes, neck styles
  - Storage and memory configurations for electronics
  - Randomized stock levels (15% out of stock)
  - Randomized sales counts for testing ranking

**Usage**:
```bash
npm run seed
```

The seed script automatically handles:
- Idempotent inserts (can be run multiple times safely)
- Attribute definitions specific to each category
- Variant attribute associations
- Realistic pricing variations (e.g., extra charge for X-Large sizes)

**Data Flow**:
1. Seed script inserts data into PostgreSQL
2. Debezium captures changes via CDC
3. Changes are published to Kafka
4. Application consumes Kafka events
5. Elasticsearch indices are automatically updated
6. Search API becomes immediately queryable

### 6.2. Testing the Implementation

After running the seed script, you can test various search scenarios:

```bash
# All products (sorted by sales_count - best-selling)
curl "http://localhost:3000/api/v1/products/search"

# Text search (sorted by relevance then sales_count)
curl "http://localhost:3000/api/v1/products/search?q=shirt"

# Category filter
curl "http://localhost:3000/api/v1/products/search?category=t-shirts"

# Attribute filtering
curl "http://localhost:3000/api/v1/products/search?attributes[Color]=Black&attributes[Size]=Large"

# Stock availability filter
curl "http://localhost:3000/api/v1/products/search?in_stock=true"

# Price range
curl "http://localhost:3000/api/v1/products/search?min_price=100&max_price=500"

# Combined filters
curl "http://localhost:3000/api/v1/products/search?q=phone&category=smartphones&min_price=100&max_price=500&in_stock=true"

# Pagination
curl "http://localhost:3000/api/v1/products/search?page=2&limit=20"
```

---

## 7. Assessment Questions

### Q1: What would you change if ranking was based on "most viewed" or "best reviewed"?
**Answer**:
This introduces high-velocity discrete events (Views) and user-generated content (Reviews).
1.  **Schema Change**: Add `view_count` and `rating_avg` fields to the ES Index.
2.  **Write Path (Views)**: Views happen too fast for direct SQL writes.
    *   **Ingestion**: API -> Kafka Topic `product-views`.
    *   **Aggregation**: Use Flink or Kafka Streams to tumble-window counts (e.g., every 5 mins).
    *   **Update**: Worker batch-updates Elasticsearch `view_count` using scripts (`ctx._source.view_count += params.count`).
3.  **Read Path**: Change the sort clause in the ES query to `sort: [{ "view_count": "desc" }]`.

### Q2: How would you link relevant products together (e.g., Supplier A Red T-Shirt & Supplier B Red T-Shirt)?
**Answer**:
This requires **Semantic Analysis** or **Attribute Matching**.
1.  **Strict Attribute Matching**: Since we have valid data in `attributes` (Color: Red, Style: V-Neck), we can execute a `MoreLikeThis` query in Elasticsearch boosting matches on these specific nested fields.
2.  **Vector Search (AI)**:
    *   Generate Vector Embeddings for product titles/descriptions using an LLM (OpenAI/BERT).
    *   Store `dense_vector` in Elasticsearch.
    *   Perform k-Nearest Neighbor (kNN) search to find conceptually similar items ("Crimson Tee" matches "Red T-Shirt") even if words differ.

### Q3: How to secure the service?
**Answer**:
1.  **Network Isolation**: DB and Elasticsearch should run in private subnets, inaccessible from the public internet. Only the API Gateway/Service exposes port 443/80.
2.  **Authentication**: Use standardized **OAuth2 / OIDC** (e.g., Auth0, Cognito) for user identity. Pass JWTs to the service.
3.  **Authorization**: Role-Based Access Control (RBAC). Suppliers can only edit their *own* products (checked via `supplier_id` in JWT vs Product Owner).
4.  **Rate Limiting**: Protect the expensive Search API using Token Bucket limiters (e.g., Redis-based) to prevent scraping/DDoS.

### Q4: Server Hardware: RAM vs CPU Optimization?
**Answer**:
**Verdict: Memory Optimized (RAM) is priority.**

*   **Elasticsearch (Search Engine)**: It relies heavily on the OS Page Cache (Filesystem Cache) to keep Lucene index segments in memory. If the index fits in RAM, search is millisecond-fast. If it swaps to disk, it is slow. Complex sorting/aggregations also use Heap memory.
    *   *Recommendation*: AWS **r6g** (Memory Optimized) instances.
*   **Node.js (API)**: Event-loop based, generally I/O bound. Standard general-purpose (m6g/t3) is usually sufficient unless doing heavy image processing or crypto.

---

## 8. Assumptions
*   **Currency**: Single supported currency (USD) for simplicity.
*   **Language**: English only content for initial launch.
*   **Stock Latency**: Low-latency (secs) event consistency for search results is acceptable. checkout validation will handle strict checks.
