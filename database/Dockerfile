# Use the official MySQL 8.0 image
FROM mysql:8.0

# Set environment variables for MySQL root password, database name, user, and password
# These will be used by the Node.js application to connect to the database.
ENV MYSQL_ROOT_PASSWORD=root_password
ENV MYSQL_DATABASE=myapp_db
ENV MYSQL_USER=app_user
ENV MYSQL_PASSWORD=app_password

# Copy the initialization script into the Docker entrypoint directory.
# This script will be executed automatically when the MySQL container starts for the first time.
COPY init.sql /docker-entrypoint-initdb.d/

# Expose the default MySQL port
EXPOSE 3306
