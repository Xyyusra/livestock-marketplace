# Livestock Marketplace

## Overview
This project is an online livestock marketplace built using React for the frontend, Python for the backend, and Oracle for the database. The application allows users to browse, buy, and sell livestock.

## Project Structure
```
livestock-marketplace
├── frontend
│   ├── package.json
│   ├── public
│   │   └── index.html
│   └── src
│       ├── index.jsx
│       ├── App.jsx
│       ├── components
│       │   ├── Navbar.jsx
│       │   └── ListingCard.jsx
│       ├── pages
│       │   ├── Home.jsx
│       │   ├── Listing.jsx
│       │   └── Dashboard.jsx
│       ├── services
│       │   └── api.js
│       └── styles
│           └── main.css
├── backend
│   ├── app
│   │   ├── main.py
│   │   ├── api
│   │   │   ├── routes.py
│   │   │   └── auth.py
│   │   ├── models
│   │   │   └── livestock.py
│   │   ├── db
│   │   │   └── oracle_client.py
│   │   └── config.py
│   ├── requirements.txt
│   └── Dockerfile
├── db
│   ├── schema
│   │   ├── create_tables.sql
│   │   └── procedures.sql
│   ├── seed
│   │   └── seed_data.sql
│   └── migrations
│       └── README.md
├── infra
│   ├── docker-compose.yml
│   └── oracle
│       └── README.md
├── .gitignore
└── README.md
```

## Setup Instructions

### 1. Set up Oracle Database
Ensure you have Oracle Database installed and running. You can use Docker to run an Oracle Database container.

### 2. Create Database Schema
- Connect to the Oracle database using SQL*Plus or any SQL client.
- Run the following command to create tables:
  ```
  @/path/to/livestock-marketplace/db/schema/create_tables.sql
  ```
- Run the following command to create procedures:
  ```
  @/path/to/livestock-marketplace/db/schema/procedures.sql
  ```

### 3. Seed Initial Data
- Run the following command to seed data:
  ```
  @/path/to/livestock-marketplace/db/seed/seed_data.sql
  ```

### 4. Connect Backend to Database
- Update `backend/app/config.py` with your Oracle database connection details.
- Install required Python packages:
  ```
  pip install -r backend/requirements.txt
  ```
- Run the backend server:
  ```
  python backend/app/main.py
  ```

### 5. Connect Frontend to Backend
- Update `frontend/src/services/api.js` with the backend API URL.
- Install required Node packages:
  ```
  npm install
  ```
- Start the frontend application:
  ```
  npm start
  ```

### 6. Run Docker Compose (if using Docker)
- Navigate to the `infra` directory and run:
  ```
  docker-compose up
  ```

## Conclusion
This structure and these commands will help you set up your online livestock marketplace project effectively.