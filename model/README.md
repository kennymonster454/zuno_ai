# Zuno Model: from-scratch prototype

This folder contains Zuno's own small decoder-only Transformer. Its weights start randomly; it does not call Gemini, OpenAI, Vercel AI Gateway, or another hosted model.

## Included
- Byte-level tokenizer (UTF-8 bytes plus BOS/EOS tokens).
- Small causal Transformer architecture.
- Training script for separate text corpora and conversation examples.
- A small, original 32-example starter conversation dataset.
- FastAPI inference server with POST /generate and GET /health.
- Dockerfile for deploying the inference API.

## Important
The speaking guide is a personality specification, not a language-model dataset. Training only on that guide will produce poor, repetitive output. A useful model needs a large, diverse, legally usable text corpus and many high-quality dialogue examples. This small prototype proves the training and serving pipeline; it will not match a commercial assistant.

## Train
Use a machine with Python 3.11+, PyTorch, and preferably a CUDA-capable GPU.

    pip install -r requirements.txt
    python train.py --steps 5000

Add more legally usable plain-text corpus files and conversation examples to data/. The starter conversations.jsonl contains 32 original examples for pipeline testing, not enough to make a capable assistant. The file zuno_speaking_guide.txt keeps its existing name and is used as a behavior guide, not as training text. Each JSONL line contains user and assistant fields. The checkpoint is saved to checkpoints/zuno.pt.

## Run the API
    uvicorn server:app --host 0.0.0.0 --port 8000

The cloud layout is: Vercel hosts the website and chat API; a separate machine with suitable compute runs this model API. Configure the Vercel server-side ZUNO_MODEL_URL to that API's base URL. Optionally configure ZUNO_MODEL_TOKEN for bearer authentication. Do not expose the model service without authentication and rate limits.
