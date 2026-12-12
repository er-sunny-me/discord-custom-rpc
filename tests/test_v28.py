"""v2.8 tests: {weather} {temp} {city} {country} placeholders in local mode.

Run: python -m unittest discover -s tests -v
"""

import io
import json
import sys
import threading
import time
import unittest
from datetime import datetime
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent))

from main import (  # noqa: E402
    ConfigError, PresenceEngine, WeatherCache, build_activity,
    fetch_weather, placeholder_ctx, render_placeholders, validate_config,
    weather_label,
)

BASE = {"client_id": "123456789012345678", "details": "Base", "state": "Idle"}
PLACE = {"city": "Delhi", "country": "India", "timezone": "Asia/Kolkata",
         "latitude": 28.61, "longitude": 77.21}
NOW = datetime(2026, 12, 12, 9, 30).timestamp()


class TestWeatherLabel(unittest.TestCase):
    def test_wmo_mapping_matches_cloud(self):
        cases = [(0, "Clear sky"), (1, "Partly cloudy"), (2, "Partly cloudy"),
                 (3, "Overcast"), (45, "Fog"), (48, "Fog"), (51, "Drizzle"),
                 (57, "Drizzle"), (61, "Rain"), (82, "Rain"), (71, "Snow"),
                 (86, "Snow"), (95, "Thunderstorm"), (99, "Thunderstorm")]
        for code, expected in cases:
            self.assertEqual(weather_label(code), expected, code)

    def test_unknown_or_missing_is_empty_never_fake(self):
        for code in (4, 100, None, "rain", ""):
            self.assertEqual(weather_label(code), "", code)


class TestPlaceValidation(unittest.TestCase):
    def test_valid_place_accepted(self):
        cfg = validate_config(dict(BASE, place=dict(PLACE)))
        self.assertEqual(cfg["place"]["city"], "Delhi")

    def test_place_without_coordinates_is_fine(self):
        validate_config(dict(BASE, place={"city": "Delhi", "country": "India"}))

    def test_one_coordinate_without_the_other_rejected(self):
        with self.assertRaises(ConfigError):
            validate_config(dict(BASE, place={"latitude": 28.61}))

    def test_out_of_range_coordinates_rejected(self):
        for place in ({"latitude": 91, "longitude": 0},
                      {"latitude": 0, "longitude": -181},
                      {"latitude": "28.61", "longitude": 77.21},
                      {"latitude": True, "longitude": 77.21}):
            with self.assertRaises(ConfigError, msg=str(place)):
                validate_config(dict(BASE, place=place))

    def test_unknown_place_key_rejected_with_hint(self):
        with self.assertRaises(ConfigError):
            validate_config(dict(BASE, place={"citty": "Delhi"}))


class TestPlaceholders(unittest.TestCase):
    def render(self, text, ctx=None):
        return render_placeholders(text, NOW, NOW - 60, ctx)

    def test_city_country_weather_temp_from_ctx(self):
        ctx = {"city": "Delhi", "country": "India",
               "weather": "Clear sky", "temp": "31°C"}
        self.assertEqual(self.render("{weather} {temp} in {city}, {country}", ctx),
                         "Clear sky 31°C in Delhi, India")

    def test_missing_ctx_renders_empty_without_double_spaces(self):
        self.assertEqual(self.render("{weather} {temp} in {city}"), "in")
        self.assertEqual(self.render("{weather}"), "")

    def test_braces_in_city_name_do_not_expand(self):
        ctx = {"city": "{time}", "country": "", "weather": "", "temp": ""}
        self.assertEqual(self.render("in {city}", ctx), "in {time}")

    def test_build_activity_city_from_config_weather_empty_by_default(self):
        cfg = validate_config(dict(BASE, details="{city} vibes",
                                   state="{weather} {temp}", place=dict(PLACE)))
        act = build_activity(cfg, now=NOW, session_start=NOW)
        self.assertEqual(act["details"], "Delhi vibes")
        self.assertNotIn("state", act)  # weather unknown -> line omitted


class FakeFetcher:
    def __init__(self, data=None, fail=False):
        self.calls = 0
        self.data = data or {"weather": "Rain", "temp": "24°C"}
        self.fail = fail
        self.done = threading.Event()

    def __call__(self, lat, lon):
        self.calls += 1
        self.done.set()
        if self.fail:
            raise OSError("offline")
        return dict(self.data)


