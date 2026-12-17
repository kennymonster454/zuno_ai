# Zuno training data

Add separate plain-text corpus files here and/or extend conversations.jsonl. The starter conversations.jsonl contains 32 original examples to test the data pipeline; it is not a sufficient language-model dataset.

The behavior guide keeps its existing filename: zuno_speaking_guide.txt. The training script deliberately excludes that guide from the text corpus. The inference server reads it as a style guide.

Each JSONL line is one example:
{"user":"What is an API?","assistant":"An API lets software communicate."}

The training script learns next-token prediction from all text and examples. The speaking guide describes the desired style; it is not enough data to create a useful assistant. A capable model needs a large, diverse, legally usable training corpus and repeated evaluation.

This starter model is intentionally small and byte-tokenized. It is a learning prototype, not a production-grade assistant. Training from random weights does not inherit knowledge from any existing AI model.
