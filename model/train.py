import argparse
import json
import random
from pathlib import Path
import torch
import torch.nn.functional as F
from config import ModelConfig
from network import ZunoModel

ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
OUT = ROOT / "checkpoints"

def load_training_text():
    # The speaking guide is a behavior specification, not language-model training text.
    # Keep its established filename and load only separate corpus .txt files here.
    chunks = [
        p.read_text(encoding="utf-8")
        for p in DATA.rglob("*.txt")
        if p.name != "zuno_speaking_guide.txt"
    ]
    examples = DATA / "conversations.jsonl"
    if examples.exists():
        for line in examples.read_text(encoding="utf-8").splitlines():
            if line.strip():
                item = json.loads(line)
                chunks.append(f"User: {item['user']}\nZuno: {item['assistant']}\n")
    if not chunks:
        raise SystemExit("Add .txt files or conversations.jsonl under model/data/.")
    ids = []
    for chunk in chunks:
        ids.extend([256, *chunk.encode("utf-8"), 257])
    return torch.tensor(ids, dtype=torch.long)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--steps", type=int, default=5000)
    parser.add_argument("--batch-size", type=int, default=16)
    parser.add_argument("--learning-rate", type=float, default=3e-4)
    parser.add_argument("--device", default="cuda" if torch.cuda.is_available() else "cpu")
    args = parser.parse_args()
    torch.manual_seed(42)
    random.seed(42)
    config = ModelConfig()
    data = load_training_text()
    if len(data) <= config.context_length + 1:
        raise SystemExit("Not enough training text to start. Add a much larger corpus.")
    device = torch.device(args.device)
    model = ZunoModel(config).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    print(f"Training from random weights on {device}; corpus bytes: {len(data):,}")
    print(f"Parameters: {sum(p.numel() for p in model.parameters()):,}")
    model.train()
    for step in range(1, args.steps + 1):
        starts = torch.randint(0, len(data) - config.context_length - 1, (args.batch_size,))
        x = torch.stack([data[i:i + config.context_length] for i in starts]).to(device)
        y = torch.stack([data[i + 1:i + config.context_length + 1] for i in starts]).to(device)
        logits = model(x)
        loss = F.cross_entropy(logits.reshape(-1, config.vocab_size), y.reshape(-1))
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
        if step % 100 == 0:
            print(f"step {step}/{args.steps} loss={loss.item():.4f}")
    OUT.mkdir(parents=True, exist_ok=True)
    torch.save({"config": config.__dict__, "model": model.cpu().state_dict()}, OUT / "zuno.pt")
    print(f"Saved checkpoint: {OUT / 'zuno.pt'}")

if __name__ == "__main__":
    main()
