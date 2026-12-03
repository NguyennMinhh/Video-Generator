"""
Video export service using FFmpeg.
Takes the full editor spec JSON and renders a final MP4.

Spec structure (mirrors frontend editorStore):
{
  orientation: "vertical" | "horizontal",
  images: [{ path, duration_seconds, motion_effect, filter_effect }],
  transition: "cut" | "fade" | "slide_left" | "slide_up" | "zoom_blend",
  transition_duration: 0.5,
  title: { text, start, end, style, position },
  subtitles: [{ id, start, end, text }],
  subtitle_style: "classic" | "netflix" | "bold_pop" | "minimal",
  subtitle_position: "top" | "bottom",
  audio: {
    original_volume: 1.0,
    bgm: { path, volume },          # optional
    sfx: [{ path, start_at, volume }],
    tts: { path, volume }           # optional
  },
  overlay_effects: { vignette, film_grain, light_leak }
}
"""
import json, os, subprocess, tempfile
from pathlib import Path
from typing import Callable

EXPORTS_DIR = Path("exports")
UPLOADS_DIR = Path("uploads")


# ── Resolution ────────────────────────────────────────────────────────────────

RESOLUTIONS = {
    "vertical":   (1080, 1920),
    "horizontal": (1920, 1080),
}


# ── Main entry ────────────────────────────────────────────────────────────────

def render_video(spec_json: str, output_name: str, on_progress: Callable[[int], None] = None) -> str:
    spec  = json.loads(spec_json)
    w, h  = RESOLUTIONS.get(spec.get("orientation", "vertical"), (1080, 1920))
    out   = EXPORTS_DIR / f"{output_name}.mp4"
    EXPORTS_DIR.mkdir(exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)

        # 1. Build image slideshow
        if on_progress: on_progress(15)
        slideshow = _build_slideshow(spec, w, h, tmp)

        # 2. Mix audio
        if on_progress: on_progress(40)
        audio_mix = _mix_audio(spec, slideshow, tmp)

        # 3. Burn title + subtitles
        if on_progress: on_progress(60)
        with_text = _burn_text(spec, audio_mix, w, h, tmp)

        # 4. Apply overlay effects
        if on_progress: on_progress(80)
        final = _apply_overlays(spec, with_text, tmp)

        # 5. Final encode
        if on_progress: on_progress(90)
        _encode(final, out)

    if on_progress: on_progress(100)
    return str(out)


# ── Step 1: Slideshow ─────────────────────────────────────────────────────────

def _build_slideshow(spec: dict, w: int, h: int, tmp: Path) -> Path:
    images     = spec.get("images", [])
    if not images:
        raise ValueError("No images provided")
    transition = spec.get("transition", "fade")
    durations = [max(0.5, float(img.get("duration_seconds", 5))) for img in images]
    t_dur = min(max(0.05, float(spec.get("transition_duration", 0.5))), min(durations) / 2)
    out        = tmp / "slideshow.mp4"

    # Build concat filter
    inputs  = []
    filters = []
    last    = None

    for i, img in enumerate(images):
        path = img["path"] if img["path"].startswith("/") else str(UPLOADS_DIR / "images" / Path(img["path"]).name)
        dur  = durations[i] + (t_dur if i > 0 and transition != "cut" else 0)
        motion = img.get("motion_effect", "none")
        filt   = img.get("filter_effect", "normal")

        inputs += ["-loop", "1", "-framerate", "25", "-t", str(dur), "-i", path]

        # Scale + crop to exact resolution
        vf = f"scale={w}:{h}:force_original_aspect_ratio=increase,crop={w}:{h}"

        # Motion effect
        vf += _motion_filter(motion, dur, w, h)

        # Color filter
        vf += _color_filter(filt)

        label = f"[v{i}]"
        filters.append(f"[{i}:v]{vf},fps=25,format=yuv420p,setsar=1,settb=AVTB{label}")
        last = label

    # Concatenate with transitions
    if len(images) == 1:
        concat_filter = f"{last}null[outv]"
    elif transition == "cut":
        concat_parts = "".join(f"[v{i}]" for i in range(len(images)))
        concat_filter = f"{concat_parts}concat=n={len(images)}:v=1:a=0[outv]"
    else:
        kind = {
            "fade": "fade",
            "slide_left": "slideleft",
            "slide_up": "slideup",
            "zoom_blend": "zoomin",
        }.get(transition, "fade")
        previous = "[v0]"
        for i in range(1, len(images)):
            label = "[outv]" if i == len(images) - 1 else f"[x{i}]"
            offset = sum(durations[:i]) - t_dur
            filters.append(
                f"{previous}[v{i}]xfade=transition={kind}:duration={t_dur}:offset={offset}{label}"
            )
            previous = label
        concat_filter = ""

    filter_complex = ";".join(filters + ([concat_filter] if concat_filter else []))

    cmd = ["ffmpeg", "-y"] + inputs + [
        "-filter_complex", filter_complex,
        "-map", "[outv]",
        "-c:v", "libx264", "-preset", "fast", "-pix_fmt", "yuv420p",
        str(out)
    ]
    _run(cmd)
    return out


