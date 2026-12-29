"""Seam to SendGrid (reply-notification emails).

Environment: SENDGRID_API_KEY.

Called only as `from app.integrations import sendgrid`, never `sendgrid` (the package)
directly outside this module (tests fake this module's functions, not the SDK's).
"""

import os


def send_reply_notification(to_email: str, ticket_id: str, ticket_subject: str) -> dict:
    """Email the end-user that an agent has replied to their ticket.

    Returns {"accepted": bool, "message_id": str}.
    """
    import sendgrid as sendgrid_sdk
    from sendgrid.helpers.mail import Mail

    message = Mail(
        from_email=os.getenv("SENDGRID_FROM_EMAIL", "support@example.com"),
        to_emails=to_email,
        subject=f"Update on your ticket: {ticket_subject}",
        plain_text_content=(
            f"An agent has replied to your ticket ({ticket_id}). Sign in to view the update."
        ),
    )
    client = sendgrid_sdk.SendGridAPIClient(os.getenv("SENDGRID_API_KEY"))
    response = client.send(message)
    message_id = ""
    headers = getattr(response, "headers", None)
    if headers:
        message_id = headers.get("X-Message-Id", "") or ""
    return {"accepted": response.status_code < 300, "message_id": message_id}
