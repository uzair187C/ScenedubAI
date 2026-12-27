"""Design each character's voice from a written description, so no real person is copied.

Needs `pip install qwen-tts`. Model: Qwen3-TTS VoiceDesign (Apache 2.0).
Usage: python design_voices.py OUT_DIR elder girl mother flat
Writes OUT_DIR/ref-<character>-<take>.wav, which speak_lines.py uses as the reference voice.
"""
import sys

import soundfile as sf
import torch
from qwen_tts import Qwen3TTSModel

VOICES = {
    "elder": (
        "The rain has not stopped since this morning, you know. When I was a boy, we would sit by the fire, "
        "just like this, and my father would tell us stories until the tea went cold.",
        "A gentle grandfather in his late seventies. Deep, warm, slightly hoarse and weathered male voice with a "
        "soft breathy rasp. Speaks slowly and kindly with natural pauses, close to the microphone, calm and intimate.",
    ),
    "girl": (
        "Grandpa, did you hear that? I was sitting by the window, and something went crash in the kitchen! "
        "Do you think it was the cat again?",
        "A curious little girl about eight years old. Light, bright, clear and natural child voice, lively and a "
        "little worried, with rising intonation. Natural film acting, not a cartoon voice.",
    ),
    "mother": (
        "It is only a glass, nothing to worry about. Stay where you are, both of you, and mind your feet. "
        "I will sweep it up in a moment.",
        "A caring mother in her late thirties. Warm, full, steady female voice, calling firmly to the next room "
        "but reassuring. Natural film acting.",
    ),
}

if __name__ == "__main__":
    out, names = sys.argv[1], sys.argv[2:]
    torch.manual_seed(7)
    model = Qwen3TTSModel.from_pretrained(
        "Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cpu", dtype=torch.float32
    )
    for name in names:
        text, instruct = VOICES[name]
        for take in range(3):
            wavs, rate = model.generate_voice_design(text=text, language="English", instruct=instruct)
            sf.write(f"{out}/ref-{name}-{take}.wav", wavs[0], rate)
            print(name, take, round(len(wavs[0]) / rate, 1), "s", flush=True)
