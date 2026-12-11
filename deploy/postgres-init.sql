\getenv app_password BUILDLY_DB_APP_PASSWORD
CREATE ROLE buildly_app LOGIN PASSWORD :'app_password';
