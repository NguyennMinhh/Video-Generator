"""Split a story into ordered scenes and ask the configured AI for visual search terms."""
import json
import os
import re


def split_story(text: str, scene_count: int) -> list[str]:
    words = list(re.finditer(r"\S+", text.strip()))
    if not words:
        return []
    count = min(scene_count, max(1, len(words) // 5), len(words))
    if count == 1:
        return [text.strip()]

    boundaries = [0]
    for scene in range(1, count):
        target = round(scene * len(words) / count)
        lower = boundaries[-1] + 1
        upper = len(words) - (count - scene)
        candidates = [i for i in range(lower, upper + 1)
                      if re.search(r"[.!?。！？][\"'”’)]*$", words[i - 1].group())]
        nearby = [i for i in candidates if abs(i - target) <= max(2, len(words) // (count * 3))]
        boundaries.append(min(nearby, key=lambda i: abs(i - target)) if nearby
                          else min(max(target, lower), upper))
    boundaries.append(len(words))

    story = text.strip()
    return [story[words[start].start():words[end - 1].end()]
            for start, end in zip(boundaries, boundaries[1:])]


def _parse_plan(response: str, expected: int, unit_count: int) -> list[dict]:
    cleaned = response.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", cleaned, flags=re.I).strip()
    try:
        plan = json.loads(cleaned)
    except json.JSONDecodeError as exc:
        raise ValueError("AI returned invalid storyboard JSON") from exc
    if not isinstance(plan, list) or len(plan) != expected:
        raise ValueError("AI returned an unexpected number of scenes")
    previous = 0
    for item in plan:
        if not isinstance(item, dict):
            raise ValueError("AI returned an invalid scene")
        end = item.get("end_unit")
        keyword = item.get("keyword")
        if (isinstance(end, bool) or not isinstance(end, int)
                or not previous < end <= unit_count
                or not isinstance(keyword, str) or not keyword.strip()
                or len(keyword) > 80):
            raise ValueError("AI returned invalid scene boundaries or search phrases")
        previous = end
    if previous != unit_count:
        raise ValueError("AI storyboard did not cover the whole story")
    return plan


async def create_storyboard(text: str, scene_count: int = 6) -> list[dict]:
    units = split_story(text, min(24, max(scene_count * 2, len(text.split()) // 4)))
    if not units:
        raise ValueError("Story text is empty")
    count = min(scene_count, len(units))
    prompt = (
        f"Group the following {len(units)} numbered story units into exactly {count} "
        "contiguous scenes in narrative order. Choose boundaries where the visual subject "
        "changes. For each scene, write one concrete stock-photo search phrase of 2-5 "
        "English words describing a visible person, object, action, or place. Avoid abstract "
        "ideas, brands, and copyrighted characters. Return ONLY a JSON array like "
        "[{\"end_unit\": 3, \"keyword\": \"woman walking city street\"}, ...]. "
        "end_unit is the 1-based last unit in that scene; values must increase and the final "
        f"end_unit must be {len(units)}. Do not rewrite the story.\n\n"
        + "\n".join(f"{i + 1}. {unit}" for i, unit in enumerate(units))
    )

    if os.getenv("ANTHROPIC_API_KEY"):
        import anthropic
        client = anthropic.AsyncAnthropic(api_key=os.getenv("ANTHROPIC_API_KEY"))
        message = await client.messages.create(
            model="claude-sonnet-4-6", max_tokens=1536,
            messages=[{"role": "user", "content": prompt}],
        )
        answer = message.content[0].text
    elif os.getenv("GEMINI_API_KEY"):
        import google.generativeai as genai
        genai.configure(api_key=os.getenv("GEMINI_API_KEY"))
        answer = genai.GenerativeModel("gemini-3.8-flash").generate_content(prompt).text
    elif os.getenv("OPENAI_API_KEY"):
        import openai
        client = openai.AsyncOpenAI(api_key=os.getenv("OPENAI_API_KEY"))
        response = await client.chat.completions.create(
            model="gpt-4o", messages=[{"role": "user", "content": prompt}],
        )
        answer = response.choices[0].message.content
    else:
        raise RuntimeError("Configure Anthropic, Gemini, or OpenAI in Settings to generate scene keywords")

    plan = _parse_plan(answer, count, len(units))
    scenes = []
    start = 0
    for index, item in enumerate(plan, start=1):
        end = item["end_unit"]
        scenes.append({
            "id": f"scene-{index}",
            "text": " ".join(units[start:end]),
            "keyword": item["keyword"].strip(),
            "selected_photo": None,
        })
        start = end
    return scenes
