-- ==============================================
-- 数据库初始化脚本（完整版）
-- 数据库: aitoys
-- PostgreSQL版本: 12+
-- 适用阶段: 0-5万用户
-- 注意：正式建库请使用 AiToysApi/migrations（goose），本文件仅作结构参考。
-- ==============================================

-- 创建数据库
CREATE DATABASE aitoys;
\c aitoys;

-- ==============================================
-- 扩展安装
-- ==============================================
-- CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==============================================
-- 公共函数
-- ==============================================

-- 自动更新 updated_at 字段
CREATE OR REPLACE FUNCTION auto_update_modify_time()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================
-- 表: users (家长账号表)
-- ==============================================

CREATE TABLE users (
    id                SERIAL       NOT NULL,
    username          VARCHAR(50)  NOT NULL,
    email             VARCHAR(100) DEFAULT NULL,
    password          VARCHAR(255) NOT NULL,
    nickname          VARCHAR(50)  DEFAULT NULL,
    avatar            VARCHAR(255) DEFAULT NULL,
    phone             VARCHAR(20)  DEFAULT NULL,
    email_verified    SMALLINT     DEFAULT 0,
    -- 邮箱验证状态: 0-未验证 1-已验证 2-验证中 3-验证过期 4-验证失败 5-待重新验证
    status            SMALLINT     NOT NULL DEFAULT 1,
    -- 账号状态: 1-正常 2-临时封禁 3-永久冻结 4-待激活 5-已注销 6-安全锁定
    login_attempts    SMALLINT     DEFAULT 0,
    lock_until        TIMESTAMP    DEFAULT NULL,
    last_login_at     TIMESTAMP    DEFAULT NULL,
    ext_data          JSONB        DEFAULT NULL,
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by        INT          DEFAULT NULL,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by        INT          DEFAULT NULL,
    deleted_at        TIMESTAMP    DEFAULT NULL,
    CONSTRAINT pk_users PRIMARY KEY (id),
    CONSTRAINT chk_users_status CHECK (status IN (1, 2, 3, 4, 5, 6)),
    CONSTRAINT chk_users_email_verified CHECK (email_verified BETWEEN 0 AND 5)
);

CREATE UNIQUE INDEX idx_users_username_unique ON users (username) WHERE deleted_at IS NULL;
CREATE UNIQUE INDEX idx_users_email_unique ON users (email) WHERE email IS NOT NULL AND email != '' AND deleted_at IS NULL;
CREATE INDEX idx_users_status ON users (status);
CREATE INDEX idx_users_deleted_at ON users (deleted_at);
CREATE INDEX idx_users_last_login_at ON users (last_login_at);
CREATE INDEX idx_users_login ON users (username, status) WHERE deleted_at IS NULL;

COMMENT ON TABLE users IS '家长账号表';
COMMENT ON COLUMN users.id IS '主键ID';
COMMENT ON COLUMN users.username IS '登录用户名';
COMMENT ON COLUMN users.email IS '邮箱';
COMMENT ON COLUMN users.password IS '密码（使用bcrypt等强哈希算法）';
COMMENT ON COLUMN users.nickname IS '昵称';
COMMENT ON COLUMN users.avatar IS '头像URL';
COMMENT ON COLUMN users.phone IS '手机号';
COMMENT ON COLUMN users.email_verified IS '邮箱验证状态: 0-未验证 1-已验证 2-验证中 3-验证过期 4-验证失败 5-待重新验证';
COMMENT ON COLUMN users.status IS '账号状态: 1-正常 2-临时封禁 3-永久冻结 4-待激活 5-已注销 6-安全锁定';
COMMENT ON COLUMN users.login_attempts IS '登录尝试次数';
COMMENT ON COLUMN users.lock_until IS '锁定到期时间';
COMMENT ON COLUMN users.last_login_at IS '最后登录时间';
COMMENT ON COLUMN users.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN users.created_at IS '创建时间';
COMMENT ON COLUMN users.created_by IS '创建人用户ID';
COMMENT ON COLUMN users.updated_at IS '更新时间';
COMMENT ON COLUMN users.updated_by IS '更新人用户ID';
COMMENT ON COLUMN users.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_users_modify
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: child_info (儿童信息表)
-- ==============================================

CREATE TABLE child_info (
    id            SERIAL       NOT NULL,
    user_id       INT          NOT NULL,
    child_name    VARCHAR(30)  NOT NULL,
    birth_date    DATE         DEFAULT NULL,
    gender        SMALLINT     DEFAULT NULL,
    avatar        VARCHAR(255) DEFAULT NULL,
    personality   TEXT         DEFAULT NULL,
    status        SMALLINT     NOT NULL DEFAULT 1,
    ext_data      JSONB        DEFAULT NULL,
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    INT          DEFAULT NULL,
    updated_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by    INT          DEFAULT NULL,
    deleted_at    TIMESTAMP    DEFAULT NULL,
    CONSTRAINT pk_child_info PRIMARY KEY (id),
    CONSTRAINT chk_child_status CHECK (status IN (1, 2, 3))
);

CREATE INDEX idx_child_user_id ON child_info (user_id);
CREATE INDEX idx_child_user_status ON child_info (user_id, status);
CREATE INDEX idx_child_user_status_active ON child_info (user_id, status, deleted_at);
CREATE INDEX idx_child_status ON child_info (status);
CREATE INDEX idx_child_deleted_at ON child_info (deleted_at);

COMMENT ON TABLE child_info IS '儿童信息表';
COMMENT ON COLUMN child_info.id IS '主键ID';
COMMENT ON COLUMN child_info.user_id IS '关联家长用户ID';
COMMENT ON COLUMN child_info.child_name IS '儿童姓名';
COMMENT ON COLUMN child_info.birth_date IS '出生日期';
COMMENT ON COLUMN child_info.gender IS '性别 1-男 2-女 3-其他';
COMMENT ON COLUMN child_info.avatar IS '儿童头像URL';
COMMENT ON COLUMN child_info.personality IS '孩子性格、爱好，用于AI调整对话语气';
COMMENT ON COLUMN child_info.status IS '档案状态 1-正常 2-临时停用 3-归档';
COMMENT ON COLUMN child_info.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN child_info.created_at IS '创建时间';
COMMENT ON COLUMN child_info.created_by IS '创建人用户ID';
COMMENT ON COLUMN child_info.updated_at IS '更新时间';
COMMENT ON COLUMN child_info.updated_by IS '更新人用户ID';
COMMENT ON COLUMN child_info.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_child_info_modify
    BEFORE UPDATE ON child_info
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: devices (AI毛绒玩具设备表)
-- ==============================================

