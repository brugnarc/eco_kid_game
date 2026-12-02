"""Generate the raw clips of a sound series through the ElevenLabs sound-generation API.

Usage: py -3 -X utf8 art/pipeline/audio_gen.py <series dir> [--only <id> ...] [--go]

Reads `<series dir>/items.json` (the shape `audio_serie.py` reads: groups of items with `id`,
`prompt` and `seconds`; an item with `tour1` instead of a prompt is skipped) and, for each item
that has no raw file yet (`gen/<id>/*.mp3` or `brut/<id>.mp3`), asks for one clip and saves it as
`gen/<id>/<id>.mp3`. Then `audio_serie.py <series dir>` levels, trims and writes the manifest.

Without `--go` it only prints what it would ask for and the total seconds: every request spends
ElevenLabs credits. One event per prompt (the owner's rule: ElevenLabs gives one sound at a time),
no music, no ambience loop.

The key is read from the environment variable `ELEVENLABS_API_KEY`, else from the user's
environment in the Windows registry (set once there, so a shell started before it still finds
it). It is never printed and never written to the repository.
"""
import json
import os
import pathlib
import sys
import urllib.error
import urllib.request

ENDPOINT = "https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128"
MIN_SECONDS, MAX_SECONDS = 0.5, 22.0


def api_key():
    key = os.environ.get("ELEVENLABS_API_KEY")
    if key:
        return key
    if sys.platform == "win32":
        import winreg
        try:
            with winreg.OpenKey(winreg.HKEY_CURRENT_USER, "Environment") as k:
                return winreg.QueryValueEx(k, "ELEVENLABS_API_KEY")[0]
        except FileNotFoundError:
            pass
    sys.exit("AUDIO_GEN_NO_KEY set ELEVENLABS_API_KEY (user environment)")


def items(serie):
    spec = json.loads((serie / "items.json").read_text(encoding="utf-8"))
    for group in spec["groups"]:
        for item in group["items"]:
            if "prompt" in item:
                yield item


def has_raw(serie, item_id):
    return (serie / "brut" / f"{item_id}.mp3").exists() or any((serie / "gen" / item_id).glob("*.mp3"))


def generate(key, prompt, seconds):
    body = json.dumps({"text": prompt, "duration_seconds": seconds}).encode("utf-8")
    request = urllib.request.Request(ENDPOINT, data=body, method="POST", headers={
        "xi-api-key": key, "Content-Type": "application/json", "Accept": "audio/mpeg"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    if not args:
        sys.exit(__doc__)
    serie = pathlib.Path(args[0]).resolve()
    go = "--go" in argv
    only = set(argv[argv.index("--only") + 1:]) - {"--go"} if "--only" in argv else None
    todo = [i for i in items(serie) if (only is None or i["id"] in only) and not has_raw(serie, i["id"])]
    for item in todo:
        if not MIN_SECONDS <= item["seconds"] <= MAX_SECONDS:
            sys.exit(f"AUDIO_GEN_BAD_SECONDS {item['id']} {item['seconds']}")
    total = sum(i["seconds"] for i in todo)
    print(f"AUDIO_GEN_PLAN clips={len(todo)} seconds={total:.1f}" + ("" if go else " (dry run, add --go)"))
    for item in todo:
        print(f"  {item['id']} {item['seconds']} s")
    if not go:
        return
    key = api_key()
    for item in todo:
        out = serie / "gen" / item["id"] / f"{item['id']}.mp3"
        out.parent.mkdir(parents=True, exist_ok=True)
        try:
            data = generate(key, item["prompt"], item["seconds"])
        except urllib.error.HTTPError as error:
            detail = error.read().decode("utf-8", "replace")[:300]
            sys.exit(f"AUDIO_GEN_FAILED {item['id']} http {error.code} {detail}")
        out.write_bytes(data)
        print(f"AUDIO_GEN_SAVED {out.relative_to(serie)} bytes={len(data)}")
    print("AUDIO_GEN_OK next: py -3 -X utf8 art/pipeline/audio_serie.py " + str(serie))


if __name__ == "__main__":
    main(sys.argv[1:])
