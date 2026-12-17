# Zuno Cloud AI

Zuno's own from-scratch language-model project. The Next.js app on Vercel provides the chat UI and API proxy. The model architecture, training code, and inference API live in the model/ directory.

## Project layout
- model/network.py — Zuno's decoder-only Transformer, initialized with random weights.
- model/train.py — trains the model on text and conversation examples.
- model/server.py — serves the trained model through a private FastAPI API.
- model/data/ — Zuno speaking guide and user-provided training examples.
- POST /api/chat — validates chat messages and forwards them to Zuno's model server.
- GET /api/health — checks whether the model server is reachable and has a trained model loaded.

## Important
This is an early prototype, not a capable assistant yet. The speaking guide is not enough to train a language model. A useful model requires a large, diverse, legally usable training corpus, dialogue examples, evaluation, and substantial compute. The initial model starts with random weights and does not use Gemini, OpenAI, Vercel AI Gateway, or another pretrained hosted model.

## Model training and hosting
See model/README.md for setup. Train the model on a machine with PyTorch and preferably a CUDA GPU, then deploy the Python inference service. Vercel does not train or host the PyTorch weights.

Configure these server-side Vercel environment variables:
- ZUNO_MODEL_URL — base URL of the deployed model API.
- ZUNO_MODEL_TOKEN — optional bearer token shared with the model server.

Never put the token in browser code or commit it to GitHub.
