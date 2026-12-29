CREATE TABLE IF NOT EXISTS erp_user_stats (
    singleton boolean PRIMARY KEY CHECK (singleton),
    deleted integer NOT NULL DEFAULT 0
);

DO $$
BEGIN
    IF to_regclass('erp_deleted_counts') IS NOT NULL THEN
        INSERT INTO erp_user_stats (singleton, deleted)
        SELECT true, coalesce(sum(total), 0) FROM erp_deleted_counts
        ON CONFLICT (singleton) DO UPDATE
        SET deleted = erp_user_stats.deleted + excluded.deleted;
        DROP TABLE erp_deleted_counts;
    END IF;
END $$;

ALTER TABLE erp_accounts
    DROP COLUMN IF EXISTS plan_tier,
    DROP COLUMN IF EXISTS managed_plan,
    DROP COLUMN IF EXISTS trial_until,
    DROP COLUMN IF EXISTS paid_until,
    DROP COLUMN IF EXISTS requested_tier,
    DROP COLUMN IF EXISTS requested_price;
DROP TABLE IF EXISTS erp_offers, erp_plans;
