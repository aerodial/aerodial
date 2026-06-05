#!/bin/bash
set -e

psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" <<-EOSQL
    CREATE DATABASE homer_config;
    CREATE DATABASE homer_data;
    GRANT ALL PRIVILEGES ON DATABASE homer_config TO "$POSTGRES_USER";
    GRANT ALL PRIVILEGES ON DATABASE homer_data TO "$POSTGRES_USER";
EOSQL
