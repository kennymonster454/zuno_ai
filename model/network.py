import torch
from torch import nn
from config import ModelConfig

class ZunoModel(nn.Module):
    """Small decoder-only Transformer initialized from random weights."""
    def __init__(self, config: ModelConfig):
        super().__init__()
        self.config = config
        self.token_embedding = nn.Embedding(config.vocab_size, config.width)
        self.position_embedding = nn.Embedding(config.context_length, config.width)
        layer = nn.TransformerEncoderLayer(
            d_model=config.width, nhead=config.heads,
            dim_feedforward=config.width * 4, dropout=config.dropout,
            activation="gelu", batch_first=True, norm_first=True,
        )
        self.blocks = nn.TransformerEncoder(layer, num_layers=config.layers)
        self.final_norm = nn.LayerNorm(config.width)
        self.output = nn.Linear(config.width, config.vocab_size, bias=False)
        self.output.weight = self.token_embedding.weight

    def forward(self, tokens):
        _, length = tokens.shape
        if length > self.config.context_length:
            raise ValueError("Input exceeds model context length.")
        positions = torch.arange(length, device=tokens.device)
        hidden = self.token_embedding(tokens) + self.position_embedding(positions)[None, :, :]
        mask = torch.triu(torch.ones(length, length, device=tokens.device, dtype=torch.bool), diagonal=1)
        hidden = self.blocks(hidden, mask=mask)
        return self.output(self.final_norm(hidden))

    @torch.inference_mode()
    def generate(self, tokens, max_new_tokens=160, temperature=0.8, top_k=40):
        self.eval()
        for _ in range(max_new_tokens):
            context = tokens[:, -self.config.context_length:]
            logits = self(context)[:, -1, :] / max(temperature, 1e-5)
            if top_k:
                values, _ = torch.topk(logits, min(top_k, logits.size(-1)))
                logits[logits < values[:, [-1]]] = -float("inf")
            next_token = torch.multinomial(torch.softmax(logits, dim=-1), num_samples=1)
            tokens = torch.cat((tokens, next_token), dim=1)
            if next_token.item() == self.config.eos_id:
                break
        return tokens
