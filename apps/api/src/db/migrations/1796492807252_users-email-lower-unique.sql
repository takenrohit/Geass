-- Up Migration
CREATE UNIQUE INDEX users_email_lower_key ON users (lower(email));
-- Down Migration
DROP INDEX users_email_lower_key;