def _motion_filter(effect: str, dur: float, w: int, h: int) -> str:
    frames = max(1, int(dur * 25))
    if effect == "zoom_in":
        return f",zoompan=z='min(zoom+0.0015,1.5)':d=1:s={w}x{h}:fps=25"
    if effect == "zoom_out":
        return f",zoompan=z='if(lte(zoom,1.0),1.5,max(1.001,zoom-0.0015))':d=1:s={w}x{h}:fps=25"
    if effect == "pan_left":
        return f",zoompan=z=1.1:x='iw/2-(iw/zoom/2)+((iw/zoom)*0.1*on/{frames})':d=1:s={w}x{h}:fps=25"
    if effect == "pan_right":
        return f",zoompan=z=1.1:x='iw/2-(iw/zoom/2)-((iw/zoom)*0.1*on/{frames})':d=1:s={w}x{h}:fps=25"
    if effect == "pan_up":
        return f",zoompan=z=1.1:y='ih/2-(ih/zoom/2)+((ih/zoom)*0.1*on/{frames})':d=1:s={w}x{h}:fps=25"
    if effect == "ken_burns":
        return f",zoompan=z='min(zoom+0.001,1.3)':x='iw/2-(iw/zoom/2)+((iw/zoom)*0.05*on/{frames})':d=1:s={w}x{h}:fps=25"
    if effect == "pulse":
        return f",zoompan=z='1+0.05*sin(on/{frames}*2*3.14159)':d=1:s={w}x{h}:fps=25"
    return ""   # none / static


def _color_filter(effect: str) -> str:
    filters = {
        "cinematic": ",eq=contrast=1.2:saturation=0.85:brightness=-0.05",
        "noir":      ",hue=s=0",
        "warm":      ",colorbalance=rs=0.1:gs=0.05:bs=-0.1",
        "cool":      ",colorbalance=rs=-0.1:gs=0:bs=0.1",
        "dreamy":    ",gblur=sigma=1,eq=brightness=0.1:saturation=1.2",
        "vintage":   ",curves=vintage,noise=alls=10:allf=t",
        "dramatic":  ",eq=contrast=1.5:brightness=-0.1:saturation=0.7",
    }
    return filters.get(effect, "")


# ── Step 2: Audio mix ─────────────────────────────────────────────────────────

def _mix_audio(spec: dict, video: Path, tmp: Path) -> Path:
    audio_spec = spec.get("audio", {})
    out        = tmp / "with_audio.mp4"

    inputs  = ["-i", str(video)]
    filters = []
    amix_inputs = []

    idx = 1
    # The image slideshow has no audio stream; only supplied tracks are mixed.

    bgm = audio_spec.get("bgm")
    if bgm and bgm.get("path"):
        bgm_path = _resolve_audio(bgm["path"])
        inputs  += ["-stream_loop", "-1", "-i", bgm_path]
        vol      = bgm.get("volume", 0.3)
        filters.append(f"[{idx}:a]volume={vol}[bgm]")
        amix_inputs.append("[bgm]")
        idx += 1

    tts = audio_spec.get("tts")
    if tts and tts.get("path"):
        tts_path = _resolve_audio(tts["path"])
        inputs  += ["-i", tts_path]
        vol      = tts.get("volume", 1.0)
        filters.append(f"[{idx}:a]volume={vol}[tts]")
        amix_inputs.append("[tts]")
        idx += 1

    for sfx in audio_spec.get("sfx", []):
        if not sfx.get("path"):
            continue
        sfx_path = _resolve_audio(sfx["path"])
        delay_ms = int(sfx.get("start_at", 0) * 1000)
        inputs  += ["-i", sfx_path]
        vol      = sfx.get("volume", 1.0)
        label    = f"sfx{idx}"
        filters.append(f"[{idx}:a]adelay={delay_ms}:all=1,volume={vol}[{label}]")
        amix_inputs.append(f"[{label}]")
        idx += 1

    if not amix_inputs:
        # No audio at all — just copy video
        cmd = ["ffmpeg", "-y", "-i", str(video), "-c", "copy", str(out)]
        _run(cmd)
        return out

    n = len(amix_inputs)
    if n == 1:
        filters.append(f"{amix_inputs[0]}anull[aout]")
    else:
        filters.append(f"{''.join(amix_inputs)}amix=inputs={n}:normalize=0[aout]")

    duration = sum(max(0.5, float(img.get("duration_seconds", 5))) for img in spec.get("images", []))

    cmd = ["ffmpeg", "-y"] + inputs + [
        "-filter_complex", ";".join(filters),
        "-map", "0:v", "-map", "[aout]",
        "-c:v", "copy", "-c:a", "aac", "-t", str(duration),
        str(out)
    ]
    _run(cmd)
    return out


