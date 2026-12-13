-- +goose Up
-- Token 钱包：一个用户一条总账
CREATE TABLE IF NOT EXISTS "token_wallet" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "user_id" bigint NOT NULL,
    "balance" bigint NOT NULL DEFAULT 0,
    "total_recharged" bigint NOT NULL DEFAULT 0,
    "total_spent" bigint NOT NULL DEFAULT 0,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS "uk_token_wallet_user_id"
    ON "token_wallet" ("user_id") WHERE "deleted_at" IS NULL;

-- 充值订单：支付回调后置为 paid 并给钱包加币
CREATE TABLE IF NOT EXISTS "recharge_order" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "order_no" varchar(40) NOT NULL,
    "user_id" bigint NOT NULL,
    "package_id" varchar(40) NOT NULL,
    "tokens" bigint NOT NULL,
    "amount_cents" bigint NOT NULL,
    "status" varchar(20) NOT NULL DEFAULT 'pending',
    "paid_at" timestamptz,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS "uk_recharge_order_no" ON "recharge_order" ("order_no");
CREATE INDEX IF NOT EXISTS "idx_recharge_order_user" ON "recharge_order" ("user_id");

-- +goose Down
DROP TABLE IF EXISTS "recharge_order";
DROP TABLE IF EXISTS "token_wallet";
