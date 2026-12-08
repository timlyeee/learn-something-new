"""Fill missing bundled pronunciations using local Kokoro model files."""

import argparse
import hashlib
import json
import subprocess
from pathlib import Path

import numpy as np
import onnxruntime
from misaki.ja import JAG2P


PROJECT_ROOT = Path(__file__).resolve().parents[1]
CATALOG = PROJECT_ROOT / "src/data/japaneseAudio.json"
PUBLIC = PROJECT_ROOT / "public"
# Preserve the readings taught in the lessons when the dictionary varies by context.
PRONUNCIATION_OVERRIDES = {
    "いいですね。何時ですか。": "いいですね。なんじですか。",
    "はじめまして。私は田中です。": "はじめまして。わたしは 田中です。",
    "七時に起きます。": "しちじに起きます。",
    "何が好きですか。": "なにが好きですか。",
    "日本語": "にほんご",
    "明日": "あした",
    "毎朝、七時に起きます。": "毎朝、しちじに起きます。",
    "私は学生です。": "わたしは 学生です。",
    "私は李です。": "わたしは 李です。",
    "私は李です。よろしくお願いします。": "わたしは 李です。よろしくお願いします。",
}


def load_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def synthesize(texts, model_dir):
    options = onnxruntime.SessionOptions()
    options.intra_op_num_threads = 2
    model = onnxruntime.InferenceSession(
        model_dir / "model.onnx",
        sess_options=options,
        providers=["CPUExecutionProvider"],
    )
    voice = np.fromfile(model_dir / "jf_alpha.bin", dtype=np.float32).reshape(-1, 1, 256)
    vocab = load_json(model_dir / "tokenizer.json")["model"]["vocab"]
    phonemize = JAG2P()
    audio_dir = PUBLIC / "japanese-audio"
    audio_dir.mkdir(parents=True, exist_ok=True)

    for text in texts:
        spoken = PRONUNCIATION_OVERRIDES.get(text, text)
        phonemes, _ = phonemize(spoken)
        unknown = set(phonemes) - vocab.keys()
        if unknown or not 0 < len(phonemes) <= len(voice):
            raise ValueError(f"Unsupported pronunciation for {text!r}: {phonemes!r}")

        token_ids = [vocab[phoneme] for phoneme in phonemes]
        audio = model.run(None, {
            "input_ids": np.array([[0, *token_ids, 0]], dtype=np.int64),
            "style": voice[len(token_ids) - 1],
            "speed": np.array([0.92], dtype=np.float32),
        })[0].reshape(-1)
        if not np.isfinite(audio).all() or np.max(np.abs(audio)) < 0.01:
            raise ValueError(f"No audible result for {text!r}")

        filename = "kokoro-" + hashlib.sha256(text.encode()).hexdigest()[:16] + ".mp3"
        subprocess.run(
            [
                "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
                "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "pipe:0",
                "-af", "adelay=70,apad=pad_dur=0.12",
                "-codec:a", "libmp3lame", "-b:a", "48k",
                str(audio_dir / filename),
            ],
            input=audio.astype("<f4").tobytes(),
            check=True,
        )
        print(f"{text} => {phonemes} => {filename}", flush=True)
        yield text, f"japanese-audio/{filename}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("corpus", type=Path)
    parser.add_argument("model_dir", type=Path)
    args = parser.parse_args()

    corpus = load_json(args.corpus)
    catalog = {**corpus["dictation"], **load_json(CATALOG)}
    for text, file in catalog.items():
        if not (PUBLIC / file).is_file():
            raise FileNotFoundError(f"{text}: {file}")
    missing = [text for text in corpus["text"] if text not in catalog]
    if missing:
        catalog.update(synthesize(missing, args.model_dir))
    CATALOG.write_text(
        json.dumps(catalog, ensure_ascii=False, indent=2, sort_keys=True) + "\n",
        encoding="utf-8",
        newline="\n",
    )


if __name__ == "__main__":
    main()
