
const pool = require("./pool");
const logger = require("../logger");

async function migrate() {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Create accounts table.
    await client.query(`
      CREATE TABLE IF NOT EXISTS accounts (
        id BIGSERIAL PRIMARY KEY,
        name VARCHAR(150) NOT NULL,
        owner_user_id BIGINT NOT NULL UNIQUE
          REFERENCES app_users(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // 2. Add account ownership fields to existing users.
    await client.query(`
      ALTER TABLE app_users
        ADD COLUMN IF NOT EXISTS account_id BIGINT,
        ADD COLUMN IF NOT EXISTS created_by BIGINT;
    `);

    // 3. Add foreign key constraints if they don't exist.
    await client.query(`
      DO $$
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'fk_app_users_account'
        ) THEN
          ALTER TABLE app_users
          ADD CONSTRAINT fk_app_users_account
          FOREIGN KEY (account_id)
          REFERENCES accounts(id)
          ON DELETE CASCADE;
        END IF;

        IF NOT EXISTS (
          SELECT 1 FROM pg_constraint
          WHERE conname = 'fk_app_users_created_by'
        ) THEN
          ALTER TABLE app_users
          ADD CONSTRAINT fk_app_users_created_by
          FOREIGN KEY (created_by)
          REFERENCES app_users(id)
          ON DELETE SET NULL;
        END IF;
      END $$;
    `);

    // 4. Give every existing user a separate account.
    // This is a safe initial backfill because the old schema
    // does not tell us which users belong to which owner.
    await client.query(`
      INSERT INTO accounts (name, owner_user_id)
      SELECT u.name || '''s account', u.id
      FROM app_users u
      WHERE NOT EXISTS (
        SELECT 1
        FROM accounts a
        WHERE a.owner_user_id = u.id
      );
    `);

    // 5. Link existing users to their accounts.
    await client.query(`
      UPDATE app_users u
      SET account_id = a.id
      FROM accounts a
      WHERE a.owner_user_id = u.id
        AND u.account_id IS NULL;
    `);

    // 6. Existing users become owners of their separate accounts.
    await client.query(`
      UPDATE app_users
      SET role = 'admin'
      WHERE account_id IS NOT NULL
        AND created_by IS NULL;
    `);

    // 7. Make account ownership mandatory.
    await client.query(`
      ALTER TABLE app_users
      ALTER COLUMN account_id SET NOT NULL;
    `);

    await client.query(`
      CREATE INDEX IF NOT EXISTS idx_app_users_account_id
      ON app_users(account_id);

      CREATE INDEX IF NOT EXISTS idx_app_users_created_by
      ON app_users(created_by);

      CREATE INDEX IF NOT EXISTS idx_user_files_user_id
      ON user_files(user_id);
    `);

    await client.query("COMMIT");
    logger.info("Database schema migration completed successfully");
  } catch (err) {
    await client.query("ROLLBACK");
    logger.error("Database migration failed", { error: err.message });
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

migrate().catch(() => process.exit(1));
