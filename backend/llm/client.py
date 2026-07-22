"""
Thin wrapper around the Gemini chat API with tenacity retry/backoff.
"""
from __future__ import annotations

import os

from google import genai
from google.genai import types
from tenacity import retry, stop_after_attempt, wait_exponential

MODEL = "gemini-flash-latest"

_client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])

_LANG_INSTRUCTIONS: dict[str, str] = {
    "en": "Always respond in English.",
    "ar": "يجب أن تكون جميع ردودك باللغة العربية.",
}


@retry(
    wait=wait_exponential(multiplier=1, min=2, max=30),
    stop=stop_after_attempt(3),
    reraise=True,
)
def chat(
    system_prompt: str,
    history: list[dict],
    user_message: str,
    language: str = "en",
    response_json: bool = False,
) -> str:
    """
    Send a message to the Gemini chat model and return the response text.

    Parameters
    ----------
    system_prompt : str
        Agent-specific system instructions.
    history : list[dict]
        Prior turns as {"role": "user"|"assistant", "content": str}.
    user_message : str
        The latest user turn.
    language : str
        "en" or "ar" — injected into the system prompt.
    response_json : bool
        If True, instruct the model to return only valid JSON.
    """
    lang_note = _LANG_INSTRUCTIONS.get(language, _LANG_INSTRUCTIONS["en"])
    full_system = f"{system_prompt}\n\n{lang_note}"

    contents: list[dict] = []
    for msg in history:
        role = "model" if msg["role"] == "assistant" else "user"
        contents.append({"role": role, "parts": [{"text": msg["content"]}]})
    contents.append({"role": "user", "parts": [{"text": user_message}]})

    config_kwargs: dict = {"system_instruction": full_system}
    if response_json:
        config_kwargs["response_mime_type"] = "application/json"

    config = types.GenerateContentConfig(**config_kwargs)

    response = _client.models.generate_content(
        model=MODEL,
        contents=contents,
        config=config,
    )
    return response.text
