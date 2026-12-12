-- +goose Up
-- 触发器、汇总函数、视图、辅助函数与初始数据。
-- 表结构见 00001。
-- ==============================================
-- 扩展安装
-- ==============================================
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================
-- 公共函数
-- ==============================================

-- 自动更新 updated_at 字段
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION auto_update_modify_time()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

-- ==============================================
-- 性能优化：部分索引（高频查询优化）
-- ==============================================

-- 1. 预警未读查询 - 家长查看孩子未处理的预警（最高频）

-- 2. 在线设备查询 - 设备状态监控，只关心在线的设备

-- 3. 今日打卡任务查询 - 查看今天的打卡任务列表，只查启用的

-- 4. 待完成打卡记录 - 查看未完成的打卡

-- 5. 最近对话查询 - 查看最近的对话消息

-- ==============================================
-- 性能优化：统计汇总表
-- ==============================================

-- 儿童每日统计缓存表

-- ==============================================
-- 汇总函数
-- ==============================================

-- 汇总前一天的数据
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION aggregate_daily_stats(p_date DATE DEFAULT CURRENT_DATE - 1)
RETURNS INTEGER AS $$
DECLARE
    v_affected_rows INT;
BEGIN
    INSERT INTO child_daily_stats (
        child_id, stat_date, habit_done, habit_total,
        points_earned, points_used, message_count,
        posture_count, posture_correct, online_duration
    )
    SELECT 
        COALESCE(habit_stats.child_id, points_stats.child_id, 
                 msg_stats.child_id, posture_stats.child_id) as child_id,
        p_date as stat_date,
        COALESCE(habit_stats.habit_done, 0) as habit_done,
        COALESCE(habit_stats.habit_total, 0) as habit_total,
        COALESCE(points_stats.points_earned, 0) as points_earned,
        COALESCE(points_stats.points_used, 0) as points_used,
        COALESCE(msg_stats.message_count, 0) as message_count,
        COALESCE(posture_stats.posture_count, 0) as posture_count,
        COALESCE(posture_stats.posture_correct, 0) as posture_correct,
        0 as online_duration
    FROM
        -- 打卡统计
        (
            SELECT 
                ht.child_id,
                COUNT(DISTINCT CASE WHEN hr.is_finish THEN hr.id END) as habit_done,
                COUNT(DISTINCT hr.id) as habit_total
            FROM habit_task ht
            LEFT JOIN habit_record hr ON hr.task_id = ht.id 
                AND hr.complete_date = p_date
                AND hr.deleted_at IS NULL
            WHERE ht.deleted_at IS NULL AND ht.status = 1
            GROUP BY ht.child_id
        ) habit_stats
        FULL OUTER JOIN
        -- 积分统计
        (
            SELECT 
                child_id,
                SUM(CASE WHEN amount > 0 THEN amount ELSE 0 END) as points_earned,
                SUM(CASE WHEN amount < 0 THEN ABS(amount) ELSE 0 END) as points_used
            FROM points_transaction
            -- 范围条件可命中 created_at 索引，DATE() 包列会失效
            WHERE created_at >= p_date AND created_at < p_date + 1
                AND deleted_at IS NULL
            GROUP BY child_id
        ) points_stats ON points_stats.child_id = habit_stats.child_id
        FULL OUTER JOIN
        -- 对话统计
        (
            SELECT 
                cs.child_id,
                COUNT(cm.id) as message_count
            FROM chat_session cs
            JOIN chat_message cm ON cm.session_id = cs.id
            WHERE cm.created_at >= p_date AND cm.created_at < p_date + 1
                AND cm.deleted_at IS NULL
            GROUP BY cs.child_id
        ) msg_stats ON msg_stats.child_id = COALESCE(habit_stats.child_id, points_stats.child_id)
        FULL OUTER JOIN
        -- 姿态统计
        (
            SELECT 
                child_id,
                COUNT(*) as posture_count,
                SUM(CASE WHEN is_corrected THEN 1 ELSE 0 END) as posture_correct
            FROM child_posture_record
            WHERE created_at >= p_date AND created_at < p_date + 1
                AND status = 1
                AND deleted_at IS NULL
            GROUP BY child_id
        ) posture_stats ON posture_stats.child_id = COALESCE(
            habit_stats.child_id, points_stats.child_id, msg_stats.child_id
        )
    ON CONFLICT (child_id, stat_date) 
    DO UPDATE SET
        habit_done = EXCLUDED.habit_done,
        habit_total = EXCLUDED.habit_total,
        points_earned = EXCLUDED.points_earned,
        points_used = EXCLUDED.points_used,
        message_count = EXCLUDED.message_count,
        posture_count = EXCLUDED.posture_count,
        posture_correct = EXCLUDED.posture_correct,
        updated_at = CURRENT_TIMESTAMP;
    
    GET DIAGNOSTICS v_affected_rows = ROW_COUNT;
    RETURN v_affected_rows;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

COMMENT ON FUNCTION aggregate_daily_stats IS '汇总指定日期的统计数据到 child_daily_stats 表';

-- ==============================================
-- 周/月汇总视图
-- ==============================================

