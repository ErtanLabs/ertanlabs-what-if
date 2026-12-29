"""ErtanLabs What If • Local layered animation renderer for a finished narration take."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import wave

from PIL import Image, ImageColor, ImageDraw, ImageFont
from cues import RATES, timeline

SIZES = {"preview": (1280, 720), "hd": (1920, 1080), "4k": (3840, 2160)}
RATES_M = {"preview": (3, 4), "hd": (6, 8), "4k": (10, 12)}


def load(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def dimensions(profile, aspect):
    w, h = SIZES[profile]
    return (h, w) if aspect == "vertical" else (w, h)


def number(value):
    if type(value) not in (int, float) or not math.isfinite(value):
        raise ValueError("Expected a finite number")
    return value


def when(mark, cues):
    if isinstance(mark, str):
        if mark not in cues:
            raise ValueError(f"Unknown action {mark!r}")
        return cues[mark]
    if isinstance(mark, dict):
        offset = mark.get("offset", 0)
        if type(offset) is not int:
            raise ValueError("Use whole frame offsets")
        return when(mark["cue"], cues) + offset
    if type(mark) is not int:
        raise ValueError("Frame indices must be integers")
    return mark


def at(keys, frame):
    if frame <= keys[0][0]:
        return keys[0][1]
    for (a, left), (b, right) in zip(keys, keys[1:]):
        if frame <= b:
            if frame == b:
                return right
            t = (frame-a)/(b-a)
            t = t*t*(3-2*t)
            return {k: left[k] + (right[k]-left[k])*t for k in left}
    return keys[-1][1]


def asset(root, relative):
    path = (root / relative).resolve()
    if not path.is_relative_to(root) or not path.is_file():
        raise ValueError("Keep approved assets in the scene folder")
    return path


def make_tile(item, scale, root):
    kind = item["kind"]
    w = max(1, round(number(item["w"]) * scale))
    h = max(1, round(number(item["h"]) * scale))
    if w*h > 48_000_000 or max(w,h) > 16000:
        raise ValueError("Layer is too large")
    if kind == "image":
        with Image.open(asset(root, item["file"])) as src:
            return src.convert("RGBA").resize((w, h), Image.Resampling.LANCZOS)
    tile = Image.new("RGBA", (w, h))
    draw = ImageDraw.Draw(tile)
    bounds = (0, 0, w-1, h-1)
    color = ImageColor.getrgb(item.get("fill", "#ff9f45"))
    if kind == "oval":
        draw.ellipse(bounds, fill=color)
    elif kind == "box":
        draw.rounded_rectangle(bounds, radius=round(item.get("radius", 0)*scale), fill=color)
    elif kind in ("label", "sign"):
        if kind == "sign":
            draw.rounded_rectangle(bounds, radius=h//7, fill=color)
        words = "ErtanLabs" if kind == "sign" else item["text"]
        size = max(1, round(h*0.55))
        def getfont(n):
            if "font" in item:
                return ImageFont.truetype(str(asset(root, item["font"])), n)
            return ImageFont.load_default(size=n)
        font = getfont(size)
        size = max(1, int(size*min(1, .88*w/max(1, font.getlength(words)))))
        font = getfont(size)
        x0, y0, x1, y1 = draw.textbbox((0, 0), words, font=font)
        draw.text(((w-x1-x0)/2, (h-y1-y0)/2), words, font=font,
                  fill=item.get("ink", "#0b1820" if kind == "sign" else "#ffffff"))
    else:
        raise ValueError(f"Unknown layer kind {kind!r}")
    return tile


def prepare(layout, cues, count, scale, root, brand=True):
    result = []
    used = set()
    if not layout.get("layers"):
        raise ValueError("Choose a layout with original layers")
    for layer in layout["layers"]:
        if layer["id"] in used:
            raise ValueError("Give each layer a distinct id")
        used.add(layer["id"])
        if layer["kind"] == "sign" and not brand:
            continue
        first = when(layer.get("in", 0), cues)
        stop = when(layer.get("out", count), cues)
        if not 0 <= first < stop <= count:
            raise ValueError(f"Invalid visible interval for {layer['id']}")
        pose = dict(x=number(layer["x"]), y=number(layer["y"]), angle=0, scale=1, opacity=1)
        keys = []
        for key in layer.get("keys", []):
            i = when(key["at"], cues)
            if not first <= i < stop or (keys and keys[-1][0] >= i):
                raise ValueError(f"Place ordered keys inside {layer['id']}")
            if type(i) is not int:
                raise ValueError("Use whole frame indices")
            if not keys and first < i:
                keys.append((first, pose.copy()))
            for k, v in key.items():
                if k == "at":
                    continue
                if k not in pose:
                    raise ValueError(f"Unknown transform {k}")
                pose[k] = number(v)
            if not 0 <= pose["opacity"] <= 1 or not 0 < pose["scale"] <= 8:
                raise ValueError("Invalid opacity or scale")
            keys.append((i, pose.copy()))
        result.append((first, stop, make_tile(layer, scale, root), keys or [(first, pose)]))
    return result


def paint(size, bg, layers, i):
    canvas = Image.new("RGB", size, bg)
    s = min(size) / 1000
    for start, stop, tile, keys in layers:
        if not start <= i < stop:
            continue
        pose = at(keys, i)
        if pose["opacity"] == 0:
            continue
        im = tile
        factor = pose["scale"]
        if factor*factor*tile.width*tile.height > 48_000_000:
            raise ValueError("Scaled layer is too large")
        if factor != 1:
            im = tile.resize(tuple(max(1, round(side*factor)) for side in tile.size),
                             Image.Resampling.LANCZOS)
        if pose["angle"]:
            im = im.rotate(-pose["angle"], expand=True, resample=Image.Resampling.BICUBIC)
        x, y = (round(pose[k]*s - side/2) for k, side in zip(("x", "y"), im.size))
        mask = im.getchannel("A")
        if pose["opacity"] != 1:
            mask = mask.point(lambda a: round(a*pose["opacity"]))
        canvas.paste(im, (x, y), mask)
    return canvas


def command(out, take, fps, size, quality):
    target, cap = RATES_M[quality]
    w, h = size
    return ["ffmpeg", "-hide_banner", "-nostdin", "-loglevel", "error", "-n",
            "-f", "rawvideo", "-pix_fmt", "rgb24", "-s:v", f"{w}x{h}",
            "-r", str(fps), "-i", "pipe:0", "-i", str(take),
            "-map", "0:v:0", "-map", "1:a:0", "-map_metadata", "-1",
            "-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "medium",
            "-vf", "scale=out_color_matrix=bt709:out_range=tv",
            "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
            "-b:v", f"{target}M", "-maxrate:v", f"{cap}M", "-bufsize:v", f"{cap*2}M",
            "-c:a", "aac", "-ar", "48000", "-b:a", "256k", "-movflags", "+faststart",
            str(out)]


def run(a):
    root = a.scene.resolve().parent
    if a.out.exists() or a.out.suffix.lower() != ".mp4":
        raise ValueError("Choose an unused .mp4 path")
    with wave.open(str(a.audio), "rb") as wav:
        samples, hz = wav.getnframes(), wav.getframerate()
    count = (samples*a.fps + hz-1)//hz
    words = load(a.words)
    if not words or any(w.get("estimated") is not False for w in words):
        raise ValueError("Listen and confirm word positions before rendering")
    digest = hashlib.sha256(a.audio.read_bytes()).hexdigest()
    bound = words[0].get("audio_sha256")
    if bound and bound != digest:
        raise ValueError("The recording changed. Review it again")
    if not bound and a.quality != "preview":
        raise ValueError("Use review.html to bind final timings to the exact WAV")
    result = timeline(words, load(a.cues), a.fps, a.lang, samples/hz)
    marks = {cue["id"]:cue["frame"] for cue in result["cues"]}
    layouts = load(a.scene)["layouts"]
    if a.aspect not in layouts:
        raise ValueError(f"Author a {a.aspect} layout first. No automatic crop")
    layout = layouts[a.aspect]
    size = dimensions(a.quality, a.aspect)
    layers = prepare(layout, marks, count, min(size)/1000, root, not a.no_brand)
    if not layers:
        raise ValueError("No visible layers")
    out = a.out.resolve()
    report = out.with_suffix(".timing.json")
    if report.exists():
        raise ValueError("Choose a new filename for this take")
    proc = subprocess.Popen(command(out, a.audio.resolve(), a.fps, size, a.quality),
                            stdin=subprocess.PIPE)
    try:
        for i in range(count):
            im = paint(size, layout.get("background", "#0b1820"), layers, i)
            proc.stdin.write(im.tobytes())
    finally:
        try:
            if not proc.stdin.closed:
                proc.stdin.close()
        finally:
            proc.wait()
    if proc.returncode:
        raise ValueError("FFmpeg failed. Discard any partial output")
    result.update(frame_count=count, width=size[0], height=size[1],
                  audio_sha256=digest, audio_bound=bool(bound), bytes=out.stat().st_size)
    report.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"{size[0]} x {size[1]} at {a.fps} fps / {count} frames. Review the finished MP4.")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("scene", type=Path)
    for arg in ("audio", "words", "cues", "out"):
        ap.add_argument("--"+arg, required=True, type=Path)
    ap.add_argument("--lang", choices=("auto","tr"), default="auto")
    ap.add_argument("--aspect", choices=("wide","vertical"), required=True)
    ap.add_argument("--quality", choices=SIZES, required=True)
    ap.add_argument("--fps", type=int, choices=RATES, required=True)
    ap.add_argument("--no-brand", action="store_true")
    try:
        run(ap.parse_args())
    except (KeyError, OSError, ValueError, TypeError, wave.Error) as exc:
        ap.error(str(exc))
