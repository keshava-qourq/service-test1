"""API error codes: one constant per error an endpoint can return.

Each constant pairs the HTTP status code with a short message. A route declares its
errors in `responses=` (`error.response()`) so the OpenAPI document lists them; the
handler that implements the route raises them with `raise error.as_exception()`.
"""

from dataclasses import dataclass

from fastapi import HTTPException, status


@dataclass(frozen=True)
class ApiError:
    status_code: int
    message: str

    def as_exception(self) -> HTTPException:
        return HTTPException(self.status_code, self.message)

    def response(self) -> dict[int, dict[str, str]]:
        return {self.status_code: {"description": self.message}}


EMAIL_ALREADY_REGISTERED = ApiError(
    status.HTTP_409_CONFLICT, "This email address is already registered."
)

INVALID_CREDENTIALS = ApiError(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password.")

ACCOUNT_NOT_ACTIVE = ApiError(status.HTTP_403_FORBIDDEN, "This account is not active.")

NOT_PERMITTED = ApiError(status.HTTP_403_FORBIDDEN, "Your role does not allow this action.")

NOT_SIGNED_IN = ApiError(
    status.HTTP_401_UNAUTHORIZED, "Sign in first, or your session has expired."
)

NOT_AUTHENTICATED = ApiError(status.HTTP_401_UNAUTHORIZED, "Sign in first.")

USER_NOT_FOUND = ApiError(status.HTTP_404_NOT_FOUND, "No such user.")

TICKET_NOT_FOUND = ApiError(status.HTTP_404_NOT_FOUND, "No such ticket.")

TICKET_ACCESS_DENIED = ApiError(status.HTTP_403_FORBIDDEN, "You may only view a ticket you raised.")

FILE_TYPE_NOT_ALLOWED = ApiError(
    status.HTTP_422_UNPROCESSABLE_ENTITY,
    "This file type is not allowed. Allowed types: png, jpg, jpeg, gif, pdf, doc, docx, "
    "txt, csv, zip.",
)

FILE_TOO_LARGE = ApiError(
    status.HTTP_422_UNPROCESSABLE_ENTITY,
    "This file exceeds the maximum allowed size of 10 MB.",
)

ATTACHMENT_NOT_FOUND = ApiError(status.HTTP_404_NOT_FOUND, "No such attachment.")

ATTACHMENT_ACCESS_DENIED = ApiError(
    status.HTTP_403_FORBIDDEN, "You may only download an attachment on a ticket you can access."
)
