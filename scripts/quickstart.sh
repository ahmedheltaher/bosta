#!/bin/bash

# Script to setup Debezium CDC connector
# Run this after docker-compose up

set -e

echo "Waiting for Debezium Connect to be ready..."
max_wait=60
elapsed=0

until curl -s http://localhost:8083/ > /dev/null; do
  if [ $elapsed -ge $max_wait ]; then
    echo "Timeout waiting for Debezium Connect"
    exit 1
  fi
  echo "Waiting... ($elapsed/$max_wait seconds)"
  sleep 5
  elapsed=$((elapsed + 5))
done

echo "Debezium Connect is ready!"

# Create PostgreSQL connector
echo "Creating PostgreSQL CDC connector..."
curl -X POST http://localhost:8083/connectors \
  -H "Content-Type: application/json" \
  -d '{
    "name": "postgres-connector",
    "config": {
      "connector.class": "io.debezium.connector.postgresql.PostgresConnector",
      "database.hostname": "postgres",
      "database.port": "5432",
      "database.user": "postgres",
      "database.password": "postgres",
      "database.dbname": "product_catalog",
      "database.server.name": "postgres",
      "table.include.list": "public.products,public.product_variants,public.variant_attributes,public.suppliers,public.categories",
      "plugin.name": "pgoutput",
      "publication.name": "dbz_publication",
      "slot.name": "debezium_slot",
      "publication.autocreate.mode": "filtered",
      "topic.prefix": "postgres",
      "key.converter": "org.apache.kafka.connect.json.JsonConverter",
      "value.converter": "org.apache.kafka.connect.json.JsonConverter",
      "key.converter.schemas.enable": "false",
      "value.converter.schemas.enable": "false"
    }
  }'

echo ""
echo "Connector created successfully!"
echo ""
echo "Check connector status:"
echo "  curl http://localhost:8083/connectors/postgres-connector/status"
echo ""
echo "View connector config:"
echo "  curl http://localhost:8083/connectors/postgres-connector"
echo ""
echo "List all connectors:"
echo "  curl http://localhost:8083/connectors"