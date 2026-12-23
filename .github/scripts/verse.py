"""Save today's YouVersion verse of the day to verse.json. Run by .github/workflows/verse.yml.

The app key comes from the YVP_APP_KEY repository secret. Never write it in a file here.
If anything goes wrong the script stops and the site keeps the last saved verse.
"""
import datetime, json, os, pathlib, re, sys, urllib.error, urllib.request, zoneinfo

API = "https://api.youversion.com/v1"
BIBLE, NAME = 3034, "BSB"  # Berean Standard Bible, public domain
OUT = pathlib.Path(__file__).resolve().parents[2] / "verse.json"


def get(path):
    headers = {"X-YVP-App-Key": os.environ["YVP_APP_KEY"].strip(), "Accept": "application/json", "User-Agent": "verse-of-the-day"}
    try:
        with urllib.request.urlopen(urllib.request.Request(API + path, headers=headers), timeout=20) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"YouVersion answered {e.code} for {path}")


def main():
    if not os.environ.get("YVP_APP_KEY", "").strip():
        sys.exit("The YVP_APP_KEY secret is missing: Settings > Secrets and variables > Actions")
    today = datetime.datetime.now(zoneinfo.ZoneInfo("America/Detroit")).date()
    passage = get(f"/verse-of-the-days/{today.timetuple().tm_yday}")["passage_id"]
    if not re.fullmatch(r"[A-Z0-9]{3}(\.\d+){2}(-\d+)?", passage):
        sys.exit(f"Unexpected passage id: {passage!r}")
    found = get(f"/bibles/{BIBLE}/passages/{passage}?format=text")
    text, ref = (" ".join(found[k].split()) for k in ("content", "reference"))
    if not text or not ref or "<" in text:
        sys.exit("The verse came back empty or not as plain text")
    OUT.write_text(json.dumps({"date": today.isoformat(), "text": text, "source": f"{ref}, {NAME}"}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(today, passage, len(text), "characters")


main()