def _resolve_audio(path: str) -> str:
    if os.path.isabs(path) or path.startswith("uploads"):
        return path
    return str(UPLOADS_DIR / "audio" / Path(path).name)


# ── Step 3: Burn title + subtitles ────────────────────────────────────────────

def _burn_text(spec: dict, video: Path, w: int, h: int, tmp: Path) -> Path:
    out = tmp / "with_text.mp4"
    vf_parts = []

    title = spec.get("title", {})
    if title.get("text"):
        vf_parts.append(_title_filter(title, w, h))

    sub_style = spec.get("subtitle_style", "classic")
    sub_pos   = spec.get("subtitle_position", "bottom")
    for seg in spec.get("subtitles", []):
        if seg.get("text"):
            vf_parts.append(_subtitle_filter(seg, sub_style, sub_pos, w, h))

    if not vf_parts:
        return video   # nothing to burn

    vf = ",".join(vf_parts)
    cmd = ["ffmpeg", "-y", "-i", str(video), "-vf", vf, "-c:a", "copy", str(out)]
    _run(cmd)
    return out


def _title_filter(title: dict, w: int, h: int) -> str:
    text   = title["text"].replace("'", "\\'").replace(":", "\\:")
    start  = title.get("start", 0)
    end    = title.get("end", 3)
    style  = title.get("style", "simple")
    pos    = title.get("position", "center")

    y_map  = {"top": f"h*0.1", "center": "(h-text_h)/2", "bottom": f"h*0.85"}
    y      = y_map.get(pos, "(h-text_h)/2")

    styles = {
        "simple":    "fontsize=72:fontcolor=white:shadowcolor=black:shadowx=2:shadowy=2",
        "bold_dark": "fontsize=80:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=15",
        "elegant":   "fontsize=60:fontcolor=white:shadowcolor=black@0.5:shadowx=3:shadowy=3",
        "highlight": "fontsize=76:fontcolor=black:box=1:boxcolor=yellow@0.9:boxborderw=10",
        "cinematic": "fontsize=64:fontcolor=white:fontfile=/Windows/Fonts/ariblk.ttf:expansion=normal",
    }
    style_str = styles.get(style, styles["simple"])

    return (
        f"drawtext=text='{text}':{style_str}"
        f":x=(w-text_w)/2:y={y}"
        f":enable='between(t,{start},{end})'"
    )


def _subtitle_filter(seg: dict, style: str, pos: str, w: int, h: int) -> str:
    text  = seg["text"].replace("'", "\\'").replace(":", "\\:")
    start = seg["start"]
    end   = seg["end"]

    y_map = {"top": "h*0.08", "bottom": "h*0.88"}
    y     = y_map.get(pos, "h*0.88")

    styles = {
        "classic":  "fontsize=52:fontcolor=white:borderw=2:bordercolor=black",
        "netflix":  "fontsize=52:fontcolor=white:box=1:boxcolor=black@0.5:boxborderw=8",
        "bold_pop": "fontsize=56:fontcolor=yellow:borderw=3:bordercolor=black",
        "minimal":  "fontsize=44:fontcolor=white:alpha='if(between(t,{s},{e}),min(1,(t-{s})/0.2),0)'".format(s=start, e=end),
    }
    style_str = styles.get(style, styles["classic"])

    return (
        f"drawtext=text='{text}':{style_str}"
        f":x=(w-text_w)/2:y={y}"
        f":enable='between(t,{start},{end})'"
    )


# ── Step 4: Overlay effects ───────────────────────────────────────────────────

def _apply_overlays(spec: dict, video: Path, tmp: Path) -> Path:
    effects = spec.get("overlay_effects", {})
    active  = [k for k, v in effects.items() if v]
    if not active:
        return video

    out = tmp / "with_overlays.mp4"
    vf_parts = []

    if effects.get("vignette"):
        vf_parts.append("vignette=PI/4")
    if effects.get("film_grain"):
        vf_parts.append("noise=alls=8:allf=t")
    if effects.get("light_leak"):
        vf_parts.append("curves=r='0 0 0.5 0.8 1 1':g='0 0 0.5 0.7 1 1':enable='lte(t,1.5)'")

    vf = ",".join(vf_parts)
    cmd = ["ffmpeg", "-y", "-i", str(video), "-vf", vf, "-c:a", "copy", str(out)]
    _run(cmd)
    return out


# ── Step 5: Final encode ──────────────────────────────────────────────────────

def _encode(source: Path, out: Path):
    cmd = [
        "ffmpeg", "-y", "-i", str(source),
        "-c:v", "libx264", "-preset", "medium", "-crf", "23",
        "-c:a", "aac", "-b:a", "192k",
        "-movflags", "+faststart",
        str(out)
    ]
    _run(cmd)


# ── Helpers ───────────────────────────────────────────────────────────────────

def _run(cmd: list[str]):
    cmd = [os.getenv("FFMPEG_BINARY", "ffmpeg"), *cmd[1:]]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise RuntimeError(f"FFmpeg error:\n{result.stderr[-2000:]}")
