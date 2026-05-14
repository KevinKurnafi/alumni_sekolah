USE alumni_sekolah;

CREATE TABLE IF NOT EXISTS schools (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  slug VARCHAR(120) NOT NULL UNIQUE,
  type ENUM('sekolah', 'smk', 'sma', 'kampus', 'lembaga') NOT NULL DEFAULT 'sekolah',
  city VARCHAR(120) NULL,
  logo_url VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO schools (id, name, slug, type, city)
VALUES (1, 'Sekolah Demo', 'sekolah-demo', 'sekolah', 'Indonesia')
ON DUPLICATE KEY UPDATE name = VALUES(name);

DROP PROCEDURE IF EXISTS alumnihub_add_column;
DROP PROCEDURE IF EXISTS alumnihub_add_index;

DELIMITER //

CREATE PROCEDURE alumnihub_add_column(
  IN in_table_name VARCHAR(64),
  IN in_column_name VARCHAR(64),
  IN in_statement TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = in_table_name
      AND COLUMN_NAME = in_column_name
  ) THEN
    SET @alumnihub_sql = in_statement;
    PREPARE alumnihub_stmt FROM @alumnihub_sql;
    EXECUTE alumnihub_stmt;
    DEALLOCATE PREPARE alumnihub_stmt;
  END IF;
END//

CREATE PROCEDURE alumnihub_add_index(
  IN in_table_name VARCHAR(64),
  IN in_index_name VARCHAR(64),
  IN in_statement TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.STATISTICS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = in_table_name
      AND INDEX_NAME = in_index_name
  ) THEN
    SET @alumnihub_sql = in_statement;
    PREPARE alumnihub_stmt FROM @alumnihub_sql;
    EXECUTE alumnihub_stmt;
    DEALLOCATE PREPARE alumnihub_stmt;
  END IF;
END//

DELIMITER ;

CALL alumnihub_add_column('users', 'school_id', 'ALTER TABLE users ADD COLUMN school_id INT UNSIGNED NULL AFTER id');
ALTER TABLE users
  MODIFY role ENUM('alumni', 'operator', 'school_admin', 'admin', 'super_admin') NOT NULL DEFAULT 'alumni';
CALL alumnihub_add_index('users', 'idx_users_school_status', 'ALTER TABLE users ADD INDEX idx_users_school_status (school_id, status)');

CALL alumnihub_add_column('posts', 'school_id', 'ALTER TABLE posts ADD COLUMN school_id INT UNSIGNED NULL AFTER id');
CALL alumnihub_add_index('posts', 'idx_posts_school_status_created', 'ALTER TABLE posts ADD INDEX idx_posts_school_status_created (school_id, status, created_at)');

CALL alumnihub_add_column('events', 'school_id', 'ALTER TABLE events ADD COLUMN school_id INT UNSIGNED NULL AFTER id');
CALL alumnihub_add_index('events', 'idx_events_school_date', 'ALTER TABLE events ADD INDEX idx_events_school_date (school_id, event_date)');

CALL alumnihub_add_column('jobs', 'school_id', 'ALTER TABLE jobs ADD COLUMN school_id INT UNSIGNED NULL AFTER id');
CALL alumnihub_add_index('jobs', 'idx_jobs_school_created', 'ALTER TABLE jobs ADD INDEX idx_jobs_school_created (school_id, created_at)');

UPDATE users SET school_id = 1 WHERE school_id IS NULL;
UPDATE posts p JOIN users u ON u.id = p.user_id SET p.school_id = u.school_id WHERE p.school_id IS NULL;
UPDATE events e JOIN users u ON u.id = e.created_by SET e.school_id = u.school_id WHERE e.school_id IS NULL;
UPDATE jobs j JOIN users u ON u.id = j.user_id SET j.school_id = u.school_id WHERE j.school_id IS NULL;

DROP PROCEDURE IF EXISTS alumnihub_add_column;
DROP PROCEDURE IF EXISTS alumnihub_add_index;
