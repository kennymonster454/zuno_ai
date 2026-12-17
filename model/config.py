from dataclasses import dataclass

@dataclass
class ModelConfig:
    vocab_size: int = 258
    context_length: int = 512
    width: int = 256
    layers: int = 4
    heads: int = 8
    dropout: float = 0.1
    bos_id: int = 256
    eos_id: int = 257
