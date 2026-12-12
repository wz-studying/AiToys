-- +goose Up
-- 基线：由 GORM 实体生成的全部业务表。
-- 本迁移只建表与索引，不含触发器与汇总函数（见 00002）。

-- users
CREATE TABLE IF NOT EXISTS "users" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "username" varchar(50) NOT NULL,
    "email" varchar(100),
    "password" varchar(255) NOT NULL,
    "nickname" varchar(50),
    "avatar" varchar(255),
    "phone" varchar(20),
    "email_verified" bigint DEFAULT 0,
    "status" bigint NOT NULL DEFAULT 1,
    "login_attempts" bigint DEFAULT 0,
    "lock_until" timestamptz,
    "last_login_at" timestamptz,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- child_info
CREATE TABLE IF NOT EXISTS "child_info" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "user_id" bigint NOT NULL,
    "child_name" varchar(30) NOT NULL,
    "birth_date" timestamptz,
    "gender" bigint,
    "avatar" varchar(255),
    "personality" text,
    "preferred_voice" bigint DEFAULT 1,
    "wake_word" varchar(20) DEFAULT '小伴小伴',
    "emotion_alert_enabled" boolean DEFAULT true,
    "status" bigint NOT NULL DEFAULT 1,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- devices
CREATE TABLE IF NOT EXISTS "devices" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "device_sn" varchar(64) NOT NULL,
    "user_id" bigint,
    "child_id" bigint,
    "device_name" varchar(50) DEFAULT '小玩偶',
    "device_type" varchar(20) DEFAULT 'plush_toy',
    "firmware_version" varchar(20),
    "ai_persona" text NOT NULL DEFAULT '你是温柔可爱的陪伴玩偶，用简单易懂的儿童语气对话，引导孩子自律好习惯',
    "config_version" varchar(20),
    "config_apply_at" timestamptz,
    "is_online" bigint DEFAULT 0,
    "last_online_at" timestamptz,
    "battery" bigint,
    "status" bigint NOT NULL DEFAULT 1,
    "current_mode" bigint DEFAULT 1,
    "night_mode_start" time DEFAULT '20:00:00',
    "night_mode_end" time DEFAULT '22:00:00',
    "auto_mode_switch" boolean DEFAULT true,
    "vision_enable" bigint NOT NULL DEFAULT 1,
    "vision_remind_hunch" bigint NOT NULL DEFAULT 1,
    "vision_remind_low_head" bigint NOT NULL DEFAULT 1,
    "vision_remind_lie_phone" bigint NOT NULL DEFAULT 1,
    "vision_duration_threshold" bigint NOT NULL DEFAULT 120,
    "activated_at" timestamptz,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS "idx_devices_sn_unique" ON "devices" ("device_sn");

-- chat_session
CREATE TABLE IF NOT EXISTS "chat_session" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "device_id" bigint NOT NULL,
    "child_id" bigint NOT NULL,
    "title" varchar(100),
    "model_name" varchar(50),
    "prompt_version" varchar(20),
    "ended_at" timestamptz,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- chat_message
CREATE TABLE IF NOT EXISTS "chat_message" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "session_id" bigint NOT NULL,
    "role" varchar(20) NOT NULL,
    "content" text NOT NULL,
    "audio_url" varchar(255),
    "audio_duration" bigint,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- habit_task
CREATE TABLE IF NOT EXISTS "habit_task" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "child_id" bigint NOT NULL,
    "task_name" varchar(50) NOT NULL,
    "task_desc" text,
    "remind_time" time,
    "repeat_type" bigint DEFAULT 1,
    "repeat_days" integer[] NOT NULL,
    "reward_points" bigint DEFAULT 10,
    "sort_order" bigint DEFAULT 0,
    "icon" varchar(10) DEFAULT '⭐',
    "game_mode" varchar(20) DEFAULT 'countdown',
    "encourage_phrase" varchar(100),
    "daily_target" bigint DEFAULT 1,
    "status" bigint NOT NULL DEFAULT 1,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- habit_record
