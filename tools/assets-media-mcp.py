# /// script
# requires-python = ">=3.11"
# dependencies = ["mcp==1.30.0", "httpx==0.28.1", "beautifulsoup4==4.14.3"]
# ///
"""Read-only, keyless game asset discovery. Run with uv run --script."""
from typing import Annotated, Literal

import httpx
from bs4 import BeautifulSoup
from mcp.server.fastmcp import FastMCP
from pydantic import Field

mcp = FastMCP("raptor-media", log_level="WARNING")
Query = Annotated[str, Field(min_length=1, max_length=128, pattern=r"\S")]
Limit = Annotated[int, Field(ge=1, le=12)]


async def get(url: str, **params):
    async with httpx.AsyncClient(timeout=16, headers={
        "User-Agent": "RaptorDriveAssetResearch/1.0 (local game asset search)"
    }) as client:
        response = await client.get(url, params=params)
        response.raise_for_status()
        return response


@mcp.tool()
async def openverse_search(query: Query, kind: Literal["images", "audio"],
                           license: Literal["cc0", "by", "pdm"] = "cc0",
                           source: str | None = None, limit: Limit = 5) -> list[dict]:
    """Search photos or sounds, default CC0. Optional source like wikimedia, flickr or freesound. Verify the landing page."""
    data = (await get(f"https://api.openverse.org/v1/{kind}/", q=query,
                      license=license, page_size=limit, **({"source": source} if source else {}))).json()
    keys = ("title", "creator", "creator_url", "source", "license", "license_version",
            "license_url", "foreign_landing_url", "url", "thumbnail", "duration",
            "filetype", "width", "height")
    return [{k: row[k] for k in keys if row.get(k)} for row in data["results"]
            if row.get("license") == license][:limit]


@mcp.tool()
async def nasa_search(query: Query, kind: Literal["image", "audio"] = "image",
                      limit: Limit = 5) -> list[dict]:
    """NASA archive for visual or audio references. Check NASA media guidelines and credits."""
    data = (await get("https://images-api.nasa.gov/search", q=query, media_type=kind,
                      page_size=limit)).json()
    rows = []
    for item in data["collection"]["items"][:limit]:
        entry = item["data"][0]
        preview = next((link["href"] for link in item.get("links", []) if link.get("rel") == "preview"), None)
        rows.append({"title": entry["title"], "preview": preview, "credit": entry.get("photographer"),
                     "center": entry.get("center"), "manifest": item["href"],
                     "page": "https://images.nasa.gov/details/" + entry["nasa_id"]})
    return rows


@mcp.tool()
async def opengameart_search(query: Query, limit: Limit = 5) -> list[dict]:
    """Search OpenGameArt packs, sprites, SFX and models using the site's CC0 filter. Verify each page."""
    base = "https://opengameart.org"
    response = await get(base + "/art-search-advanced", keys=query,
                         **{"field_art_licenses_tid[]": 4})
    html = BeautifulSoup(response.text, "html.parser")
    selected = html.select_one("#edit-field-art-licenses-tid option[selected]")
    if not selected or selected.get_text(strip=True) != "CC0":
        raise ValueError("OpenGameArt CC0 filter unavailable")
    return [{"title": a.get_text(strip=True), "page": base + a["href"]}
            for a in html.select('.art-preview-title a[href^="/content/"]', limit=limit)]


if __name__ == "__main__":
    mcp.run(transport="stdio")
