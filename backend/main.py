import os
from fastapi import FastAPI
from dotenv import load_dotenv
load_dotenv()
app=FastAPI()
@app.get("/api/health")
def health():
    return dict(status="ok",version="2.0",model_configured=bool(os.getenv("GEMINI_API_KEY")))
