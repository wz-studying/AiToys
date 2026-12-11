-- 软删除父行保护：子行写入时父行必须存在且未软删除。
-- 外键只校验行存在，不校验 deleted_at。

-- +goose Up
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION check_parent_not_deleted()
RETURNS TRIGGER AS $$
DECLARE
    parent_table TEXT := TG_ARGV[0];
    deleted      TIMESTAMPTZ;
    exists_row   BOOLEAN;
BEGIN
    EXECUTE format('SELECT deleted_at, true FROM %I WHERE id = $1', parent_table)
        INTO deleted, exists_row USING NEW.child_id;
    IF NOT COALESCE(exists_row, false) THEN
        RAISE EXCEPTION '%: 父行 % (%) 不存在', TG_NAME, parent_table, NEW.child_id;
    END IF;
    IF deleted IS NOT NULL THEN
        RAISE EXCEPTION '%: 父行 % (%) 已软删除，禁止写入子行', TG_NAME, parent_table, NEW.child_id;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;
-- +goose StatementEnd

CREATE TRIGGER trg_habit_task_parent_alive
    BEFORE INSERT OR UPDATE OF child_id ON habit_task
    FOR EACH ROW EXECUTE FUNCTION check_parent_not_deleted('child_info');

CREATE TRIGGER trg_points_transaction_parent_alive
    BEFORE INSERT ON points_transaction
    FOR EACH ROW EXECUTE FUNCTION check_parent_not_deleted('child_info');

CREATE TRIGGER trg_child_points_parent_alive
    BEFORE INSERT ON child_points
    FOR EACH ROW EXECUTE FUNCTION check_parent_not_deleted('child_info');

-- +goose Down
DROP TRIGGER IF EXISTS trg_child_points_parent_alive ON child_points;
DROP TRIGGER IF EXISTS trg_points_transaction_parent_alive ON points_transaction;
DROP TRIGGER IF EXISTS trg_habit_task_parent_alive ON habit_task;
DROP FUNCTION IF EXISTS check_parent_not_deleted();
