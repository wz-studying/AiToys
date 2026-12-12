-- +goose Up
-- 令牌吊销表：多实例共享 JWT 黑名单，进程重启不丢失
CREATE TABLE IF NOT EXISTS "token_revocation" (
    "token_id" varchar(64) NOT NULL PRIMARY KEY,
    "expires_at" timestamptz NOT NULL,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 过期条目清理按 expires_at 扫描
CREATE INDEX IF NOT EXISTS "idx_token_revocation_expires" ON "token_revocation" ("expires_at");

-- +goose Down
DROP TABLE IF EXISTS "token_revocation";
