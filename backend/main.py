"""BriefReady Apex FastAPI application entrypoint."""

import os

from api.routes import events, make_router
from config import (
    FRONTEND_DIST,
    GROQ_MODEL,
    MODEL,
    ORIGINS,
    deployment_model,
    gemini_key,
    groq_key,
    parse_origins,
)
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from providers.gemini import ProviderError, extract_gemini
from providers.groq import extract_groq

# Re-exported for compatibility with existing imports and tests.
__all__ = [
    "app",
    "events",
    "MODEL",
    "GROQ_MODEL",
    "ORIGINS",
    "ProviderError",
    "deployment_model",
    "parse_origins",
    "gemini_key",
    "groq_key",
    "extract",
    "extract_groq",
]


async def extract(text: str):
    return await extract_gemini(text, MODEL)


app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.include_router(
    make_router(
        extract_fn=lambda: extract,
        get_model=lambda: MODEL,
        get_origins=lambda: ORIGINS,
    )
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    res = await call_next(request)
    res.headers.setdefault("Referrer-Policy", "no-referrer")
    res.headers.setdefault("X-Content-Type-Options", "nosniff")
    return res


app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINS,
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)

if os.getenv("SERVE_FRONTEND") == "true":
    app.mount(
        "/",
        StaticFiles(directory=FRONTEND_DIST, html=True),
        name="ui",
    )
