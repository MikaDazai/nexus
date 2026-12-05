"""Small server-side page metadata fetcher for public HTTP(S) pages.

This service deliberately does not render JavaScript, follow redirects, or bypass
site controls. Keep it private while developing and review each site's terms.
"""

from __future__ import annotations

import ipaddress
import os
import socket
import time
from collections import defaultdict
from urllib.parse import urlparse

import httpx
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, HttpUrl

app = FastAPI(title="NEXUS WebScraper", version="0.1.0")
allowed_origins = [item.strip() for item in os.getenv("SCRAPER_ALLOWED_ORIGINS", "http://localhost:3000").split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)

MAX_BYTES = 2 * 1024 * 1024
MIN_REQUEST_INTERVAL = 5.0
last_request: dict[str, float] = defaultdict(float)


class CheckRequest(BaseModel):
    url: HttpUrl


def ensure_public_host(hostname: str) -> None:
    """Reject local names and any host that resolves to a non-public IP."""
    if hostname.lower() in {"localhost", "localhost.localdomain"} or hostname.endswith((".local", ".internal", ".localhost")):
        raise HTTPException(status_code=400, detail="Private network hosts are not allowed.")
    try:
        addresses = {entry[4][0] for entry in socket.getaddrinfo(hostname, None, type=socket.SOCK_STREAM)}
    except socket.gaierror as exc:
        raise HTTPException(status_code=400, detail="The source host could not be resolved.") from exc
    if not addresses:
        raise HTTPException(status_code=400, detail="The source host has no public address.")
    for address in addresses:
        parsed = ipaddress.ip_address(address)
        if not parsed.is_global:
            raise HTTPException(status_code=400, detail="Private network hosts are not allowed.")


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.post("/check")
async def check_page(payload: CheckRequest, request: Request) -> dict[str, str]:
    parsed = urlparse(str(payload.url))
    if parsed.scheme not in {"http", "https"} or not parsed.hostname:
        raise HTTPException(status_code=400, detail="Only public HTTP and HTTPS pages are supported.")
    ensure_public_host(parsed.hostname)

    client_key = request.client.host if request.client else "unknown"
    now = time.monotonic()
    if now - last_request[client_key] < MIN_REQUEST_INTERVAL:
        raise HTTPException(status_code=429, detail="Please wait before checking another page.")
    last_request[client_key] = now

    try:
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(10.0),
            follow_redirects=False,
            headers={"User-Agent": "NEXUS-Personal-Workspace/0.1 (+public-page metadata fetcher)"},
        ) as client:
            async with client.stream("GET", str(payload.url)) as response:
                if 300 <= response.status_code < 400:
                    raise HTTPException(status_code=400, detail="Redirects are not followed. Add the final public URL instead.")
                response.raise_for_status()
                content_type = response.headers.get("content-type", "").lower()
                if "text/html" not in content_type and "application/xhtml+xml" not in content_type:
                    raise HTTPException(status_code=415, detail="This source did not return an HTML page.")
                length = response.headers.get("content-length")
                if length and int(length) > MAX_BYTES:
                    raise HTTPException(status_code=413, detail="This page is larger than the 2 MB limit.")
                body = bytearray()
                async for chunk in response.aiter_bytes():
                    body.extend(chunk)
                    if len(body) > MAX_BYTES:
                        raise HTTPException(status_code=413, detail="This page is larger than the 2 MB limit.")
    except HTTPException:
        raise
    except httpx.TimeoutException as exc:
        raise HTTPException(status_code=504, detail="The source timed out.") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail="The source could not be fetched.") from exc

    soup = BeautifulSoup(bytes(body), "html.parser")
    title = soup.title.get_text(" ", strip=True) if soup.title else parsed.hostname
    for element in soup(["script", "style", "noscript", "svg"]):
        element.decompose()
    excerpt = " ".join(soup.get_text(" ", strip=True).split())[:700]
    return {"title": title[:200], "excerpt": excerpt}
