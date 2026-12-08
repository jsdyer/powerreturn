from source import *
import re, hashlib, collections, math


def stamp(s):
    if not s:
        return ""
    return dt.datetime.strptime(s, "%Y-%m-%d %H:%M:%S").isoformat(timespec="seconds")


def update(old, rows, version, days):
    when = dt.datetime.strptime(version, "%Y%m%d%H%M%S")
    if version < old.get("version", ""):
        raise ValueError("Older source edition")
    if not isinstance(rows, list):
        raise ValueError("Expected outage array")
    events = {
        r["id"]: r
        for r in old.get("events", [])
        if dt.datetime.strptime(r["last"], "%Y%m%d%H%M%S")
        >= when - dt.timedelta(days=days)
    }
    parsed = []
    for a in rows:
        if a[3] != "P":
            continue
        start = stamp(a[1])
        estimate = stamp(a[2])
        lon, lat = json.loads(a[4])
        town = str(a[8])
        if not start or not (-90 < lon < -50 and 40 < lat < 65) or int(a[0]) < 0:
            raise ValueError("Check outage format")
        key = hashlib.sha256(json.dumps([town, start, lon, lat]).encode()).hexdigest()[
            :16
        ]
        parsed.append((key, start, estimate, lon, lat, town, int(a[0])))
    counts = collections.Counter(r[0] for r in parsed)
    ambiguous = 0
    for key, start, estimate, lon, lat, town, n in parsed:
        if counts[key] != 1:
            ambiguous += 1
            continue
        r = events.setdefault(
            key,
            dict(
                id=key,
                start=start,
                lon=round(lon, 2),
                lat=round(lat, 2),
                town=town,
                history=[],
            ),
        )
        if not r["history"] or r["history"][-1][1] != estimate:
            r["history"].append([version, estimate])
        r.update(last=version, customers=n)
    return dict(version=version, ambiguous=ambiguous, events=list(events.values()))


def run():
    cfg = read(ROOT / "web/config.json")
    base = cfg["feed"]
    p = OUT / "index.json"

    def load(key, suffix):
        return (
            read(Path(os.environ["SEED"], key))
            if "SEED" in os.environ
            else json.loads(get(base + suffix))
        )

    v = load("bis", "bisversion.json")
    if not re.fullmatch(r"\d{14}", v):
        raise ValueError("Unexpected edition")
    if (
        abs(
            (
                dt.datetime.now(dt.timezone.utc).replace(tzinfo=None)
                - dt.datetime.strptime(v, "%Y%m%d%H%M%S")
            ).total_seconds()
        )
        > 86400
    ):
        raise ValueError("Stale edition")
    doc = update(
        read(p) if p.exists() else {},
        load("bisdata", "bismarkers" + v + ".json")["pannes"],
        v,
        cfg["days"],
    )
    write(p, doc)
    status(sum(r["last"] == v for r in doc["events"]), edition=v)


if __name__ == "__main__":
    run()
