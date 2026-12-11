-- +goose Up
-- 核心所有权链外键。
-- 先清理孤儿行，再加 NOT VALID 约束并校验，避免长时间锁表。
-- 全部 ON DELETE RESTRICT ON UPDATE CASCADE，禁止级联删除。

-- ---------- 孤儿清理 ----------
DELETE FROM habit_record hr
WHERE NOT EXISTS (SELECT 1 FROM habit_task t WHERE t.id = hr.task_id);

DELETE FROM habit_task t
WHERE NOT EXISTS (SELECT 1 FROM child_info c WHERE c.id = t.child_id);

DELETE FROM points_transaction p
WHERE NOT EXISTS (SELECT 1 FROM child_info c WHERE c.id = p.child_id);

DELETE FROM child_points p
WHERE NOT EXISTS (SELECT 1 FROM child_info c WHERE c.id = p.child_id);

UPDATE devices d SET child_id = NULL
WHERE d.child_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM child_info c WHERE c.id = d.child_id);

UPDATE devices d SET user_id = NULL
WHERE d.user_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = d.user_id);

DELETE FROM child_info c
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE u.id = c.user_id);

-- ---------- 约束 ----------
ALTER TABLE child_info
    ADD CONSTRAINT fk_child_info_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE devices
    ADD CONSTRAINT fk_devices_user
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE devices
    ADD CONSTRAINT fk_devices_child
    FOREIGN KEY (child_id) REFERENCES child_info(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE habit_task
    ADD CONSTRAINT fk_habit_task_child
    FOREIGN KEY (child_id) REFERENCES child_info(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE habit_record
    ADD CONSTRAINT fk_habit_record_task
    FOREIGN KEY (task_id) REFERENCES habit_task(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE child_points
    ADD CONSTRAINT fk_child_points_child
    FOREIGN KEY (child_id) REFERENCES child_info(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

ALTER TABLE points_transaction
    ADD CONSTRAINT fk_points_transaction_child
    FOREIGN KEY (child_id) REFERENCES child_info(id)
    ON DELETE RESTRICT ON UPDATE CASCADE
    NOT VALID;

-- ---------- 校验 ----------
ALTER TABLE child_info VALIDATE CONSTRAINT fk_child_info_user;
ALTER TABLE devices VALIDATE CONSTRAINT fk_devices_user;
ALTER TABLE devices VALIDATE CONSTRAINT fk_devices_child;
ALTER TABLE habit_task VALIDATE CONSTRAINT fk_habit_task_child;
ALTER TABLE habit_record VALIDATE CONSTRAINT fk_habit_record_task;
ALTER TABLE child_points VALIDATE CONSTRAINT fk_child_points_child;
ALTER TABLE points_transaction VALIDATE CONSTRAINT fk_points_transaction_child;

-- +goose Down
-- 回滚核心外键
ALTER TABLE points_transaction DROP CONSTRAINT IF EXISTS fk_points_transaction_child;
ALTER TABLE child_points DROP CONSTRAINT IF EXISTS fk_child_points_child;
ALTER TABLE habit_record DROP CONSTRAINT IF EXISTS fk_habit_record_task;
ALTER TABLE habit_task DROP CONSTRAINT IF EXISTS fk_habit_task_child;
ALTER TABLE devices DROP CONSTRAINT IF EXISTS fk_devices_child;
ALTER TABLE devices DROP CONSTRAINT IF EXISTS fk_devices_user;
ALTER TABLE child_info DROP CONSTRAINT IF EXISTS fk_child_info_user;