CREATE TABLE IF NOT EXISTS "habit_record" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "task_id" bigint NOT NULL,
    "complete_date" timestamptz NOT NULL,
    "is_finish" boolean DEFAULT false,
    "finish_time" timestamptz,
    "device_id" bigint,
    "is_reminded" boolean DEFAULT false,
    "reminded_at" timestamptz,
    "reward_phrase" varchar(100),
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- child_points
CREATE TABLE IF NOT EXISTS "child_points" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "child_id" bigint NOT NULL,
    "total_points" bigint DEFAULT 0,
    "used_points" bigint DEFAULT 0,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);
CREATE UNIQUE INDEX IF NOT EXISTS "uk_child_points_child_id" ON "child_points" ("child_id");

-- points_transaction
CREATE TABLE IF NOT EXISTS "points_transaction" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "child_id" bigint NOT NULL,
    "amount" bigint NOT NULL,
    "type" varchar(20) NOT NULL,
    "ref_id" bigint,
    "remark" text,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- device_bind_history
CREATE TABLE IF NOT EXISTS "device_bind_history" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "device_id" bigint NOT NULL,
    "user_id" bigint,
    "child_id" bigint,
    "bind_type" varchar(20) NOT NULL,
    "bind_time" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unbind_time" timestamptz,
    "remark" text,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- child_posture_record
CREATE TABLE IF NOT EXISTS "child_posture_record" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "device_id" bigint NOT NULL,
    "child_id" bigint NOT NULL,
    "behavior_type" bigint NOT NULL,
    "start_time" timestamptz NOT NULL,
    "end_time" timestamptz,
    "duration_second" bigint DEFAULT 0,
    "remind_count" bigint DEFAULT 0,
    "remind_content" text,
    "is_corrected" boolean DEFAULT false,
    "status" bigint NOT NULL DEFAULT 1,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- device_config_version
CREATE TABLE IF NOT EXISTS "device_config_version" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "version" varchar(20) NOT NULL,
    "config_name" varchar(50) NOT NULL DEFAULT 'default',
    "ai_persona" text NOT NULL,
    "vision_settings" jsonb,
    "conversation_settings" jsonb,
    "is_active" bigint DEFAULT 1,
    "priority" bigint DEFAULT 0,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- child_alert
CREATE TABLE IF NOT EXISTS "child_alert" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "child_id" bigint NOT NULL,
    "device_id" bigint NOT NULL,
    "alert_type" varchar(30) NOT NULL,
    "alert_level" bigint NOT NULL DEFAULT 1,
    "alert_title" varchar(100) NOT NULL,
    "alert_content" text NOT NULL,
    "alert_data" jsonb,
    "is_read" boolean DEFAULT false,
    "read_at" timestamptz,
    "is_handled" boolean DEFAULT false,
    "handled_at" timestamptz,
    "handled_by" bigint,
    "handle_remark" text,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- data_retention_policy
CREATE TABLE IF NOT EXISTS "data_retention_policy" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "table_name" varchar(50) NOT NULL,
    "table_display_name" varchar(100) NOT NULL,
    "retention_days" bigint NOT NULL DEFAULT 365,
    "archive_enabled" boolean DEFAULT false,
    "auto_clean_enabled" boolean DEFAULT false,
    "clean_batch_size" bigint DEFAULT 1000,
    "clean_cron" varchar(50),
    "last_clean_at" text,
    "last_archive_at" text,
    "clean_condition" text,
    "archive_table_name" varchar(50),
    "status" bigint DEFAULT 1,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" bigint,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- child_daily_stats
CREATE TABLE IF NOT EXISTS "child_daily_stats" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "child_id" bigint NOT NULL,
    "stat_date" timestamptz NOT NULL,
    "habit_done" bigint DEFAULT 0,
    "habit_total" bigint DEFAULT 0,
    "points_earned" bigint DEFAULT 0,
    "points_used" bigint DEFAULT 0,
    "message_count" bigint DEFAULT 0,
    "posture_count" bigint DEFAULT 0,
    "posture_correct" bigint DEFAULT 0,
    "online_duration" bigint DEFAULT 0,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" timestamptz
);
-- 汇总函数按 (child_id, stat_date) 幂等更新，需要唯一索引支撑
CREATE UNIQUE INDEX IF NOT EXISTS "uk_child_daily_stats_child_date" ON "child_daily_stats" ("child_id", "stat_date");
CREATE INDEX IF NOT EXISTS "idx_child_daily_stats_date" ON "child_daily_stats" ("stat_date") WHERE "deleted_at" IS NULL;

