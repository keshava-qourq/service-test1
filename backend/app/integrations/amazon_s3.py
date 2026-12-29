"""Seam to Amazon S3 (file storage for documents and ticket attachments).

Environment: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION, S3_BUCKET. When
S3_BUCKET is set, files go to that bucket; when it is not set (tests, a laptop), they
are written under MEDIA_ROOT instead, so the app starts either way.

Called only as `from app.integrations import amazon_s3`, never `boto3` directly outside
this module (tests fake this module's functions, not boto3's).
"""

import os
from pathlib import Path


def upload_document(key: str, content: bytes, content_type: str) -> dict:
    """Store an uploaded document or attachment. Returns {"key": str, "size": int}."""
    bucket = os.getenv("S3_BUCKET")
    if bucket:
        import boto3

        client = boto3.client("s3", region_name=os.getenv("AWS_REGION"))
        client.put_object(Bucket=bucket, Key=key, Body=content, ContentType=content_type)
    else:
        root = Path(os.getenv("MEDIA_ROOT", "./media"))
        path = root / key
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content)
    return {"key": key, "size": len(content)}