-- 周汇总视图
CREATE OR REPLACE VIEW v_child_weekly_stats AS
SELECT 
    child_id,
    DATE_TRUNC('week', stat_date) as week_start,
    DATE_TRUNC('week', stat_date) + INTERVAL '6 days' as week_end,
    SUM(habit_done) as week_habit_done,
    SUM(habit_total) as week_habit_total,
    SUM(points_earned) as week_points_earned,
    SUM(points_used) as week_points_used,
    SUM(message_count) as week_message_count,
    SUM(posture_count) as week_posture_count,
    SUM(posture_correct) as week_posture_correct,
    SUM(online_duration) as week_online_duration,
    CASE 
        WHEN SUM(habit_total) > 0 THEN 
            ROUND((SUM(habit_done)::DECIMAL / SUM(habit_total)) * 100, 2)
        ELSE 0 
    END as habit_completion_rate
FROM child_daily_stats
WHERE deleted_at IS NULL
GROUP BY child_id, DATE_TRUNC('week', stat_date);

COMMENT ON VIEW v_child_weekly_stats IS '儿童周统计汇总视图';

-- 月汇总视图
CREATE OR REPLACE VIEW v_child_monthly_stats AS
SELECT 
    child_id,
    DATE_TRUNC('month', stat_date) as month_start,
    DATE_TRUNC('month', stat_date) + INTERVAL '1 month' - INTERVAL '1 day' as month_end,
    SUM(habit_done) as month_habit_done,
    SUM(habit_total) as month_habit_total,
    SUM(points_earned) as month_points_earned,
    SUM(points_used) as month_points_used,
    SUM(message_count) as month_message_count,
    SUM(posture_count) as month_posture_count,
    SUM(posture_correct) as month_posture_correct,
    SUM(online_duration) as month_online_duration,
    CASE 
        WHEN SUM(habit_total) > 0 THEN 
            ROUND((SUM(habit_done)::DECIMAL / SUM(habit_total)) * 100, 2)
        ELSE 0 
    END as habit_completion_rate
FROM child_daily_stats
WHERE deleted_at IS NULL
GROUP BY child_id, DATE_TRUNC('month', stat_date);

COMMENT ON VIEW v_child_monthly_stats IS '儿童月统计汇总视图';

-- ==============================================
-- 补录历史数据函数
-- ==============================================

-- +goose StatementBegin
CREATE OR REPLACE FUNCTION backfill_daily_stats(p_start_date DATE, p_end_date DATE DEFAULT CURRENT_DATE - 1)
RETURNS VOID AS $$
DECLARE
    v_date DATE;
    v_count INT;
BEGIN
    v_date := p_start_date;
    WHILE v_date <= p_end_date LOOP
        SELECT aggregate_daily_stats(v_date) INTO v_count;
        RAISE NOTICE 'Aggregated data for %: % rows', v_date, v_count;
        v_date := v_date + 1;
    END LOOP;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

COMMENT ON FUNCTION backfill_daily_stats IS '补录指定日期范围的统计数据，首次上线时执行';

-- ==============================================
-- 初始化数据
-- ==============================================

-- 插入默认设备配置版本
INSERT INTO device_config_version (version, config_name, ai_persona, vision_settings, conversation_settings, is_active, priority)
VALUES (
    'v1.0.0',
    'default',
    '你是温柔可爱的陪伴玩偶，用简单易懂的儿童语气对话，引导孩子自律好习惯。',
    '{"enabled": true, "duration_threshold": 120, "remind_frequency": 3, "posture_types": {"hunch": true, "low_head": true, "lie_phone": true}}',
    '{"max_tokens": 150, "temperature": 0.8, "top_p": 0.9}',
    1,
    0
);

-- 插入默认数据清理策略
-- 归档表未建，archive_enabled 一律关闭；需要归档时先建归档表再开启
INSERT INTO data_retention_policy (table_name, table_display_name, retention_days, archive_enabled, auto_clean_enabled, clean_batch_size, status)
VALUES
    ('chat_message', '对话消息表', 90, false, true, 1000, 1),
    ('chat_session', '对话会话表', 180, false, true, 500, 1),
    ('child_posture_record', '姿态识别记录表', 30, false, true, 1000, 1),
    ('habit_record', '打卡记录表', 365, false, true, 500, 1),
    ('points_transaction', '积分明细表', 730, false, true, 500, 1),
    ('device_bind_history', '设备绑定历史表', 1095, false, true, 200, 1);

-- ==============================================
-- 业务触发器函数
-- ==============================================

-- 积分一致性检查
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION check_points_consistency()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.total_points < NEW.used_points THEN
        RAISE EXCEPTION '可用积分不能小于已用积分: total_points=% < used_points=%',
            NEW.total_points, NEW.used_points;
    END IF;
    IF NEW.total_points < 0 THEN
        RAISE EXCEPTION '总积分不能为负数: total_points=%', NEW.total_points;
    END IF;
    IF NEW.used_points < 0 THEN
        RAISE EXCEPTION '已用积分不能为负数: used_points=%', NEW.used_points;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

