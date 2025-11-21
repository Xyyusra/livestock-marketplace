def get_oracle_connection():
    import cx_Oracle

    # Database connection details
    dsn = cx_Oracle.makedsn('hostname', port, service_name='service_name')
    connection = cx_Oracle.connect(user='username', password='password', dsn=dsn)
    return connection

def execute_query(query, params=None):
    connection = get_oracle_connection()
    cursor = connection.cursor()
    try:
        cursor.execute(query, params or {})
        connection.commit()
        return cursor.fetchall()
    except Exception as e:
        print(f"An error occurred: {e}")
    finally:
        cursor.close()
        connection.close()