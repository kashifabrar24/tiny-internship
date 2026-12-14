import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")

TINYFISH_API_KEY: str = os.getenv("TINYFISH_API_KEY", "").strip()
GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"

TINYFISH_SEARCH_URL = "https://api.search.tinyfish.ai"
TINYFISH_FETCH_URL = "https://api.fetch.tinyfish.ai"
TINYFISH_AGENT_URL = "https://agent.tinyfish.ai/v1/automation/run"

MAX_CANDIDATES_PER_RUN = 8
MAX_AGENT_CALLS_PER_RUN = 3
TINYFISH_CONCURRENCY = 3
GEMINI_CONCURRENCY = 2
FETCH_TIMEOUT_SEC = 40.0
SEARCH_TIMEOUT_SEC = 25.0
AGENT_TIMEOUT_SEC = 90.0
MIN_FETCH_TEXT_CHARS = 400
