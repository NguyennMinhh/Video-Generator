"""
Translation service using Anthropic Claude (preferred) or OpenAI.
Goal: engaging, natural Vietnamese — not literal translation.
"""
import os, re


async def translate_segments(segments: list[dict], source_lang: str = "en", target_lang: str = "vi") -> list[dict]:
    provider = _detect_provider()
    if provider == "anthropic":
        return await _translate_anthropic(segments, source_lang, target_lang)
    elif provider == "gemini":
        return await _translate_gemini(segments, source_lang, target_lang)
    elif provider == "openai":
        return await _translate_openai(segments, source_lang, target_lang)
    else:
        raise RuntimeError("No AI API key found. Configure ANTHROPIC_API_KEY, GEMINI_API_KEY, or OPENAI_API_KEY in Settings.")


def _detect_provider() -> str | None:
    if os.getenv("ANTHROPIC_API_KEY"):
        return "anthropic"
    if os.getenv("GEMINI_API_KEY"):
        return "gemini"
    if os.getenv("OPENAI_API_KEY"):
        return "openai"
    return None


def _build_prompt(segments: list[dict], source_lang: str, target_lang: str) -> str:
    text_block = "\n".join(f"[{s['id']}] {s['text']}" for s in segments)
    lang_map   = {"en": "English", "vi": "Vietnamese"}
    src  = lang_map.get(source_lang, source_lang)
    dest = lang_map.get(target_lang, target_lang)

    return f"""You are translating subtitles from {src} to {dest}.

Rules:
- Keep each subtitle short and punchy — suitable for on-screen display
- Sound natural and engaging, not like a textbook translation
- Preserve the original tone (funny stays funny, emotional stays emotional)
- Keep names, brand names, and technical terms as-is
- Output ONLY the translated lines, one per line, in this exact format: [id] translated text
- Do not add explanations or extra text

Subtitles to translate:
{text_block}"""


def _parse_response(text: str, original_segments: list[dict]) -> list[dict]:
    result = {}
    for line in text.strip().splitlines():
        m = re.match(r'\[(\w+)\]\s*(.*)', line.strip())
        if m:
            result[m.group(1)] = m.group(2).strip()

    return [
        {"id": s["id"], "vi_text": result.get(s["id"], "")}
        for s in original_segments
    ]


async def _translate_anthropic(segments: list[dict], source_lang: str, target_lang: str) -> list[dict]:
    import anthropic
    client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))

    message = await client.messages.create(
        model="claude-opus-4-6",
        max_tokens=4096,
        messages=[{"role": "user", "content": _build_prompt(segments, source_lang, target_lang)}],
    )
    return _parse_response(message.content[0].text, segments)


async def _translate_gemini(segments: list[dict], source_lang: str, target_lang: str) -> list[dict]:
    import google.generativeai as genai
    genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
    model    = genai.GenerativeModel("gemini-3.8-flash")
    response = model.generate_content(_build_prompt(segments, source_lang, target_lang))
    return _parse_response(response.text, segments)


async def _translate_openai(segments: list[dict], source_lang: str, target_lang: str) -> list[dict]:
    import openai
    client = openai.AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))

    response = await client.chat.completions.create(
        model="gpt-4o",
        messages=[{"role": "user", "content": _build_prompt(segments, source_lang, target_lang)}],
    )
    return _parse_response(response.choices[0].message.content, segments)
