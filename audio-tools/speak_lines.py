"""Speak the demo lines in every language with the voices made by design_voices.py.

Needs Chatterbox Multilingual from https://github.com/resemble-ai/chatterbox (MIT, inaudibly watermarked).
Usage: python speak_lines.py REF_DIR OUT_DIR LANGUAGE[,LANGUAGE] [TAKES] [LINE,LINE]
REF_DIR holds elder.wav, girl.wav and mother.wav. Urdu is read by the Hindi voice from the same words.
Writes OUT_DIR/<language>-<line>-<take>.wav.
"""
import os
import sys

import soundfile as sf
import torch
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

from lines import T, WHO

if __name__ == "__main__":
    refs, out, langs = sys.argv[1], sys.argv[2], sys.argv[3].split(",")
    takes = int(sys.argv[4]) if len(sys.argv) > 4 else 3
    only = [int(i) for i in sys.argv[5].split(",")] if len(sys.argv) > 5 else range(4)
    torch.set_num_threads(int(os.environ.get("THREADS", "4")))
    model = ChatterboxMultilingualTTS.from_pretrained(device="cpu", t3_model="v3")
    for who in ("elder", "girl", "mother"):
        if who not in {WHO[i] for i in only}:
            continue
        model.prepare_conditionals(f"{refs}/{who}.wav", exaggeration=0.5)
        for lang in langs:
            for i in only:
                if WHO[i] != who:
                    continue
                for take in range(takes):
                    torch.manual_seed(100 * take + i)
                    # The references are English. No guidance keeps their accent out of other languages.
                    wav = model.generate(
                        T[lang][i],
                        language_id="hi" if lang == "ur" else lang,
                        cfg_weight=0.5 if lang == "en" else 0.0,
                        temperature=0.7,
                    )
                    sf.write(f"{out}/{lang}-{i}-{take}.wav", wav.squeeze(0).numpy(), model.sr)
                    print(lang, i, take, round(wav.shape[-1] / model.sr, 2), "s", flush=True)