class TestWeatherCache(unittest.TestCase):
    def make_cache(self, fetcher, clock_box):
        return WeatherCache(fetcher=fetcher, clock=lambda: clock_box[0])

    def test_first_get_empty_then_value_after_background_refresh(self):
        fetcher, clock = FakeFetcher(), [1000.0]
        cache = self.make_cache(fetcher, clock)
        self.assertEqual(cache.get(28.61, 77.21), {"weather": "", "temp": ""})
        self.assertTrue(fetcher.done.wait(2))
        for _ in range(100):  # wait for the refresh thread to store
            if cache.get(28.61, 77.21)["weather"] == "Rain":
                break
            time.sleep(0.01)
        self.assertEqual(cache.get(28.61, 77.21),
                         {"weather": "Rain", "temp": "24°C"})
        self.assertEqual(fetcher.calls, 1)  # fresh cache, no refetch

    def test_stale_entry_refetches(self):
        fetcher, clock = FakeFetcher(), [1000.0]
        cache = self.make_cache(fetcher, clock)
        cache._refresh(28.61, 77.21)
        clock[0] += WeatherCache.TTL + 1
        cache.get(28.61, 77.21)
        self.assertTrue(fetcher.done.wait(2))
        for _ in range(100):
            if fetcher.calls >= 2:
                break
            time.sleep(0.01)
        self.assertEqual(fetcher.calls, 2)

    def test_failure_caches_empty_and_waits_before_retry(self):
        fetcher, clock = FakeFetcher(fail=True), [1000.0]
        cache = self.make_cache(fetcher, clock)
        cache._refresh(28.61, 77.21)
        self.assertEqual(cache.get(28.61, 77.21), {"weather": "", "temp": ""})
        clock[0] += WeatherCache.RETRY_TTL - 1
        cache.get(28.61, 77.21)
        time.sleep(0.05)
        self.assertEqual(fetcher.calls, 1)  # still in retry window


class TestPlaceholderCtx(unittest.TestCase):
    def test_no_fetch_without_weather_placeholder_or_coords(self):
        fetcher = FakeFetcher()
        cache = WeatherCache(fetcher=fetcher, clock=lambda: 1000.0)
        cfg = dict(BASE, details="Coding", place=dict(PLACE))
        ctx = placeholder_ctx(cfg, cache)
        self.assertEqual(ctx["city"], "Delhi")
        self.assertEqual(ctx["weather"], "")
        cfg2 = dict(BASE, details="{weather}", place={"city": "Delhi"})
        placeholder_ctx(cfg2, cache)
        time.sleep(0.05)
        self.assertEqual(fetcher.calls, 0)

    def test_rotator_entry_text_warms_the_cache(self):
        fetcher = FakeFetcher()
        cache = WeatherCache(fetcher=fetcher, clock=lambda: 1000.0)
        cfg = dict(BASE, details="Coding", place=dict(PLACE))
        placeholder_ctx(cfg, cache, extra_texts=["{temp} outside"])
        self.assertTrue(fetcher.done.wait(2))


class TestFetchWeather(unittest.TestCase):
    def fake_opener(self, payload):
        def opener(request, timeout=None):
            self.assertIn("api.open-meteo.com", request.full_url)
            self.assertEqual(timeout, 5)
            return io.BytesIO(json.dumps(payload).encode())
        return opener

    def test_parses_current_weather_and_rounds_like_cloud(self):
        opener = self.fake_opener(
            {"current": {"temperature_2m": 30.6, "weather_code": 0}})
        self.assertEqual(fetch_weather(28.61, 77.21, opener=opener),
                         {"weather": "Clear sky", "temp": "31°C"})

    def test_negative_temp_rounds_half_up_like_math_round(self):
        opener = self.fake_opener(
            {"current": {"temperature_2m": -2.5, "weather_code": 71}})
        self.assertEqual(fetch_weather(0, 0, opener=opener)["temp"], "-2°C")

    def test_missing_fields_stay_empty(self):
        opener = self.fake_opener({"current": {}})
        self.assertEqual(fetch_weather(0, 0, opener=opener),
                         {"weather": "", "temp": ""})


class FakePresence:
    def __init__(self, client_id):
        self.updates = []

    def connect(self):
        pass

    def update(self, **kwargs):
        self.updates.append(kwargs)

    def clear(self):
        pass

    def close(self):
        pass


class TestEngineWeather(unittest.TestCase):
    def test_engine_sends_live_weather_once_cache_is_warm(self):
        fetcher = FakeFetcher()
        cache = WeatherCache(fetcher=fetcher, clock=lambda: NOW)
        cache._refresh(PLACE["latitude"], PLACE["longitude"])
        made = []

        def factory(cid):
            made.append(FakePresence(cid))
            return made[-1]

        cfg = dict(BASE, details="{weather} {temp} in {city}", place=dict(PLACE))
        engine = PresenceEngine(cfg, presence_factory=factory,
                                clock=lambda: NOW, weather_cache=cache)
        engine.start(background=False)
        engine.tick(now=NOW)
        self.assertEqual(made[0].updates[-1]["details"], "Rain 24°C in Delhi")
        engine.stop()


if __name__ == "__main__":
    unittest.main()
