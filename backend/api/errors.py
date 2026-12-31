from fastapi.responses import JSONResponse


def problem(code: str, message: str, status: int = 400) -> JSONResponse:
    return JSONResponse(
        {"error": {"code": code, "message": message, "retryable": status >= 429}},
        status_code=status,
    )
