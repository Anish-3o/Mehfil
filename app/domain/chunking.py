"""Split a transcript into small overlapping pieces for "ask later" search."""

import re

# Sentence ends: . ? ! and the Hindi danda (।), or a line break.
_SENTENCE_END = re.compile(r"(?<=[.?!।])\s+|\n+")


def chunk_text(text: str, max_chars: int = 600) -> list[str]:
    sentences = [s.strip() for s in _SENTENCE_END.split(text) if s and s.strip()]
    chunks: list[str] = []
    current: list[str] = []
    length = 0
    for sentence in sentences:
        if current and length + len(sentence) + 1 > max_chars:
            chunks.append(" ".join(current))
            current = current[-1:]  # keep the last sentence as overlap
            length = len(current[0])
        current.append(sentence)
        length += len(sentence) + 1
    if current:
        last = " ".join(current)
        if not chunks or last != chunks[-1]:
            chunks.append(last)
    return chunks
