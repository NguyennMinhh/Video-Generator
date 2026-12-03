import asyncio
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from services import stock, storyboard


class FakeResponse:
    def __init__(self, payload=None, data=b"", status_code=200):
        self.payload = payload
        self.data = data
        self.status_code = status_code
        self.headers = {}

    def raise_for_status(self):
        if self.status_code >= 400:
            raise stock.requests.HTTPError(str(self.status_code))

    def json(self):
        return self.payload

    def iter_content(self, size):
        yield self.data

    def close(self):
        pass


class StoryboardTests(unittest.TestCase):
    def test_short_valid_story_has_four_ordered_scenes(self):
        text = " ".join(f"word{i}" for i in range(20))
        scenes = storyboard.split_story(text, 16)
        self.assertEqual(len(scenes), 4)
        self.assertEqual(" ".join(scenes), text)

    def test_ai_plan_preserves_the_entire_story_in_order(self):
        text = " ".join(f"word{i}" for i in range(60))
        units = storyboard.split_story(text, 15)
        ends = [round((i + 1) * len(units) / 6) for i in range(6)]
        plan = [{"end_unit": end, "keyword": f"visible scene {i}"}
                for i, end in enumerate(ends)]

        class Completions:
            async def create(self, **_kwargs):
                return SimpleNamespace(choices=[SimpleNamespace(
                    message=SimpleNamespace(content=json.dumps(plan)))])

        fake_openai = SimpleNamespace(AsyncOpenAI=lambda **_kwargs: SimpleNamespace(
            chat=SimpleNamespace(completions=Completions())))
        with patch.dict(sys.modules, {"openai": fake_openai}), patch.dict(os.environ, {
            "ANTHROPIC_API_KEY": "", "GEMINI_API_KEY": "", "OPENAI_API_KEY": "test",
        }):
            scenes = asyncio.run(storyboard.create_storyboard(text, 6))

        self.assertEqual(len(scenes), 6)
        self.assertEqual(" ".join(scene["text"] for scene in scenes), text)
        self.assertEqual(scenes[0]["keyword"], "visible scene 0")

    def test_rejects_plan_that_skips_the_end_of_the_story(self):
        with self.assertRaisesRegex(ValueError, "whole story"):
            storyboard._parse_plan('[{"end_unit": 2, "keyword": "city street"}]', 1, 3)


class StockTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        root = Path(self.temp.name)
        self.cache_patch = patch.object(stock, "CACHE_DIR", root / "cache")
        self.image_patch = patch.object(stock, "IMAGE_DIR", root / "images")
        self.cache_patch.start()
        self.image_patch.start()
        self.addCleanup(self.cache_patch.stop)
        self.addCleanup(self.image_patch.stop)

    def test_search_cache_and_import_keep_source_metadata(self):
        hit = {
            "id": 123,
            "user": "Sample Photographer",
            "pageURL": "https://pixabay.com/photos/sample-123/",
            "webformatURL": "https://cdn.pixabay.com/photo/sample_640.jpg",
            "largeImageURL": "https://cdn.pixabay.com/photo/sample_1280.jpg",
            "imageWidth": 1280,
            "imageHeight": 1920,
        }
        calls = []

        def fake_get(url, **kwargs):
            calls.append((url, kwargs))
            if url == stock.API_URL:
                return FakeResponse({"hits": [hit]})
            if url == hit["largeImageURL"]:
                return FakeResponse(data=b"\xff\xd8\xff" + b"image-data")
            raise AssertionError(f"Unexpected request: {url}")

        with patch.dict(os.environ, {"PIXABAY_API_KEY": "test"}), patch.object(
            stock.requests, "get", side_effect=fake_get
        ):
            photos = stock.search_photos("city street")
            self.assertEqual(len(photos), 1)
            stock.search_photos("city street")
            self.assertEqual(len(calls), 1, "same search should use the 24-hour cache")
            image = stock.import_photo(123)

        self.assertEqual(image["source"]["creator"], "Sample Photographer")
        self.assertEqual(image["source"]["page_url"], hit["pageURL"])
        self.assertTrue(Path(image["path"]).exists())
        self.assertEqual(len(calls), 3)

    def test_rejects_untrusted_image_host(self):
        hit = {
            "id": 123,
            "user": "Someone",
            "pageURL": "https://pixabay.com/photos/sample-123/",
            "webformatURL": "https://cdn.pixabay.com/photo/sample.jpg",
            "largeImageURL": "https://example.com/private.jpg",
        }
        with patch.dict(os.environ, {"PIXABAY_API_KEY": "test"}), patch.object(
            stock.requests, "get", return_value=FakeResponse({"hits": [hit]})) as get:
            with self.assertRaisesRegex(stock.StockError, "no longer available"):
                stock.import_photo(123)
            self.assertEqual(get.call_count, 1)

    def test_missing_api_key_has_actionable_error(self):
        with patch.dict(os.environ, {"PIXABAY_API_KEY": ""}):
            with self.assertRaisesRegex(stock.StockError, "Settings"):
                stock.search_photos("city street")


if __name__ == "__main__":
    unittest.main()
