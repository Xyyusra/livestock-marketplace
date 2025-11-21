# Database Migrations Documentation

This directory contains files related to database migrations for the Livestock Marketplace project. 

## Migration Process

1. **Creating Database Schema**: 
   - Use the SQL scripts located in the `db/schema` directory to create the necessary tables and stored procedures in the Oracle database.

2. **Seeding Data**: 
   - After creating the schema, you can seed the database with initial data using the SQL script in the `db/seed` directory.

3. **Version Control**: 
   - Keep track of changes to the database schema by creating migration files in this directory. Each migration file should include a timestamp and a brief description of the changes made.

4. **Running Migrations**: 
   - Migrations can be executed manually by running the SQL scripts in the Oracle database or automated using a migration tool compatible with Oracle.

5. **Rollback Procedures**: 
   - Ensure that each migration has a corresponding rollback procedure to revert changes if necessary.

## Commands for Database Setup

- To create tables:
  `@/path/to/livestock-marketplace/db/schema/create_tables.sql`

- To create procedures:
  `@/path/to/livestock-marketplace/db/schema/procedures.sql`

- To seed initial data:
  `@/path/to/livestock-marketplace/db/seed/seed_data.sql`

## Best Practices

- Always back up your database before running migrations.
- Test migrations in a development environment before applying them to production.
- Document any changes made to the database schema in this README file for future reference.