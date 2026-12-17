import os
import secrets
from pathlib import Path
import torch
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, Field
from config import ModelConfig
from network import ZunoModel

ROOT = Path(__file__).resolve().parent
CHECKPOINT = Path(os.getenv("ZUNO_CHECKPOINT", str(ROOT / "checkpoints" / "zuno.pt")))
GUIDE = ROOT / "data" / "zuno_speaking_guide.txt"
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
app = FastAPI(title="Zuno Model API", version="0.1.0")
model = None
guide = GUIDE.read_text(encoding="utf-8") if GUIDE.exists() else ""

class Message(BaseModel):
    role: str
    content: str = Field(min_length=1, max_length=12000)

class ChatRequest(BaseModel):
    messages: list[Message] = Field(min_length=1, max_length=24)
    max_new_tokens: int = Field(default=160, ge=1, le=400)

@app.on_event("startup")
def load_model():
    global model
    if not CHECKPOINT.exists():
        return
    saved = torch.load(CHECKPOINT, map_location=DEVICE, weights_only=True)
    config = ModelConfig(**saved["config"])
    model = ZunoModel(config).to(DEVICE)
    model.load_state_dict(saved["model"])
    model.eval()

@app.get("/health")
def health():
    return {"service": "zuno-model", "modelLoaded": model is not None}

@app.post("/generate")
def generate(body: ChatRequest, request: Request):
    expected_token = os.getenv("ZUNO_MODEL_TOKEN", "")
    if expected_token and not secrets.compare_digest(
        request.headers.get("authorization", ""), f"Bearer {expected_token}"
    ):
        raise HTTPException(status_code=401, detail="Unauthorized")
    if model is None:
        raise HTTPException(status_code=503, detail="Zuno's model has not been trained and loaded.")
    turns = []
    for message in body.messages:
        role = "Zuno" if message.role == "assistant" else "User"
        turns.append(f"{role}: {message.content}")
    prompt = guide + "\n\n" + "\n".join(turns) + "\nZuno:"
    encoded = [model.config.bos_id, *prompt.encode("utf-8")]
    tokens = torch.tensor([encoded], dtype=torch.long, device=DEVICE)
    with torch.inference_mode():
        output = model.generate(tokens, max_new_tokens=body.max_new_tokens)
    generated = output[0, len(encoded):].tolist()
    answer = bytes(t for t in generated if 0 <= t <= 255).decode("utf-8", errors="replace")
    return {"text": answer.split("\nUser:", 1)[0].strip()}
