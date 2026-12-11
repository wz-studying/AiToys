-- 其余所有权链外键（会话、消息、设备历史、姿态、预警、统计）。
-- 与 00003 一致：先清理孤儿行，再加 NOT VALID 约束并校验。

-- +goose Up

-- ---------- 孤儿清理 ----------
DELETE FROM chat_message m
WHERE NOT EXISTS (SELECT 1 FROM chat_session s WHERE s.id = m.session_id);

DELETE FROM chat_session s
WHERE NOT EXISTS (SELECT 1 FROM child_info c WHERE c.id = s.child_id);

DELETE FROM chat_session s
WHERE NOT EXISTS (SELECT 1 FROM devices d WHERE d.id = s.device_id);

DELETE FROM device_bind_history h
WHERE NOT EXISTS (SELECT 1 FROM devices d WHERE d.id = h.device_id);

DELETE FROM child_posture_record p
WHERE NOT EXISTS (SELECT 1 FROM devices d WHERE d.id = p.device_id);

DELETE FROM child_posture_record p
WHERE NOT EXISTS (SELECT 1 FROM child_info c WHERE c.id = p.child_id);

DELETE FROM child_alert a
WHERE NOT EXISTS (SELECT 1 FROM child_info c WHERE c.id = a.child_id);

DELETE FROM child_alert a
WHERE NOT EXISTS (SELECT 1 FROM devices d WHERE d.id = a.device_id);

DELETE FROM child_daily_stats s
WHERE NOT EXISTS (SELECT 1 FROM child_info c WHERE c.id = s.child_id);

-- ---------- 约束 ----------
ALTER TABLE chat_session
    ADD CONSTRAINT fk_chat_session_device
    FOREIGN KEY (device_id) REFERENCES devices(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE chat_session
    ADD CONSTRAINT fk_chat_session_child
    FOREIGN KEY (child_id) REFERENCES child_info(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE chat_message
    ADD CONSTRAINT fk_chat_message_session
    FOREIGN KEY (session_id) REFERENCES chat_session(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE device_bind_history
    ADD CONSTRAINT fk_device_bind_history_device
    FOREIGN KEY (device_id) REFERENCES devices(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE child_posture_record
    ADD CONSTRAINT fk_child_posture_record_device
    FOREIGN KEY (device_id) REFERENCES devices(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE child_posture_record
    ADD CONSTRAINT fk_child_posture_record_child
    FOREIGN KEY (child_id) REFERENCES child_info(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE child_alert
    ADD CONSTRAINT fk_child_alert_child
    FOREIGN KEY (child_id) REFERENCES child_info(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE child_alert
    ADD CONSTRAINT fk_child_alert_device
    FOREIGN KEY (device_id) REFERENCES devices(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE child_daily_stats
    ADD CONSTRAINT fk_child_daily_stats_child
    FOREIGN KEY (child_id) REFERENCES child_info(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

-- ---------- 校验 ----------
ALTER TABLE chat_session VALIDATE CONSTRAINT fk_chat_session_device;
ALTER TABLE chat_session VALIDATE CONSTRAINT fk_chat_session_child;
ALTER TABLE chat_message VALIDATE CONSTRAINT fk_chat_message_session;
ALTER TABLE device_bind_history VALIDATE CONSTRAINT fk_device_bind_history_device;
ALTER TABLE child_posture_record VALIDATE CONSTRAINT fk_child_posture_record_device;
ALTER TABLE child_posture_record VALIDATE CONSTRAINT fk_child_posture_record_child;
ALTER TABLE child_alert VALIDATE CONSTRAINT fk_child_alert_child;
ALTER TABLE child_alert VALIDATE CONSTRAINT fk_child_alert_device;
ALTER TABLE child_daily_stats VALIDATE CONSTRAINT fk_child_daily_stats_child;

-- +goose Down
ALTER TABLE child_daily_stats DROP CONSTRAINT IF EXISTS fk_child_daily_stats_child;
ALTER TABLE child_alert DROP CONSTRAINT IF EXISTS fk_child_alert_device;
ALTER TABLE child_alert DROP CONSTRAINT IF EXISTS fk_child_alert_child;
ALTER TABLE child_posture_record DROP CONSTRAINT IF EXISTS fk_child_posture_record_child;
ALTER TABLE child_posture_record DROP CONSTRAINT IF EXISTS fk_child_posture_record_device;
ALTER TABLE device_bind_history DROP CONSTRAINT IF EXISTS fk_device_bind_history_device;
ALTER TABLE chat_message DROP CONSTRAINT IF EXISTS fk_chat_message_session;
ALTER TABLE chat_session DROP CONSTRAINT IF EXISTS fk_chat_session_child;
ALTER TABLE chat_session DROP CONSTRAINT IF EXISTS fk_chat_session_device;