CREATE TABLE devices (
    id                         SERIAL       NOT NULL,
    device_sn                  VARCHAR(64)  NOT NULL,
    user_id                    INT          DEFAULT NULL,
    child_id                   INT          DEFAULT NULL,
    device_name                VARCHAR(50)  DEFAULT '小玩偶',
    device_type                VARCHAR(20)  DEFAULT 'plush_toy',
    firmware_version           VARCHAR(20)  DEFAULT NULL,
    ai_persona                 TEXT         NOT NULL DEFAULT '你是温柔可爱的陪伴玩偶，用简单易懂的儿童语气对话，引导孩子自律好习惯',
    config_version             VARCHAR(20)  DEFAULT NULL,
    config_apply_at            TIMESTAMP    DEFAULT NULL,
    is_online                  SMALLINT     DEFAULT 0,
    last_online_at             TIMESTAMP    DEFAULT NULL,
    battery                    SMALLINT     DEFAULT NULL,
    status                     SMALLINT     NOT NULL DEFAULT 1,
    vision_enable              SMALLINT     NOT NULL DEFAULT 1,
    vision_remind_hunch        SMALLINT     NOT NULL DEFAULT 1,
    vision_remind_low_head     SMALLINT     NOT NULL DEFAULT 1,
    vision_remind_lie_phone    SMALLINT     NOT NULL DEFAULT 1,
    vision_duration_threshold  INT          NOT NULL DEFAULT 120,
    activated_at               TIMESTAMP    DEFAULT NULL,
    ext_data                   JSONB        DEFAULT NULL,
    created_at                 TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by                 INT          DEFAULT NULL,
    updated_at                 TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by                 INT          DEFAULT NULL,
    deleted_at                 TIMESTAMP    DEFAULT NULL,
    CONSTRAINT pk_devices PRIMARY KEY (id),
    CONSTRAINT chk_devices_battery CHECK (battery >= 0 AND battery <= 100),
    CONSTRAINT chk_devices_status CHECK (status IN (1, 2, 3, 4)),
    CONSTRAINT chk_devices_isonline CHECK (is_online IN (0, 1)),
    CONSTRAINT chk_devices_vision_enable CHECK (vision_enable IN (1, 2)),
    CONSTRAINT chk_devices_vision_remind_hunch CHECK (vision_remind_hunch IN (1, 2)),
    CONSTRAINT chk_devices_vision_remind_low_head CHECK (vision_remind_low_head IN (1, 2)),
    CONSTRAINT chk_devices_vision_remind_lie_phone CHECK (vision_remind_lie_phone IN (1, 2))
);

