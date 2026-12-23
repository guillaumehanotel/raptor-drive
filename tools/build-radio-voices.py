"""The voices of the radio, made once, away from the game, with Piper (free, offline):
    python tools/build-radio-voices.py <folder of the voice models> [names]
Needs `pip install piper-tts` and ffmpeg. Models: https://huggingface.co/rhasspy/piper-voices (fr/fr_FR)."""
import json, subprocess, sys, tempfile, wave
from pathlib import Path
from piper import PiperVoice, SynthesisConfig

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'sounds' / 'radio'
book = json.loads((ROOT / 'tools' / 'radio-voices.json').read_text())
models, names = Path(sys.argv[1]), sys.argv[2:] or list(book['messages'])
OUT.mkdir(parents=True, exist_ok=True)
loaded = {}
# A small transmitter: a narrow band, a hot microphone, some hiss under the words, and the click of the key.
OFFICIAL = 'highpass=f=260,lowpass=f=3600,acompressor=threshold=0.09:ratio=5:attack=4:release=90:makeup=3'
AMATEUR = 'highpass=f=420,lowpass=f=2700,volume=7dB,asoftclip=type=tanh:threshold=0.55,acompressor=threshold=0.1:ratio=6:makeup=2'

for name in names:
    message = book['messages'][name]
    spec = book['voices'][message['voice']]
    if spec['model'] not in loaded:
        loaded[spec['model']] = PiperVoice.load(next(models.rglob(spec['model'] + '.onnx')))
    with tempfile.TemporaryDirectory() as folder:
        raw = Path(folder) / 'raw.wav'
        with wave.open(str(raw), 'wb') as file:
            loaded[spec['model']].synthesize_wav(message['text'], file, SynthesisConfig(length_scale=message.get('slow', 1.08) * spec.get('pitch', 1)))
        official = message['voice'] == 'siwis'
        hiss, tone = (0.006, 0.07) if official else (0.022, 0.0)
        rate = wave.open(str(raw)).getframerate()
        graph = (f"[0:a]asetrate={round(rate * spec.get('pitch', 1))},aresample=24000,{OFFICIAL if official else AMATEUR},adelay={650 if official else 220},apad=pad_dur=0.35[v];"
                 f"anoisesrc=c=pink:a={hiss * 4}:r=24000,highpass=f=500,lowpass=f=4200[n];"
                 f"aevalsrc='{tone}*sin(2*PI*880*t)*between(t,0.05,0.2)+{tone}*sin(2*PI*1175*t)*between(t,0.25,0.42)':s=24000[b];"
                 "[v][n][b]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.9,loudnorm=I=-18:TP=-2:LRA=7,aresample=24000[o]")
        target = OUT / f'{name}.mp3'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-filter_complex', graph, '-map', '[o]', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', str(target)], check=True)
        print(name, target.stat().st_size // 1024, 'KB')
