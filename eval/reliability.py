"""One bounded, read-only sample. Schedule separately only with operator approval."""

import datetime
import json
import time
import urllib.request


def sample():
    result = {"utc": datetime.datetime.now(datetime.UTC).isoformat()}
    for name in ("health", "metrics"):
        start = time.monotonic()
        try:
            with urllib.request.urlopen(
                "https://briefready-apex.onrender.com/api/" + name, timeout=90
            ) as response:
                data = json.load(response)
                result[name] = {
                    k: data[k]
                    for k in (
                        "status",
                        "release",
                        "uptime_s",
                        "ok_count",
                        "error_count",
                        "fallback",
                        "p95_latency_ms",
                        "latency_sample_size",
                    )
                    if k in data
                }
        except (OSError, ValueError) as exc:
            result[name] = {"failure": type(exc).__name__}
        result[name + "_ms"] = round(1000 * (time.monotonic() - start))
    return result


if __name__ == "__main__":
    print(json.dumps(sample()))