-- achievement
CREATE TABLE IF NOT EXISTS "achievement" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "name" varchar(50) NOT NULL,
    "icon" varchar(50) NOT NULL,
    "description" varchar(100),
    "unlock_condition" jsonb NOT NULL,
    "badge_color" varchar(10) DEFAULT '#FFD700',
    "unlock_audio_url" varchar(255),
    "is_hidden" boolean DEFAULT false,
    "sort_order" bigint DEFAULT 0,
    "status" bigint DEFAULT 1,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- user_achievement
CREATE TABLE IF NOT EXISTS "user_achievement" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "child_id" bigint NOT NULL,
    "achievement_id" bigint NOT NULL,
    "unlock_date" timestamptz NOT NULL,
    "unlock_progress" jsonb,
    "is_viewed" boolean DEFAULT false,
    "viewed_at" timestamptz,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" timestamptz
);

-- agreements
CREATE TABLE IF NOT EXISTS "agreements" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "type" varchar(20) NOT NULL,
    "version" varchar(20) NOT NULL,
    "title" varchar(100) NOT NULL,
    "content" text NOT NULL,
    "effective_at" timestamptz NOT NULL,
    "is_active" boolean NOT NULL DEFAULT true,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- emotion_log
CREATE TABLE IF NOT EXISTS "emotion_log" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "child_id" bigint NOT NULL,
    "device_id" bigint NOT NULL,
    "log_date" timestamptz NOT NULL,
    "log_time" time NOT NULL,
    "emotion_type" bigint NOT NULL,
    "emotion_color" varchar(20),
    "event_text" text,
    "event_audio_url" varchar(255),
    "audio_duration" bigint,
    "keyword_extracted" jsonb,
    "sentiment_score" decimal(3,2),
    "ai_response_text" text,
    "ai_response_audio_url" varchar(255),
    "has_alert" boolean DEFAULT false,
    "parent_viewed" boolean DEFAULT false,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- emotion_analysis
CREATE TABLE IF NOT EXISTS "emotion_analysis" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "child_id" bigint NOT NULL,
    "analysis_date" timestamptz NOT NULL,
    "emotion_sequence" jsonb,
    "dominant_emotion" bigint,
    "emotion_stability" decimal(3,2),
    "positive_ratio" decimal(3,2),
    "negative_ratio" decimal(3,2),
    "top_keywords" jsonb,
    "habit_correlation" jsonb,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);

-- feedback
CREATE TABLE IF NOT EXISTS "feedback" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "user_id" bigint,
    "type" varchar(20) NOT NULL DEFAULT 'other',
    "content" text NOT NULL,
    "contact" varchar(100),
    "source" varchar(20) NOT NULL DEFAULT 'app',
    "client_ip" varchar(64),
    "user_agent" varchar(255),
    "device_sn" varchar(64),
    "app_version" varchar(20),
    "status" bigint NOT NULL DEFAULT 1,
    "remark" text,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deleted_at" timestamptz
);
CREATE INDEX IF NOT EXISTS "idx_feedback_user_id" ON "feedback" ("user_id");

-- encouragement_phrase
CREATE TABLE IF NOT EXISTS "encouragement_phrase" (
    "id" bigserial NOT NULL PRIMARY KEY,
    "phrase" varchar(100) NOT NULL,
    "category" varchar(20) NOT NULL,
    "emotion_type" bigint,
    "is_voice_only" boolean DEFAULT false,
    "audio_url" varchar(255),
    "weight" bigint DEFAULT 1,
    "status" bigint DEFAULT 1,
    "ext_data" jsonb,
    "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_by" bigint,
    "deleted_at" timestamptz
);



-- +goose Down
-- 基线不可回滚
