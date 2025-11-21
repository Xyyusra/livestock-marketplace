# Oracle Database Setup and Configuration for Livestock Marketplace

This document provides instructions for setting up and configuring the Oracle database for the online livestock marketplace project.

## Prerequisites

1. Ensure you have Oracle Database installed and running. You can use Docker to run an Oracle Database container.
2. Have access to SQL*Plus or any SQL client to execute SQL scripts.

## Database Schema Setup

### Create Database Schema

1. Connect to the Oracle database using SQL*Plus or your preferred SQL client.
2. Run the following command to create tables:
   ```
   @/path/to/livestock-marketplace/db/schema/create_tables.sql
   ```
3. Run the following command to create stored procedures:
   ```
   @/path/to/livestock-marketplace/db/schema/procedures.sql
   ```

### Seed Initial Data

To populate the database with initial data, execute the following command:
```
@/path/to/livestock-marketplace/db/seed/seed_data.sql
```

## Connecting the Backend to the Database

1. Update the `backend/app/config.py` file with your Oracle database connection details.
2. Install the required Python packages by running:
   ```
   pip install -r backend/requirements.txt
   ```
3. Start the backend server with the command:
   ```
   python backend/app/main.py
   ```

## Connecting the Frontend to the Backend

1. Update the `frontend/src/services/api.js` file with the backend API URL.
2. Install the required Node packages by navigating to the `frontend` directory and running:
   ```
   npm install
   ```
3. Start the frontend application with the command:
   ```
   npm start
   ```

## Running with Docker Compose

If you are using Docker, navigate to the `infra` directory and run:
```
docker-compose up
```
This command will start all services defined in the `docker-compose.yml` file.

## Conclusion

Following these steps will help you successfully set up and configure the Oracle database for the livestock marketplace project, ensuring proper connectivity between the frontend and backend components.