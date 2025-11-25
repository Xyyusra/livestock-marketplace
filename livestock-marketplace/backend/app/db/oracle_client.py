# backend/app/db/oracle_client.py
import cx_Oracle
from contextlib import contextmanager
from typing import Dict, List, Optional
import os

class OracleClient:
    """Oracle Database client with connection pooling"""
    
    def __init__(self, user: str, password: str, dsn: str):
        self.user = user
        self.password = password
        self.dsn = dsn
        self.pool = None
        
    def init_pool(self, min_conn: int = 2, max_conn: int = 10):
        """Initialize connection pool"""
        try:
            self.pool = cx_Oracle.SessionPool(
                user=self.user,
                password=self.password,
                dsn=self.dsn,
                min=min_conn,
                max=max_conn,
                increment=1,
                threaded=True,
                getmode=cx_Oracle.SPOOL_ATTRVAL_WAIT
            )
            print(f"✓ Database connection pool created ({min_conn}-{max_conn} connections)")
            return True
        except cx_Oracle.DatabaseError as e:
            error, = e.args
            print(f"✗ Database connection failed: {error.message}")
            raise
    
    @contextmanager
    def get_connection(self):
        """Get connection from pool - use as context manager"""
        if self.pool is None:
            self.init_pool()
        
        connection = self.pool.acquire()
        try:
            yield connection
        except cx_Oracle.DatabaseError as e:
            connection.rollback()
            error, = e.args
            print(f"Database error: {error.message}")
            raise
        finally:
            self.pool.release(connection)
    
    def execute_query(self, query: str, params: Dict = None) -> List[Dict]:
        """Execute SELECT query and return list of dictionaries"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            try:
                cursor.execute(query, params or {})
                
                # Get column names
                columns = [col[0].lower() for col in cursor.description]
                
                # Convert rows to dictionaries
                results = []
                for row in cursor:
                    results.append(dict(zip(columns, row)))
                
                return results
            finally:
                cursor.close()
    
    def execute_one(self, query: str, params: Dict = None) -> Optional[Dict]:
        """Execute SELECT query and return single result"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            try:
                cursor.execute(query, params or {})
                
                row = cursor.fetchone()
                if row is None:
                    return None
                
                columns = [col[0].lower() for col in cursor.description]
                return dict(zip(columns, row))
            finally:
                cursor.close()
    
    def execute_insert(self, query: str, params: Dict = None) -> int:
        """Execute INSERT and return generated ID"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            try:
                # Create variable to hold returned ID
                id_var = cursor.var(cx_Oracle.NUMBER)
                params_copy = params.copy() if params else {}
                params_copy['returning_id'] = id_var
                
                cursor.execute(query, params_copy)
                conn.commit()
                
                # Return the generated ID
                return int(id_var.getvalue()[0]) if id_var.getvalue() else None
            except cx_Oracle.DatabaseError as e:
                conn.rollback()
                raise
            finally:
                cursor.close()
    
    def execute_update(self, query: str, params: Dict = None) -> int:
        """Execute UPDATE query and return number of affected rows"""
        with self.get_connection() as conn:
            cursor = conn.cursor()
            try:
                cursor.execute(query, params or {})
                conn.commit()
                return cursor.rowcount
            except cx_Oracle.DatabaseError as e:
                conn.rollback()
                raise
            finally:
                cursor.close()
    
    def execute_delete(self, query: str, params: Dict = None) -> int:
        """Execute DELETE query and return number of affected rows"""
        return self.execute_update(query, params)
    
    def test_connection(self) -> bool:
        """Test database connection"""
        try:
            with self.get_connection() as conn:
                cursor = conn.cursor()
                cursor.execute("SELECT 'Connection successful!' AS message FROM DUAL")
                result = cursor.fetchone()
                cursor.close()
                print(f"✓ {result[0]}")
                return True
        except Exception as e:
            print(f"✗ Connection test failed: {e}")
            return False
    
    def close_pool(self):
        """Close connection pool"""
        if self.pool:
            self.pool.close()
            print("✓ Connection pool closed")

# Global database instance
db_client: Optional[OracleClient] = None

def init_db(user: str, password: str, dsn: str) -> OracleClient:
    """Initialize global database client"""
    global db_client
    db_client = OracleClient(user, password, dsn)
    db_client.init_pool()
    return db_client

def get_db() -> OracleClient:
    """Get global database client"""
    if db_client is None:
        raise RuntimeError("Database not initialized. Call init_db() first.")
    return db_client