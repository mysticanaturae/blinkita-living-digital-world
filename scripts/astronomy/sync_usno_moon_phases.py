#!/usr/bin/env python3
"""Fetch and normalize primary Moon phases from the official USNO API."""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[2]
OUTPUT_DIR = ROOT / "artifacts" / "astronomy"
RAW_OUTPUT = OUTPUT_DIR / "usno-moon-phases-raw.json"
NORMALIZED_OUTPUT = OUTPUT_DIR / "moon-phases.generated.json"
API_URL = "https://aa.usno.navy.mil/api/moon/phases/date"
TIME_ZONE = "America/Belize"
BELIZE = ZoneInfo(TIME_ZONE)
UTC = timezone.utc
QUERY_START = "2026-12-18"
NUM_PHASES = 54

PHASES = {
    "new moon": "new",
    "first quarter": "first_quarter",
    "full moon": "full",
    "last quarter": "last_quarter",
}


def normalize_usno_response(
    payload: dict,
    requested_start: str,
    num_phases: int,
    raw_response_sha256: str,
    generated_at_utc: str | None = None,
) -> dict:
    if not isinstance(payload, dict):
        raise ValueError("USNO response must be a JSON object.")
    if payload.get("error"):
        raise RuntimeError(f"USNO API error: {payload['error']}")
    phase_data = payload.get("phasedata")
    if not isinstance(phase_data, list):
        raise ValueError("USNO response does not contain phasedata.")
    if len(phase_data) != num_phases:
        raise ValueError(
            f"USNO returned {len(phase_data)} phases; expected {num_phases}."
        )
    if len(raw_response_sha256) != 64:
        raise ValueError("Raw USNO response SHA-256 checksum is invalid.")

    events = []
    for index, item in enumerate(phase_data):
        if not isinstance(item, dict):
            raise ValueError(f"USNO phase record {index} is invalid.")
        phase_name = str(item.get("phase", "")).strip().lower()
        phase = PHASES.get(phase_name)
        if not phase:
            raise ValueError(f"Unsupported USNO phase name: {item.get('phase')!r}.")
        try:
            year = int(item["year"])
            month = int(item["month"])
            day = int(item["day"])
            hour, minute = map(int, str(item["time"]).split(":")[:2])
            instant = datetime(year, month, day, hour, minute, tzinfo=UTC)
        except (KeyError, TypeError, ValueError) as error:
            raise ValueError(f"USNO phase record {index} has an invalid date/time.") from error

        local = instant.astimezone(BELIZE)
        utc = instant.strftime("%Y-%m-%dT%H:%MZ")
        events.append({
            "id": f"{utc}:{phase}",
            "phase": phase,
            "date": local.strftime("%Y-%m-%d"),
            "time": local.strftime("%H:%M"),
            "utc": utc,
            "timeZone": TIME_ZONE,
        })

    events.sort(key=lambda event: event["utc"])
    if len({event["id"] for event in events}) != len(events):
        raise ValueError("USNO response contains duplicate primary phase events.")

    generated_at = generated_at_utc or datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    return {
        "schemaVersion": 1,
        "period": {
            "start": min(event["date"] for event in events),
            "end": max(event["date"] for event in events),
        },
        "timeZone": TIME_ZONE,
        "localUtcOffset": "-06:00",
        "phases": ["new", "first_quarter", "full", "last_quarter"],
        "source": {
            "name": "U.S. Naval Observatory · Astronomical Applications Department",
            "service": "Dates of Primary Phases of the Moon",
            "apiUrl": API_URL,
            "apiVersion": payload.get("apiversion"),
            "query": {"date": requested_start, "nump": num_phases},
            "retrievedAtUtc": generated_at,
            "rawResponseSha256": raw_response_sha256,
            "precision": "minute",
            "conversion": "USNO UTC instants converted to America/Belize using the IANA timezone database.",
        },
        "events": events,
    }


def main() -> int:
    query = urlencode({"date": QUERY_START, "nump": NUM_PHASES})
    url = f"{API_URL}?{query}"
    request = Request(url, headers={"User-Agent": "BLINKITA-Living-Time/1.0"})
    with urlopen(request, timeout=60) as response:
        raw_response = response.read()

    payload = json.loads(raw_response.decode("utf-8"))
    digest = hashlib.sha256(raw_response).hexdigest()
    generated_at = datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
    dataset = normalize_usno_response(
        payload, QUERY_START, NUM_PHASES, digest, generated_at
    )

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    RAW_OUTPUT.write_bytes(raw_response)
    NORMALIZED_OUTPUT.write_text(
        json.dumps(dataset, ensure_ascii=False, indent=2) + "\\n",
        encoding="utf-8",
    )
    print(f"Saved {len(dataset['events'])} USNO Moon phase events.")
    print(f"Raw response: {RAW_OUTPUT}")
    print(f"Normalized candidate: {NORMALIZED_OUTPUT}")
    print("Review the candidate before promoting it into the runtime snapshot.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
