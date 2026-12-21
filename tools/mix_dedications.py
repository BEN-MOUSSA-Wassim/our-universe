"""Optional mastering step using numpy and imageio-ffmpeg. Runtime playback needs neither.
Run after compose.py. Pass --take for the original synchronized narration only.
"""
from pathlib import Path
import argparse
import subprocess
import numpy as np
import imageio_ffmpeg

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'public' / 'dedications'
RATE = 44100
FF = [imageio_ffmpeg.get_ffmpeg_exe(), '-nostdin', '-hide_banner', '-loglevel', 'error', '-y']
CUTS = [(0, 12.88), (13.19, 27.32), (27.58, 42.52)]
SPEED = .93
INTRO = 2.4

def read(file, channels=2, af='anull'):
    raw = subprocess.check_output(FF + ['-i', str(file), '-af', af, '-f', 'f32le', '-ar', str(RATE), '-ac', str(channels), '-'])
    return np.frombuffer(raw, dtype='<f4').reshape(-1, channels).copy()

def write(file, data):
    data = data.reshape(-1, 2) if data.ndim == 2 and data.shape[1] == 2 else data.reshape(-1,1)
    gain = min(1, .88 / np.max(np.abs(data)))
    subprocess.run(FF + ['-f', 'f32le', '-ar', str(RATE), '-ac', str(data.shape[1]), '-i', '-',
                        '-map_metadata','-1','-codec:a','libmp3lame','-b:a','160k', str(file)],
                   input=(data*gain).astype('<f4').tobytes(), check=True)
    signal=read(file)
    rms=float(np.sqrt(np.mean(signal**2)))
    pk=float(np.max(np.abs(signal)))
    assert .003 < rms < .4 and pk < 1
    print(file.name, f'{len(signal)/RATE:.2f}s peak {pk:.3f} RMS {rms:.3f}')

def extract(source):
    for n,(a,b) in enumerate(CUTS,1):
        voice=read(source,1,f'atrim=start={a}:end={b},asetpts=PTS-STARTPTS,highpass=f=72,atempo={SPEED},apad=pad_dur=0.32')
        if n==1:
            voice=np.pad(voice,((round(RATE*.26),0),(0,0)))
        voice[:200]*=np.linspace(0,1,200)[:,None]
        # Softly compress the strongest syllables without amplifying breaths.
        voice=np.tanh(voice*1.65)*.97
        write(OUT/f'voice-{n}.mp3', voice)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--take',type=Path)
    parser.add_argument('--album',type=Path)
    parser.add_argument('--voice-only',action='store_true')
    args=parser.parse_args()
    OUT.mkdir(exist_ok=True,parents=True)
    if args.take:
        extract(args.take)
    if args.voice_only:
        return
    songs=[]
    for n in range(1,4):
        voice=read(OUT/f'voice-{n}.mp3',1).ravel()
        score=read(OUT/f'music-{n}.mp3')
        pos=round(INTRO*RATE)
        # Lower the instrumental bed before the first word and bring it back slowly.
        t=np.arange(len(score))/RATE
        end=INTRO+len(voice)/RATE
        curve=np.interp(t,[0,.4,INTRO-.1,end-.35,end+2.95],[.78,.78,.28,.28,.92])
        curve=curve**.96
        mix=score*curve[:,None]
        mix[pos:pos+len(voice),:]+=voice[:,None]
        write(OUT/f'mix-{n}.mp3',mix)
        songs.append(mix)
    if args.album:
        write(args.album,np.vstack(songs))

if __name__=='__main__':
    main()
