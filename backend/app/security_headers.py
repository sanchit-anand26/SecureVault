from starlette.middleware.base import BaseHTTPMiddleware

API_HEADERS = {
    # Responses hold ciphertext and auth data, so nothing should be cached.
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Strict-Transport-Security": "max-age=31536000",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
}
# The API only returns JSON, so it never needs to load or embed anything.
JSON_ONLY_CSP = "default-src 'none'; frame-ancestors 'none'"
# The interactive docs load scripts and styles, so the strict CSP would break them.
DOC_PATHS = ("/docs", "/redoc", "/openapi.json")


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request, call_next):
        response = await call_next(request)
        for name, value in API_HEADERS.items():
            response.headers.setdefault(name, value)
        if not request.url.path.startswith(DOC_PATHS):
            response.headers.setdefault("Content-Security-Policy", JSON_ONLY_CSP)
        return response
