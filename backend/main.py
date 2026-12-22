import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai

load_dotenv()

app = FastAPI(title="Campus Buddy API")

allowed_origins = ["http://localhost:5173"]
frontend_url = os.getenv("FRONTEND_URL")
if frontend_url:
    allowed_origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

api_key = os.getenv("GEMINI_API_KEY")
client = genai.Client(api_key=api_key) if api_key else None

class GoalRequest(BaseModel):
    target_role: str
    current_skills: str

@app.get("/")
def read_root():
    return {"status": "Campus Buddy Backend is running!"}

@app.post("/api/roadmap")
def generate_roadmap(req: GoalRequest):
    if client is None:
        raise HTTPException(
            status_code=503,
            detail="Roadmap generation is not configured. Set GEMINI_API_KEY.",
        )

    prompt = (
        f"Create a concise 4-week learning roadmap for a college student "
        f"targeting '{req.target_role}' who already knows: {req.current_skills}."
    )
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=prompt,
    )
    return {"roadmap": response.text}