CREATE UNIQUE INDEX idx_devices_sn_unique ON devices (device_sn) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_user_child ON devices (user_id, child_id);
CREATE INDEX idx_devices_online ON devices (is_online, last_online_at);
CREATE INDEX idx_devices_user_status ON devices (user_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_user_online ON devices (user_id, is_online) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_config_version ON devices (config_version) WHERE deleted_at IS NULL;
CREATE INDEX idx_devices_status ON devices (status);
CREATE INDEX idx_devices_deleted_at ON devices (deleted_at);

COMMENT ON TABLE devices IS 'AI毛绒玩具硬件设备表';
COMMENT ON COLUMN devices.id IS '主键ID';
COMMENT ON COLUMN devices.device_sn IS '硬件唯一序列号';
COMMENT ON COLUMN devices.user_id IS '绑定家长ID';
COMMENT ON COLUMN devices.child_id IS '绑定儿童ID';
COMMENT ON COLUMN devices.device_name IS '设备昵称';
COMMENT ON COLUMN devices.device_type IS '设备类型 plush_toy/robot/tablet';
COMMENT ON COLUMN devices.firmware_version IS '固件版本号';
COMMENT ON COLUMN devices.ai_persona IS 'AI对话人设Prompt';
COMMENT ON COLUMN devices.config_version IS '当前使用的配置版本号';
COMMENT ON COLUMN devices.config_apply_at IS '配置应用时间';
COMMENT ON COLUMN devices.is_online IS '在线状态 0-离线 1-在线';
COMMENT ON COLUMN devices.last_online_at IS '最后在线时间';
COMMENT ON COLUMN devices.battery IS '电量百分比 0-100';
COMMENT ON COLUMN devices.status IS '设备状态 1-正常 2-临时禁用 3-报废归档 4-升级锁定';
COMMENT ON COLUMN devices.vision_enable IS '视觉坐姿识别总开关 1-开启 2-关闭';
COMMENT ON COLUMN devices.vision_remind_hunch IS '驼背弯腰提醒 1-开启 2-关闭';
COMMENT ON COLUMN devices.vision_remind_low_head IS '低头趴桌提醒 1-开启 2-关闭';
COMMENT ON COLUMN devices.vision_remind_lie_phone IS '躺卧玩手机提醒 1-开启 2-关闭';
COMMENT ON COLUMN devices.vision_duration_threshold IS '持续不良姿态N秒后触发提醒';
COMMENT ON COLUMN devices.activated_at IS '设备首次激活绑定时间';
COMMENT ON COLUMN devices.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN devices.created_at IS '创建时间';
COMMENT ON COLUMN devices.created_by IS '创建人用户ID';
COMMENT ON COLUMN devices.updated_at IS '更新时间';
COMMENT ON COLUMN devices.updated_by IS '更新人用户ID';
COMMENT ON COLUMN devices.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_devices_modify
    BEFORE UPDATE ON devices
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: chat_session (AI对话会话表)
-- ==============================================

CREATE TABLE chat_session (
    id             SERIAL       NOT NULL,
    device_id      INT          NOT NULL,
    child_id       INT          NOT NULL,
    title          VARCHAR(100) DEFAULT NULL,
    model_name     VARCHAR(50)  DEFAULT NULL,
    prompt_version VARCHAR(20)  DEFAULT NULL,
    ended_at       TIMESTAMP    DEFAULT NULL,
    ext_data       JSONB        DEFAULT NULL,
    created_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by     INT          DEFAULT NULL,
    updated_at     TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by     INT          DEFAULT NULL,
    deleted_at     TIMESTAMP    DEFAULT NULL,
    CONSTRAINT pk_chat_session PRIMARY KEY (id)
);

CREATE INDEX idx_session_device_child ON chat_session (device_id, child_id);
CREATE INDEX idx_session_child_created ON chat_session (child_id, created_at);
CREATE INDEX idx_session_created_at ON chat_session (created_at);
CREATE INDEX idx_session_deleted_at ON chat_session (deleted_at);

COMMENT ON TABLE chat_session IS 'AI对话会话表';
COMMENT ON COLUMN chat_session.id IS '主键ID';
COMMENT ON COLUMN chat_session.device_id IS '设备ID';
COMMENT ON COLUMN chat_session.child_id IS '儿童ID';
COMMENT ON COLUMN chat_session.title IS '会话标题';
COMMENT ON COLUMN chat_session.model_name IS '使用的AI模型名称';
COMMENT ON COLUMN chat_session.prompt_version IS 'Prompt版本号';
COMMENT ON COLUMN chat_session.ended_at IS '会话结束时间';
COMMENT ON COLUMN chat_session.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN chat_session.created_at IS '创建时间';
COMMENT ON COLUMN chat_session.created_by IS '创建人用户ID';
COMMENT ON COLUMN chat_session.updated_at IS '更新时间';
COMMENT ON COLUMN chat_session.updated_by IS '更新人用户ID';
COMMENT ON COLUMN chat_session.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_chat_session_modify
    BEFORE UPDATE ON chat_session
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: chat_message (对话消息明细表)
-- ==============================================

CREATE TABLE chat_message (
    id              SERIAL       NOT NULL,
    session_id      INT          NOT NULL,
    role            VARCHAR(20)  NOT NULL,
    content         TEXT         NOT NULL,
    audio_url       VARCHAR(255) DEFAULT NULL,
    audio_duration  INT          DEFAULT NULL,
    ext_data        JSONB        DEFAULT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      INT          DEFAULT NULL,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by      INT          DEFAULT NULL,
    deleted_at      TIMESTAMP    DEFAULT NULL,
    CONSTRAINT pk_chat_message PRIMARY KEY (id),
    CONSTRAINT chk_chat_message_role CHECK (role IN ('user', 'assistant', 'system'))
);

CREATE INDEX idx_message_session_time ON chat_message (session_id, created_at);
CREATE INDEX idx_message_session_desc ON chat_message (session_id, created_at DESC);
CREATE INDEX idx_message_role ON chat_message (role);
CREATE INDEX idx_message_deleted_at ON chat_message (deleted_at);

COMMENT ON TABLE chat_message IS '对话消息明细表';
COMMENT ON COLUMN chat_message.id IS '主键ID';
COMMENT ON COLUMN chat_message.session_id IS '会话ID';
COMMENT ON COLUMN chat_message.role IS '消息角色 user/assistant/system';
COMMENT ON COLUMN chat_message.content IS '消息内容';
COMMENT ON COLUMN chat_message.audio_url IS '语音文件URL';
COMMENT ON COLUMN chat_message.audio_duration IS '语音时长（秒）';
COMMENT ON COLUMN chat_message.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN chat_message.created_at IS '创建时间';
COMMENT ON COLUMN chat_message.created_by IS '创建人用户ID';
COMMENT ON COLUMN chat_message.updated_at IS '更新时间';
COMMENT ON COLUMN chat_message.updated_by IS '更新人用户ID';
COMMENT ON COLUMN chat_message.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_chat_message_modify
    BEFORE UPDATE ON chat_message
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: habit_task (儿童自律打卡任务模板)
-- ==============================================

CREATE TABLE habit_task (
    id           SERIAL      NOT NULL,
    child_id     INT         NOT NULL,
    task_name    VARCHAR(50) NOT NULL,
    task_desc    TEXT        DEFAULT NULL,
    remind_time  TIME        DEFAULT NULL,
    repeat_type  SMALLINT    DEFAULT 1,
    repeat_days  INTEGER[]   DEFAULT '{}',
    reward_points INT        DEFAULT 10,
    sort_order   INT         DEFAULT 0,
    status       SMALLINT    NOT NULL DEFAULT 1,
    ext_data     JSONB       DEFAULT NULL,
    created_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by   INT         DEFAULT NULL,
    updated_at   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by   INT         DEFAULT NULL,
    deleted_at   TIMESTAMP   DEFAULT NULL,
    CONSTRAINT pk_habit_task PRIMARY KEY (id),
    CONSTRAINT chk_habit_task_status CHECK (status IN (1, 2, 3)),
    CONSTRAINT chk_habit_task_repeat_type CHECK (repeat_type IN (1, 2, 3))
);

CREATE INDEX idx_habit_task_child ON habit_task (child_id, status);
CREATE INDEX idx_habit_task_child_status_time ON habit_task (child_id, status, remind_time);
CREATE INDEX idx_habit_task_status ON habit_task (status);
CREATE INDEX idx_habit_task_deleted_at ON habit_task (deleted_at);
CREATE INDEX idx_habit_task_repeat_days ON habit_task USING GIN (repeat_days);

COMMENT ON TABLE habit_task IS '儿童自律打卡任务模板';
COMMENT ON COLUMN habit_task.id IS '主键ID';
COMMENT ON COLUMN habit_task.child_id IS '儿童ID';
COMMENT ON COLUMN habit_task.task_name IS '任务名称';
COMMENT ON COLUMN habit_task.task_desc IS '任务描述';
COMMENT ON COLUMN habit_task.remind_time IS '提醒时间';
COMMENT ON COLUMN habit_task.repeat_type IS '重复类型 1-每天 2-每周 3-每月';
COMMENT ON COLUMN habit_task.repeat_days IS '重复日期配置数组，如{1,3,5}表示周一、三、五';
COMMENT ON COLUMN habit_task.reward_points IS '完成任务奖励积分';
COMMENT ON COLUMN habit_task.sort_order IS '任务排序权重，数值越小越靠前';
COMMENT ON COLUMN habit_task.status IS '任务状态 1-正常启用 2-临时暂停 3-作废';
COMMENT ON COLUMN habit_task.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN habit_task.created_at IS '创建时间';
COMMENT ON COLUMN habit_task.created_by IS '创建人用户ID';
COMMENT ON COLUMN habit_task.updated_at IS '更新时间';
COMMENT ON COLUMN habit_task.updated_by IS '更新人用户ID';
COMMENT ON COLUMN habit_task.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_habit_task_modify
    BEFORE UPDATE ON habit_task
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: habit_record (每日打卡完成记录)
-- ==============================================

CREATE TABLE habit_record (
    id            SERIAL    NOT NULL,
    task_id       INT       NOT NULL,
    complete_date DATE      NOT NULL,
    is_finish     SMALLINT  DEFAULT 0,
    finish_time   TIMESTAMP DEFAULT NULL,
    ext_data      JSONB     DEFAULT NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    INT       DEFAULT NULL,
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by    INT       DEFAULT NULL,
    deleted_at    TIMESTAMP DEFAULT NULL,
    CONSTRAINT pk_habit_record PRIMARY KEY (id),
    CONSTRAINT chk_habit_record_finish CHECK (is_finish IN (0, 1))
);

CREATE UNIQUE INDEX uk_habit_record_task_date ON habit_record (task_id, complete_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_habit_record_task_date ON habit_record (task_id, complete_date);
CREATE INDEX idx_habit_record_finish ON habit_record (is_finish, complete_date);
CREATE INDEX idx_habit_record_today ON habit_record (complete_date, is_finish) WHERE deleted_at IS NULL;
CREATE INDEX idx_habit_record_deleted_at ON habit_record (deleted_at);

COMMENT ON TABLE habit_record IS '每日打卡完成记录';
COMMENT ON COLUMN habit_record.id IS '主键ID';
COMMENT ON COLUMN habit_record.task_id IS '任务ID';
COMMENT ON COLUMN habit_record.complete_date IS '打卡日期';
COMMENT ON COLUMN habit_record.is_finish IS '完成状态 0-未完成 1-已完成';
COMMENT ON COLUMN habit_record.finish_time IS '完成时间';
COMMENT ON COLUMN habit_record.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN habit_record.created_at IS '创建时间';
COMMENT ON COLUMN habit_record.created_by IS '创建人用户ID';
COMMENT ON COLUMN habit_record.updated_at IS '更新时间';
COMMENT ON COLUMN habit_record.updated_by IS '更新人用户ID';
COMMENT ON COLUMN habit_record.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_habit_record_modify
    BEFORE UPDATE ON habit_record
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: child_points (儿童积分总账表)
-- ==============================================

CREATE TABLE child_points (
    id            SERIAL    NOT NULL,
    child_id      INT       NOT NULL,
    total_points  INT       DEFAULT 0,
    used_points   INT       DEFAULT 0,
    ext_data      JSONB     DEFAULT NULL,
    created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by    INT       DEFAULT NULL,
    updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by    INT       DEFAULT NULL,
    deleted_at    TIMESTAMP DEFAULT NULL,
    CONSTRAINT pk_child_points PRIMARY KEY (id),
    CONSTRAINT uk_child_points_child_id UNIQUE (child_id),
    CONSTRAINT chk_child_points_total CHECK (total_points >= 0),
    CONSTRAINT chk_child_points_used CHECK (used_points >= 0)
);

CREATE INDEX idx_child_points_deleted_at ON child_points (deleted_at);

COMMENT ON TABLE child_points IS '儿童积分总账表';
COMMENT ON COLUMN child_points.id IS '主键ID';
COMMENT ON COLUMN child_points.child_id IS '儿童ID';
COMMENT ON COLUMN child_points.total_points IS '累计获得总积分';
COMMENT ON COLUMN child_points.used_points IS '已使用积分';
COMMENT ON COLUMN child_points.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN child_points.created_at IS '创建时间';
COMMENT ON COLUMN child_points.created_by IS '创建人用户ID';
COMMENT ON COLUMN child_points.updated_at IS '更新时间';
COMMENT ON COLUMN child_points.updated_by IS '更新人用户ID';
COMMENT ON COLUMN child_points.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_child_points_modify
    BEFORE UPDATE ON child_points
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: points_transaction (积分变动明细表)
-- ==============================================

CREATE TABLE points_transaction (
    id         SERIAL      NOT NULL,
    child_id   INT         NOT NULL,
    amount     INT         NOT NULL,
    type       VARCHAR(20) NOT NULL,
    ref_id     INT         DEFAULT NULL,
    remark     TEXT        DEFAULT NULL,
    ext_data   JSONB       DEFAULT NULL,
    created_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by INT         DEFAULT NULL,
    updated_at TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by INT         DEFAULT NULL,
    deleted_at TIMESTAMP   DEFAULT NULL,
    CONSTRAINT pk_points_transaction PRIMARY KEY (id),
    CONSTRAINT chk_points_trans_type CHECK (type IN ('TASK_REWARD', 'REDEEM', 'ADMIN_ADJUST'))
);

CREATE INDEX idx_points_trans_child ON points_transaction (child_id);
CREATE INDEX idx_points_trans_created ON points_transaction (created_at);
CREATE INDEX idx_points_trans_type ON points_transaction (type);

COMMENT ON TABLE points_transaction IS '积分变动明细表';
COMMENT ON COLUMN points_transaction.id IS '主键ID';
COMMENT ON COLUMN points_transaction.child_id IS '儿童ID';
COMMENT ON COLUMN points_transaction.amount IS '变动金额：正数增加，负数消耗';
COMMENT ON COLUMN points_transaction.type IS '变动类型 TASK_REWARD/REDEEM/ADMIN_ADJUST';
COMMENT ON COLUMN points_transaction.ref_id IS '关联业务ID，如habit_record.id';
COMMENT ON COLUMN points_transaction.remark IS '备注说明';
COMMENT ON COLUMN points_transaction.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN points_transaction.created_at IS '创建时间';
COMMENT ON COLUMN points_transaction.created_by IS '创建人用户ID';
COMMENT ON COLUMN points_transaction.updated_at IS '更新时间';
COMMENT ON COLUMN points_transaction.updated_by IS '更新人用户ID';
COMMENT ON COLUMN points_transaction.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_points_transaction_modify
    BEFORE UPDATE ON points_transaction
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: device_bind_history (设备绑定历史表)
-- ==============================================

CREATE TABLE device_bind_history (
    id          SERIAL      NOT NULL,
    device_id   INT         NOT NULL,
    user_id     INT         DEFAULT NULL,
    child_id    INT         DEFAULT NULL,
    bind_type   VARCHAR(20) NOT NULL,
    bind_time   TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    unbind_time TIMESTAMP   DEFAULT NULL,
    remark      TEXT        DEFAULT NULL,
    ext_data    JSONB       DEFAULT NULL,
    created_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by  INT         DEFAULT NULL,
    updated_at  TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by  INT         DEFAULT NULL,
    deleted_at  TIMESTAMP   DEFAULT NULL,
    CONSTRAINT pk_device_bind_history PRIMARY KEY (id),
    CONSTRAINT chk_device_bind_history_type CHECK (bind_type IN ('BIND', 'UNBIND'))
);

CREATE INDEX idx_device_bind_history_device ON device_bind_history (device_id);
CREATE INDEX idx_device_bind_history_user ON device_bind_history (user_id);
CREATE INDEX idx_device_bind_history_time ON device_bind_history (bind_time);

COMMENT ON TABLE device_bind_history IS '设备绑定历史表';
COMMENT ON COLUMN device_bind_history.id IS '主键ID';
COMMENT ON COLUMN device_bind_history.device_id IS '设备ID';
COMMENT ON COLUMN device_bind_history.user_id IS '绑定家长ID';
COMMENT ON COLUMN device_bind_history.child_id IS '绑定儿童ID';
COMMENT ON COLUMN device_bind_history.bind_type IS '绑定类型 BIND-绑定 UNBIND-解绑';
COMMENT ON COLUMN device_bind_history.bind_time IS '绑定时间';
COMMENT ON COLUMN device_bind_history.unbind_time IS '解绑时间，NULL表示当前处于绑定状态';
COMMENT ON COLUMN device_bind_history.remark IS '备注';
COMMENT ON COLUMN device_bind_history.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN device_bind_history.created_at IS '创建时间';
COMMENT ON COLUMN device_bind_history.created_by IS '创建人用户ID';
COMMENT ON COLUMN device_bind_history.updated_at IS '更新时间';
COMMENT ON COLUMN device_bind_history.updated_by IS '更新人用户ID';
COMMENT ON COLUMN device_bind_history.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_device_bind_history_modify
    BEFORE UPDATE ON device_bind_history
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: child_posture_record (儿童视觉不良姿态识别记录表)
-- ==============================================

CREATE TABLE child_posture_record (
    id              SERIAL    NOT NULL,
    device_id       INT       NOT NULL,
    child_id        INT       NOT NULL,
    behavior_type   SMALLINT  NOT NULL,
    start_time      TIMESTAMP NOT NULL,
    end_time        TIMESTAMP DEFAULT NULL,
    duration_second INT       DEFAULT 0,
    remind_count    SMALLINT  DEFAULT 0,
    remind_content  TEXT      DEFAULT NULL,
    is_corrected    SMALLINT  DEFAULT 0,
    status          SMALLINT  NOT NULL DEFAULT 1,
    ext_data        JSONB     DEFAULT NULL,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      INT       DEFAULT NULL,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by      INT       DEFAULT NULL,
    deleted_at      TIMESTAMP DEFAULT NULL,
    CONSTRAINT pk_child_posture_record PRIMARY KEY (id),
    CONSTRAINT chk_posture_behavior_type CHECK (behavior_type IN (1, 2, 3)),
    CONSTRAINT chk_posture_status CHECK (status IN (1, 2, 3)),
    CONSTRAINT chk_posture_is_corrected CHECK (is_corrected IN (0, 1))
);

CREATE INDEX idx_posture_device_time ON child_posture_record (device_id, start_time);
CREATE INDEX idx_posture_child_time_type ON child_posture_record (child_id, start_time, behavior_type);
CREATE INDEX idx_posture_child_date_behavior ON child_posture_record (child_id, DATE(start_time), behavior_type);
CREATE INDEX idx_posture_behavior_type ON child_posture_record (behavior_type);
CREATE INDEX idx_posture_status ON child_posture_record (status);
CREATE INDEX idx_posture_start_time ON child_posture_record (start_time);
CREATE INDEX idx_posture_deleted_at ON child_posture_record (deleted_at);

COMMENT ON TABLE child_posture_record IS '儿童视觉不良姿态行为记录表';
COMMENT ON COLUMN child_posture_record.id IS '主键ID';
COMMENT ON COLUMN child_posture_record.device_id IS '设备ID';
COMMENT ON COLUMN child_posture_record.child_id IS '儿童ID';
COMMENT ON COLUMN child_posture_record.behavior_type IS '不良行为类型 1-弯腰驼背 2-低头趴桌 3-躺卧玩手机';
COMMENT ON COLUMN child_posture_record.start_time IS '行为开始时间';
COMMENT ON COLUMN child_posture_record.end_time IS '行为结束时间';
COMMENT ON COLUMN child_posture_record.duration_second IS '持续时间（秒）';
COMMENT ON COLUMN child_posture_record.remind_count IS '提醒次数';
COMMENT ON COLUMN child_posture_record.remind_content IS '提醒内容';
COMMENT ON COLUMN child_posture_record.is_corrected IS '是否主动纠正 0-未纠正 1-已改正';
COMMENT ON COLUMN child_posture_record.status IS '记录状态 1-正常有效 2-无效误识别 3-已归档';
COMMENT ON COLUMN child_posture_record.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN child_posture_record.created_at IS '创建时间';
COMMENT ON COLUMN child_posture_record.created_by IS '创建人用户ID';
COMMENT ON COLUMN child_posture_record.updated_at IS '更新时间';
COMMENT ON COLUMN child_posture_record.updated_by IS '更新人用户ID';
COMMENT ON COLUMN child_posture_record.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_posture_modify
    BEFORE UPDATE ON child_posture_record
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: device_config_version (设备配置版本管理表)
-- ==============================================

CREATE TABLE device_config_version (
    id                     SERIAL      NOT NULL,
    version                VARCHAR(20) NOT NULL,
    config_name            VARCHAR(50) NOT NULL DEFAULT 'default',
    ai_persona             TEXT        NOT NULL,
    vision_settings        JSONB       DEFAULT NULL,
    conversation_settings  JSONB       DEFAULT NULL,
    is_active              SMALLINT    DEFAULT 1,
    priority               INT         DEFAULT 0,
    ext_data               JSONB       DEFAULT NULL,
    created_at             TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by             INT         DEFAULT NULL,
    updated_at             TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by             INT         DEFAULT NULL,
    deleted_at             TIMESTAMP   DEFAULT NULL,
    CONSTRAINT pk_device_config_version PRIMARY KEY (id),
    CONSTRAINT chk_config_is_active CHECK (is_active IN (0, 1))
);

CREATE UNIQUE INDEX idx_config_version_unique ON device_config_version (version, config_name) WHERE deleted_at IS NULL;
CREATE INDEX idx_config_active ON device_config_version (is_active);
CREATE INDEX idx_config_deleted_at ON device_config_version (deleted_at);

COMMENT ON TABLE device_config_version IS '设备配置版本管理表，支持灰度发布';
COMMENT ON COLUMN device_config_version.id IS '主键ID';
COMMENT ON COLUMN device_config_version.version IS '配置版本号，如v1.0.0';
COMMENT ON COLUMN device_config_version.config_name IS '配置名称，用于区分不同场景';
COMMENT ON COLUMN device_config_version.ai_persona IS 'AI人设Prompt配置';
COMMENT ON COLUMN device_config_version.vision_settings IS '视觉识别参数配置JSON';
COMMENT ON COLUMN device_config_version.conversation_settings IS '对话参数配置JSON';
COMMENT ON COLUMN device_config_version.is_active IS '是否当前激活 0-未激活 1-激活';
COMMENT ON COLUMN device_config_version.priority IS '优先级，数值越小优先级越高';
COMMENT ON COLUMN device_config_version.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN device_config_version.created_at IS '创建时间';
COMMENT ON COLUMN device_config_version.created_by IS '创建人用户ID';
COMMENT ON COLUMN device_config_version.updated_at IS '更新时间';
COMMENT ON COLUMN device_config_version.updated_by IS '更新人用户ID';
COMMENT ON COLUMN device_config_version.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_device_config_modify
    BEFORE UPDATE ON device_config_version
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: child_alert (儿童异常行为预警表)
-- ==============================================

CREATE TABLE child_alert (
    id              SERIAL       NOT NULL,
    child_id        INT          NOT NULL,
    device_id       INT          NOT NULL,
    alert_type      VARCHAR(30)  NOT NULL,
    alert_level     SMALLINT     NOT NULL DEFAULT 1,
    alert_title     VARCHAR(100) NOT NULL,
    alert_content   TEXT         NOT NULL,
    alert_data      JSONB        DEFAULT NULL,
    is_read         SMALLINT     DEFAULT 0,
    read_at         TIMESTAMP    DEFAULT NULL,
    is_handled      SMALLINT     DEFAULT 0,
    handled_at      TIMESTAMP    DEFAULT NULL,
    handled_by      INT          DEFAULT NULL,
    handle_remark   TEXT         DEFAULT NULL,
    ext_data        JSONB        DEFAULT NULL,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by      INT          DEFAULT NULL,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by      INT          DEFAULT NULL,
    deleted_at      TIMESTAMP    DEFAULT NULL,
    CONSTRAINT pk_child_alert PRIMARY KEY (id),
    CONSTRAINT chk_alert_type CHECK (alert_type IN (
        'POSTURE_WARNING', 'LONG_SESSION', 'HABIT_MISSING',
        'DEVICE_OFFLINE', 'ABNORMAL_BEHAVIOR', 'EMOTIONAL_CHANGE', 'HEALTH_REMIND'
    )),
    CONSTRAINT chk_alert_level CHECK (alert_level IN (1, 2, 3)),
    CONSTRAINT chk_alert_is_read CHECK (is_read IN (0, 1)),
    CONSTRAINT chk_alert_is_handled CHECK (is_handled IN (0, 1))
);

CREATE INDEX idx_alert_child ON child_alert (child_id);
CREATE INDEX idx_alert_device ON child_alert (device_id);
CREATE INDEX idx_alert_type ON child_alert (alert_type);
CREATE INDEX idx_alert_level ON child_alert (alert_level);
CREATE INDEX idx_alert_read_status ON child_alert (is_read, created_at);
CREATE INDEX idx_alert_handled_status ON child_alert (is_handled, created_at);
CREATE INDEX idx_alert_created_at ON child_alert (created_at);
CREATE INDEX idx_alert_unread_unhandled ON child_alert (child_id, is_read, is_handled)
    WHERE deleted_at IS NULL AND NOT is_read AND NOT is_handled;
CREATE INDEX idx_alert_deleted_at ON child_alert (deleted_at);

COMMENT ON TABLE child_alert IS '儿童异常行为预警表';
COMMENT ON COLUMN child_alert.id IS '主键ID';
COMMENT ON COLUMN child_alert.child_id IS '儿童ID';
COMMENT ON COLUMN child_alert.device_id IS '设备ID';
COMMENT ON COLUMN child_alert.alert_type IS '预警类型';
COMMENT ON COLUMN child_alert.alert_level IS '预警级别 1-提示 2-警告 3-严重';
COMMENT ON COLUMN child_alert.alert_title IS '预警标题';
COMMENT ON COLUMN child_alert.alert_content IS '预警内容';
COMMENT ON COLUMN child_alert.alert_data IS '预警相关数据JSON';
COMMENT ON COLUMN child_alert.is_read IS '是否已读 0-未读 1-已读';
COMMENT ON COLUMN child_alert.read_at IS '阅读时间';
COMMENT ON COLUMN child_alert.is_handled IS '是否已处理 0-未处理 1-已处理';
COMMENT ON COLUMN child_alert.handled_at IS '处理时间';
COMMENT ON COLUMN child_alert.handled_by IS '处理人用户ID';
COMMENT ON COLUMN child_alert.handle_remark IS '处理备注';
COMMENT ON COLUMN child_alert.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN child_alert.created_at IS '创建时间';
COMMENT ON COLUMN child_alert.created_by IS '创建人用户ID';
COMMENT ON COLUMN child_alert.updated_at IS '更新时间';
COMMENT ON COLUMN child_alert.updated_by IS '更新人用户ID';
COMMENT ON COLUMN child_alert.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_child_alert_modify
    BEFORE UPDATE ON child_alert
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 表: data_retention_policy (数据清理策略表)
-- ==============================================

CREATE TABLE data_retention_policy (
    id                  SERIAL      NOT NULL,
    table_name          VARCHAR(50) NOT NULL,
    table_display_name  VARCHAR(100) NOT NULL,
    retention_days      INT         NOT NULL DEFAULT 365,
    archive_enabled     SMALLINT    DEFAULT 0,
    auto_clean_enabled  SMALLINT    DEFAULT 0,
    clean_batch_size    INT         DEFAULT 1000,
    clean_cron          VARCHAR(50) DEFAULT '0 2 * * *',
    last_clean_at       TIMESTAMP   DEFAULT NULL,
    last_archive_at     TIMESTAMP   DEFAULT NULL,
    clean_condition     TEXT        DEFAULT NULL,
    archive_table_name  VARCHAR(50) DEFAULT NULL,
    status              SMALLINT    DEFAULT 1,
    ext_data            JSONB       DEFAULT NULL,
    created_at          TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by          INT         DEFAULT NULL,
    updated_at          TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by          INT         DEFAULT NULL,
    deleted_at          TIMESTAMP   DEFAULT NULL,
    CONSTRAINT pk_data_retention_policy PRIMARY KEY (id),
    CONSTRAINT chk_retention_policy_status CHECK (status IN (1, 2, 3)),
    CONSTRAINT chk_retention_archive_enabled CHECK (archive_enabled IN (0, 1)),
    CONSTRAINT chk_retention_auto_clean CHECK (auto_clean_enabled IN (0, 1)),
    CONSTRAINT chk_retention_days CHECK (retention_days >= 1)
);

CREATE UNIQUE INDEX idx_retention_policy_table_unique ON data_retention_policy (table_name) WHERE deleted_at IS NULL;
CREATE INDEX idx_retention_policy_status ON data_retention_policy (status);
CREATE INDEX idx_retention_policy_clean ON data_retention_policy (auto_clean_enabled, last_clean_at);
CREATE INDEX idx_retention_policy_deleted_at ON data_retention_policy (deleted_at);

COMMENT ON TABLE data_retention_policy IS '数据清理策略表';
COMMENT ON COLUMN data_retention_policy.id IS '主键ID';
COMMENT ON COLUMN data_retention_policy.table_name IS '数据表名称';
COMMENT ON COLUMN data_retention_policy.table_display_name IS '表显示名称';
COMMENT ON COLUMN data_retention_policy.retention_days IS '数据保留天数';
COMMENT ON COLUMN data_retention_policy.archive_enabled IS '是否启用归档 0-不归档 1-归档';
COMMENT ON COLUMN data_retention_policy.auto_clean_enabled IS '是否启用自动清理 0-不启用 1-启用';
COMMENT ON COLUMN data_retention_policy.clean_batch_size IS '每次清理批次大小';
COMMENT ON COLUMN data_retention_policy.clean_cron IS '清理任务Cron表达式';
COMMENT ON COLUMN data_retention_policy.last_clean_at IS '上次清理时间';
COMMENT ON COLUMN data_retention_policy.last_archive_at IS '上次归档时间';
COMMENT ON COLUMN data_retention_policy.clean_condition IS '额外清理条件SQL WHERE子句';
COMMENT ON COLUMN data_retention_policy.archive_table_name IS '归档表名称';
COMMENT ON COLUMN data_retention_policy.status IS '策略状态 1-启用 2-停用 3-维护中';
COMMENT ON COLUMN data_retention_policy.ext_data IS '预留JSONB扩展字段';
COMMENT ON COLUMN data_retention_policy.created_at IS '创建时间';
COMMENT ON COLUMN data_retention_policy.created_by IS '创建人用户ID';
COMMENT ON COLUMN data_retention_policy.updated_at IS '更新时间';
COMMENT ON COLUMN data_retention_policy.updated_by IS '更新人用户ID';
COMMENT ON COLUMN data_retention_policy.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_retention_policy_modify
    BEFORE UPDATE ON data_retention_policy
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 性能优化：部分索引（高频查询优化）
-- ==============================================

-- 1. 预警未读查询 - 家长查看孩子未处理的预警（最高频）
CREATE INDEX idx_alert_unread_handled ON child_alert (child_id, created_at DESC) 
WHERE NOT is_read AND NOT is_handled AND deleted_at IS NULL;

-- 2. 在线设备查询 - 设备状态监控，只关心在线的设备
CREATE INDEX idx_devices_online_active ON devices (user_id, last_online_at DESC) 
WHERE is_online = 1 AND status = 1 AND deleted_at IS NULL;

-- 3. 今日打卡任务查询 - 查看今天的打卡任务列表，只查启用的
CREATE INDEX idx_habit_task_today ON habit_task (child_id, remind_time) 
WHERE status = 1 AND deleted_at IS NULL;

-- 4. 待完成打卡记录 - 查看未完成的打卡
CREATE INDEX idx_habit_record_pending ON habit_record (task_id, complete_date) 
WHERE NOT is_finish AND deleted_at IS NULL;

-- 5. 最近对话查询 - 查看最近的对话消息
CREATE INDEX idx_chat_message_recent ON chat_message (session_id, created_at DESC) 
WHERE deleted_at IS NULL;

-- ==============================================
-- 性能优化：统计汇总表
-- ==============================================

-- 儿童每日统计缓存表
CREATE TABLE child_daily_stats (
    id              BIGSERIAL   NOT NULL,
    child_id        INT         NOT NULL,
    stat_date       DATE        NOT NULL,
    habit_done      INT         DEFAULT 0,
    habit_total     INT         DEFAULT 0,
    points_earned   INT         DEFAULT 0,
    points_used     INT         DEFAULT 0,
    message_count   INT         DEFAULT 0,
    posture_count   INT         DEFAULT 0,
    posture_correct INT         DEFAULT 0,
    online_duration INT         DEFAULT 0,
    created_at      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    deleted_at      TIMESTAMP   DEFAULT NULL,
    CONSTRAINT pk_child_daily_stats PRIMARY KEY (id),
    CONSTRAINT uk_child_daily_stats UNIQUE (child_id, stat_date)
);

CREATE INDEX idx_daily_stats_child ON child_daily_stats (child_id, stat_date DESC);
CREATE INDEX idx_daily_stats_date ON child_daily_stats (stat_date);

COMMENT ON TABLE child_daily_stats IS '儿童每日统计缓存表（汇总前一天数据）';
COMMENT ON COLUMN child_daily_stats.id IS '主键ID';
COMMENT ON COLUMN child_daily_stats.child_id IS '儿童ID';
COMMENT ON COLUMN child_daily_stats.stat_date IS '统计日期';
COMMENT ON COLUMN child_daily_stats.habit_done IS '当日完成打卡数';
COMMENT ON COLUMN child_daily_stats.habit_total IS '当日总打卡数（只统计启用的任务）';
COMMENT ON COLUMN child_daily_stats.points_earned IS '当日通过打卡获得的积分';
COMMENT ON COLUMN child_daily_stats.points_used IS '当日消耗积分（兑换奖励等）';
COMMENT ON COLUMN child_daily_stats.message_count IS '当日对话消息总数';
COMMENT ON COLUMN child_daily_stats.posture_count IS '当日识别到的不良姿态次数';
COMMENT ON COLUMN child_daily_stats.posture_correct IS '当日主动纠正次数';
COMMENT ON COLUMN child_daily_stats.online_duration IS '当日设备在线总时长（秒）';
COMMENT ON COLUMN child_daily_stats.created_at IS '创建时间';
COMMENT ON COLUMN child_daily_stats.updated_at IS '更新时间';
COMMENT ON COLUMN child_daily_stats.deleted_at IS '软删除时间，NULL表示未删除';

-- 触发器
CREATE TRIGGER trg_child_daily_stats_modify
    BEFORE UPDATE ON child_daily_stats
    FOR EACH ROW
    EXECUTE FUNCTION auto_update_modify_time();

-- ==============================================
-- 汇总函数
-- ==============================================

-- 汇总前一天的数据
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
            WHERE DATE(created_at) = p_date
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
            WHERE DATE(cm.created_at) = p_date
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
            WHERE DATE(created_at) = p_date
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
INSERT INTO data_retention_policy (table_name, table_display_name, retention_days, archive_enabled, auto_clean_enabled, clean_batch_size, status)
VALUES
    ('chat_message', '对话消息表', 90, true, true, 1000, 1),
    ('chat_session', '对话会话表', 180, true, true, 500, 1),
    ('child_posture_record', '姿态识别记录表', 30, true, true, 1000, 1),
    ('habit_record', '打卡记录表', 365, false, true, 500, 1),
    ('points_transaction', '积分明细表', 730, true, true, 500, 1),
    ('device_bind_history', '设备绑定历史表', 1095, true, true, 200, 1);

-- ==============================================
-- 业务触发器函数
-- ==============================================

-- 积分一致性检查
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

-- 自动创建儿童积分账户
CREATE OR REPLACE FUNCTION auto_create_child_points()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO child_points (child_id, total_points, used_points)
    VALUES (NEW.id, 0, 0)
    ON CONFLICT (child_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 更新设备配置应用时间
CREATE OR REPLACE FUNCTION update_device_config_apply_time()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.config_version IS DISTINCT FROM OLD.config_version THEN
        NEW.config_apply_at = CURRENT_TIMESTAMP;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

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

COMMENT ON FUNCTION get_child_age IS '获取儿童实际年龄（周岁）';

-- 创建预警记录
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

COMMENT ON FUNCTION create_child_alert IS '创建儿童预警记录的便捷函数';

-- ==============================================
-- 数据补录
-- ==============================================

-- 为已有儿童补录积分账户
INSERT INTO child_points (child_id, total_points, used_points)
SELECT id, 0, 0
FROM child_info
WHERE deleted_at IS NULL
    AND id NOT IN (SELECT child_id FROM child_points WHERE deleted_at IS NULL);

-- 补录最近7天的统计数据（首次上线时执行）
SELECT backfill_daily_stats(CURRENT_DATE - 7);

-- ==============================================
-- 数据库创建完成
-- ==============================================

SELECT 'Database setup completed successfully!' AS status;
