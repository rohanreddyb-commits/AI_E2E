import sys
import os
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

import shutil
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from backend.routers import run, ws, chat

app = FastAPI(
    title="Agentic E2E Testing Platform",
    version="1.0.0"
)

# CORS setup to allow frontend communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

AUTH_DIR = os.getenv("AUTH_DIR", "./auth")
os.makedirs(AUTH_DIR, exist_ok=True)

# Include Sub-routers
app.include_router(run.router, prefix="/api", tags=["Runs"])
app.include_router(ws.router, tags=["WebSockets"])
app.include_router(chat.router, prefix="/api", tags=["AI Chat"])

@app.post("/api/upload/auth")
async def upload_auth_state(file: UploadFile = File(...)):
    """
    POST /api/upload/auth
    Saves the uploaded Playwright storageState JSON file.
    """
    if not file.filename.endswith(".json"):
        raise HTTPException(status_code=400, detail="Only JSON files are supported")
        
    file_path = os.path.join(AUTH_DIR, file.filename)
    try:
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
        return {"storageStatePath": file_path}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to save auth state: {str(e)}")
