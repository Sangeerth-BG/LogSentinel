"""
LogSentinel Authentication & Security Module
Handles password hashing (PBKDF2-HMAC-SHA256 with salt), token generation/validation,
and tenant client-isolation checks.
"""
import os
import hmac
import hashlib
import secrets
import json
import base64
import time
from typing import Optional, Dict, Any
from fastapi import HTTPException, Security, status, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from database import get_db

SECRET_KEY = os.environ.get("LOGSENTINEL_SECRET", "ls-sec-prod-token-super-secret-key-2026-hackathon")
TOKEN_EXPIRY_SECONDS = 86400 * 7  # 7 days

security_bearer = HTTPBearer(auto_error=False)

def hash_password(password: str) -> tuple[str, str]:
    """Hashes a password with a cryptographically secure random salt using PBKDF2-SHA256."""
    salt = secrets.token_hex(16)
    key = hashlib.pbkdf2_hmac(
        'sha256',
        password.encode('utf-8'),
        salt.encode('utf-8'),
        100000
    )
    return key.hex(), salt

def verify_password(plain_password: str, salt: str, password_hash: str) -> bool:
    """Verifies a password against the stored salt and hash."""
    new_key = hashlib.pbkdf2_hmac(
        'sha256',
        plain_password.encode('utf-8'),
        salt.encode('utf-8'),
        100000
    )
    return hmac.compare_digest(new_key.hex(), password_hash)

def create_access_token(payload: Dict[str, Any]) -> str:
    """Generates an HMAC-SHA256 signed bearer token."""
    data = payload.copy()
    data["exp"] = int(time.time()) + TOKEN_EXPIRY_SECONDS
    encoded_payload = base64.urlsafe_b64encode(json.dumps(data).encode()).decode()
    signature = hmac.new(SECRET_KEY.encode(), encoded_payload.encode(), hashlib.sha256).hexdigest()
    return f"{encoded_payload}.{signature}"

def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Validates an HMAC-SHA256 signed bearer token."""
    try:
        parts = token.split(".")
        if len(parts) != 2:
            return None
        encoded_payload, signature = parts
        expected_sig = hmac.new(SECRET_KEY.encode(), encoded_payload.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected_sig):
            return None
        
        payload_bytes = base64.urlsafe_b64decode(encoded_payload.encode())
        data = json.loads(payload_bytes.decode())
        
        if data.get("exp", 0) < int(time.time()):
            return None  # expired
        return data
    except Exception:
        return None

def get_current_user(credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_bearer)) -> Dict[str, Any]:
    """Dependency that extracts and verifies current user and client tenant."""
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please log in to your LogSentinel account.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = credentials.credentials
    payload = decode_access_token(token)
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired session token. Please log in again.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    user_id = payload.get("user_id")
    client_id = payload.get("client_id")
    
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("""
        SELECT u.id, u.client_id, u.email, u.full_name, u.role, c.org_name, c.plan
        FROM users u
        JOIN clients c ON u.client_id = c.id
        WHERE u.id = ? AND u.client_id = ?
    """, (user_id, client_id))
    row = cursor.fetchone()
    conn.close()
    
    if not row:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account or organization no longer exists.",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    return {
        "id": row["id"],
        "client_id": row["client_id"],
        "email": row["email"],
        "full_name": row["full_name"],
        "role": row["role"],
        "org_name": row["org_name"],
        "plan": row["plan"]
    }

def require_admin(current_user: Dict[str, Any] = Depends(get_current_user)) -> Dict[str, Any]:
    """Enforces administrator role."""
    if current_user.get("role") != "Administrator":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Administrative privileges required to perform this action."
        )
    return current_user