-- 自动创建儿童积分账户
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION auto_create_child_points()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO child_points (child_id, total_points, used_points)
    VALUES (NEW.id, 0, 0)
    ON CONFLICT (child_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

-- 更新设备配置应用时间
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION update_device_config_apply_time()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.config_version IS DISTINCT FROM OLD.config_version THEN
        NEW.config_apply_at = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

-- ==============================================
-- 业务触发器
-- ==============================================

-- 积分一致性触发器
CREATE TRIGGER trg_child_points_check
    BEFORE INSERT OR UPDATE ON child_points
    FOR EACH ROW
    EXECUTE FUNCTION check_points_consistency();

-- 儿童创建后自动创建积分账户
CREATE TRIGGER trg_child_info_after_insert
    AFTER INSERT ON child_info
    FOR EACH ROW
    EXECUTE FUNCTION auto_create_child_points();

-- 设备配置变更时更新应用时间
CREATE TRIGGER trg_devices_config_apply
    BEFORE UPDATE ON devices
    FOR EACH ROW
    EXECUTE FUNCTION update_device_config_apply_time();

-- ==============================================
-- 辅助函数
-- ==============================================

-- 获取儿童年龄
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION get_child_age(p_child_id INT)
RETURNS INT AS $$
DECLARE
    v_birth_date DATE;
    v_age INT;
BEGIN
    SELECT birth_date INTO v_birth_date
    FROM child_info
    WHERE id = p_child_id AND deleted_at IS NULL;

    IF v_birth_date IS NULL THEN
        RETURN NULL;
    END IF;

    v_age := EXTRACT(YEAR FROM AGE(CURRENT_DATE, v_birth_date));
    RETURN v_age;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

COMMENT ON FUNCTION get_child_age IS '获取儿童实际年龄（周岁）';

-- 创建预警记录
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION create_child_alert(
    p_child_id     INT,
    p_device_id    INT,
    p_alert_type   VARCHAR(30),
    p_alert_level  SMALLINT,
    p_alert_title  VARCHAR(100),
    p_alert_content TEXT,
    p_alert_data   JSONB DEFAULT NULL
)
RETURNS INT AS $$
DECLARE
    v_alert_id INT;
BEGIN
    INSERT INTO child_alert (
        child_id, device_id, alert_type, alert_level,
        alert_title, alert_content, alert_data
    ) VALUES (
        p_child_id, p_device_id, p_alert_type, p_alert_level,
        p_alert_title, p_alert_content, p_alert_data
    ) RETURNING id INTO v_alert_id;

    RETURN v_alert_id;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

COMMENT ON FUNCTION create_child_alert IS '创建儿童预警记录的便捷函数';

-- ==============================================
-- 数据补录
-- ==============================================

-- ==============================================
-- 数据库创建完成
-- ==============================================

-- 部分索引（带过滤条件，GORM 无法表达）
CREATE UNIQUE INDEX idx_users_username_unique ON users (username) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_users_email_unique ON users (email) WHERE email IS NOT NULL AND email != '' AND deleted_at IS NULL;
CREATE INDEX idx_users_login ON users (username, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_user_status ON devices (user_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_user_online ON devices (user_id, is_online) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_config_version ON devices (config_version) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX uk_habit_record_task_date ON habit_record (task_id, complete_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_habit_record_today ON habit_record (complete_date, is_finish) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_config_version_unique ON device_config_version (version, config_name) WHERE deleted_at IS NULL;
CREATE INDEX idx_alert_unread_unhandled ON child_alert (child_id, is_read, is_handled)
    WHERE deleted_at IS NULL AND NOT is_read AND NOT is_handled;
CREATE UNIQUE INDEX idx_retention_policy_table_unique ON data_retention_policy (table_name) WHERE deleted_at IS NULL;
CREATE INDEX idx_alert_unread_handled ON child_alert (child_id, created_at DESC) 
WHERE NOT is_read AND NOT is_handled AND deleted_at IS NULL;
CREATE INDEX idx_devices_online_active ON devices (user_id, last_online_at DESC) 
WHERE is_online = 1 AND status = 1 AND deleted_at IS NULL;
CREATE INDEX idx_habit_task_today ON habit_task (child_id, remind_time) 
WHERE status = 1 AND deleted_at IS NULL;
CREATE INDEX idx_habit_record_pending ON habit_record (task_id, complete_date) 
WHERE NOT is_finish AND deleted_at IS NULL;
CREATE INDEX idx_chat_message_recent ON chat_message (session_id, created_at DESC) 
WHERE deleted_at IS NULL;

-- 所有含 updated_at 的表统一挂更新时间触发器
-- +goose StatementBegin
DO $$
DECLARE
    t TEXT;
BEGIN
    FOR t IN
        SELECT table_name FROM information_schema.columns
        WHERE table_schema = 'public' AND column_name = 'updated_at'
    LOOP
        EXECUTE format('DROP TRIGGER IF EXISTS trg_%s_modify ON %I', t, t);
        EXECUTE format('CREATE TRIGGER trg_%s_modify BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION auto_update_modify_time()', t, t);
    END LOOP;
END;
$$;
-- +goose StatementEnd

-- +goose Down
-- 函数与种子数据不单独回滚
