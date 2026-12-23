"""Speak every examiner and student line with AI4Bharat Indic-TTS and pack one mp3 per machine.

usage: render_voice.py <models dir> <out dir> <lang> [lang ...]
Models: https://github.com/AI4Bharat/Indic-TTS/releases (v1-checkpoints-release), unpacked as <models>/<lang>/{fastpitch,hifigan}
"""
import json, os, re, subprocess, sys, pathlib
import numpy as np, torch
from TTS.utils.synthesizer import Synthesizer

torch.set_num_threads(int(os.environ.get("THREADS", "2")))
ROOT = pathlib.Path(__file__).resolve().parent.parent
RATE, GAP = 22050, 0.30
EXAMINER = ("why", "same", "tell", "run", "seen", "again", "jam", "other", "which", "hmm", "ok", "done")
STUDENT = ("yes", "no", "dk", "same")


def load(models, lang):
    base = pathlib.Path(models) / lang
    cfg = json.load(open(base / "fastpitch/config.json"))

    def fix(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if isinstance(v, str) and v.endswith("speakers.pth"):
                    o[k] = str(base / "fastpitch/speakers.pth")
                else:
                    fix(v)
        elif isinstance(o, list):
            for v in o:
                fix(v)

    fix(cfg)
    json.dump(cfg, open(base / "fastpitch/c.json", "w"))
    return Synthesizer(
        tts_checkpoint=str(base / "fastpitch/best_model.pth"), tts_config_path=str(base / "fastpitch/c.json"),
        tts_speakers_file=str(base / "fastpitch/speakers.pth"), vocoder_checkpoint=str(base / "hifigan/best_model.pth"),
        vocoder_config=str(base / "hifigan/config.json"), use_cuda=False)


def tidy(w):
    """Trim silence, level the loudness, soften the edges."""
    w = np.asarray(w, np.float32)
    n = 220
    env = np.sqrt(np.convolve(w * w, np.ones(n) / n, "same"))
    on = np.where(env > max(0.006, env.max() * 0.03))[0]
    if len(on):
        w = w[max(0, on[0] - 660): on[-1] + 1800]
    loud = np.sqrt(np.mean(w[np.abs(w) > 0.01] ** 2)) if np.any(np.abs(w) > 0.01) else 1
    w = np.clip(w * (0.12 / loud), -0.97, 0.97)
    f = min(200, len(w) // 4)
    w[:f] *= np.linspace(0, 1, f)
    w[-f:] *= np.linspace(1, 0, f)
    return w


def lines(data, machine):
    """(clip name, speaker, text) for one file. Student clips start with 's:'."""
    if machine == "common":
        c = data["common"]
        return [(k, "female", c[k]) for k in EXAMINER] + [("s:" + k, "male", c[k]) for k in STUDENT]
    t = data["machines"][machine]
    out = []
    for k, v in t.items():
        if re.search(r"\.(n|w|hi|lo)$", k):
            continue
        if k != "x1":
            out.append((k, "female", v))
        if k == "x1" or re.search(r"\.[+-]$", k) or re.fullmatch(r"\w+>\w+", k):
            out.append(("s:" + k, "male", v))
    return out


def main():
    models, dest, langs = sys.argv[1], pathlib.Path(sys.argv[2]), sys.argv[3:]
    for lang in langs:
        data = json.load(open(ROOT / f"data/{lang}.json"))
        synth = load(models, lang)
        folder = dest / lang
        folder.mkdir(parents=True, exist_ok=True)
        index = {}
        for machine in ["common", *data["machines"]]:
            track, at, clips = [], 0.0, {}
            for name, speaker, text in lines(data, machine):
                w = tidy(synth.tts(text, speaker_name=speaker, split_sentences=False))
                clips[name] = [round(at, 3), round(len(w) / RATE, 3)]
                track += [w, np.zeros(int(GAP * RATE), np.float32)]
                at += len(w) / RATE + int(GAP * RATE) / RATE
            pcm = (np.concatenate(track) * 32767).astype("<i2").tobytes()
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ar", str(RATE), "-ac", "1", "-i", "-",
                            "-c:a", "libmp3lame", "-b:a", "40k", str(folder / f"{machine}.mp3")], input=pcm, check=True)
            index[machine] = clips
            print(lang, machine, len(clips), "clips", round(at, 1), "s", flush=True)
        json.dump(index, open(folder / "index.json", "w"), separators=(",", ":"))


main()
