-- +goose Up
-- 令牌吊销改由 Redis 承担，删除 Postgres 黑名单表
DROP TABLE IF EXISTS "token_revocation";

-- +goose Down
CREATE TABLE IF NOT EXISTS "token_revocation" (
    "token_id" varchar(64) NOT NULL PRIMARY KEY,
    "expires_at" timestamptz NOT NULL,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);
