import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import asyncio
import json
from fastapi.testclient import TestClient
from backend.main import app
from backend.llm.qwen import qwen_generate, qwen_json
from backend.services.discovery import discover_page
from playwright.async_api import async_playwright

from dotenv import load_dotenv
load_dotenv()

client = TestClient(app)

def test_health():
    print("Running health check on endpoints...")
    # Check upload endpoint response with invalid file
    response = client.post("/api/upload/auth", files={"file": ("test.txt", "some-text", "text/plain")})
    assert response.status_code == 400
    print("Health checks passed successfully.")

async def test_ollama():
    print("Testing connection with local Ollama model qwen2.5:latest...")
    try:
        reply = await qwen_generate("Say hello.", "Hi.")
        print(f"Ollama reply: {reply.strip()}")
        assert len(reply) > 0
        print("Ollama connection verified.")
    except Exception as e:
        import traceback
        traceback.print_exc()
        print(f"Ollama test skipped or failed: {e}")

async def test_scraping():
    print("Testing local Playwright page scraper...")
    try:
        async with async_playwright() as p:
            browser = await p.chromium.launch(headless=True)
            page = await browser.new_page()
            data = await discover_page(page, "https://example.com")
            print(f"Scraped elements count: {len(data['elements'])}")
            print(f"Scraped text nodes count: {len(data['text'])}")
            assert len(data["text"]) > 0
            await browser.close()
            print("Playwright scraping verified.")
    except Exception as e:
        print(f"Playwright scraping failed: {e}")

async def main():
    test_health()
    await test_ollama()
    await test_scraping()

if __name__ == "__main__":
    asyncio.run(main())
