import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai

load_dotenv()

app = FastAPI(title="Campus Buddy API")

# Allow your React frontend to talk to FastAPI
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

class GoalRequest(BaseModel):
    target_role: str
    current_skills: str

@app.get("/")
def read_root():
    return {"status": "Campus Buddy Backend is running!"}

@app.post("/api/roadmap")
def generate_roadmap(req: GoalRequest):
    prompt = (
        f"Create a concise 4-week learning roadmap for a college student "
        f"targeting '{req.target_role}' who already knows: {req.current_skills}."
    )
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=prompt,
    )
    return {"roadmap": response.text}