"""English narration for the promo, via Kokoro TTS (Apache-2.0, runs locally).

Setup:  pip install kokoro-onnx soundfile
        download kokoro-v1.0.onnx and voices-v1.0.bin from
        https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0
Usage:  python scripts/narration.py [voice] [out_dir] [set]   (default: af_heart public/audio promo)
        set "fdoe" writes the "full day of eating" lines as fdoe-vo1..8.wav,
        set "triceps" writes tri-vo1..6.wav (used with voice am_michael),
        set "story" writes story-vo1..7.wav (am_michael, 1.12x speed),
        set "bulk" writes bulk-vo1..7.wav (am_michael, 1.12x speed),
        set "healthy" writes healthy-vo1..7.wav (af_heart, 1.12x speed)
If line lengths change, update `dur` in src/Soundtrack.tsx (printed below).
"""
import os
MODEL = os.environ.get("KOKORO_MODEL", "kokoro-v1.0.onnx")
VOICES = os.environ.get("KOKORO_VOICES", "voices-v1.0.bin")
import sys, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro(MODEL, VOICES)
voice = sys.argv[1] if len(sys.argv) > 1 else "af_heart"
out = sys.argv[2] if len(sys.argv) > 2 else "public/audio"
which = sys.argv[3] if len(sys.argv) > 3 else "promo"
FDOE = [
 "Here's a full day of eating, mostly whole foods.",
 "First up, a burger bowl. Rice, ground beef, lettuce, and thousand island.",
 "Then some watermelon and pineapple. I just snap a photo, and PlateSnap AI logs the calories and macros for me.",
 "Quick banana.",
 "Turkey and bacon sandwich, with chips.",
 "Cajun chicken pasta, with broccoli and peppers.",
 "And for dinner, a steak burrito bowl.",
 "Over thirty-four hundred calories, all tracked with PlateSnap AI.",
]
TRICEPS = [
 "This is the triceps exercise most people skip.",
 "Kneel behind a flat bench, and rest your elbows on the pad.",
 "Pushdowns only give you a short stretch. Go overhead instead.",
 "Cutting or bulking? Track every meal and macro with PlateSnap AI.",
 "Let the weight stretch you behind your head, then lock out.",
 "Set the cable low, and do three sets of ten to twelve, slow on the way down.",
]
STORY = [
 "Three weeks of eating clean. Salads, chicken, no junk.",
 "And the scale went up.",
 "My friend asked how many calories I was eating. I said, I don't know. It's a salad. Like, three hundred?",
 "He told me to just snap it.",
 "Seven hundred and forty. The dressing alone was more than I thought the whole salad was.",
 "So I kept eating the same stuff. Just less dressing, and a photo before every meal.",
 "Eight weeks later, I finally get it. It was never the food. It was the guessing.",
]
BULK = [
 "Six months of eating a lot. Three meals a day, sometimes four.",
 "Still sixty-five kilos.",
 "My gym partner asked what I actually eat. I said, I don't know, a lot? Like, three thousand calories?",
 "He said, snap every meal for a week.",
 "Nineteen hundred. On my biggest day. My breakfast was three hundred and forty calories.",
 "So I didn't change much. Bigger breakfast, a shake, and a photo before every meal.",
 "Plus five kilos in ten weeks. I wasn't a hardgainer. I was a hard guesser.",
]
HEALTHY = [
 "I only ate healthy. Smoothie bowls, nuts, granola, avocado toast.",
 "Four months. Not a single kilo.",
 "My sister asked how many calories were in my breakfast. I said, it's fruit. Like, two hundred?",
 "She said, scan it and send me the number.",
 "Six hundred and twenty. Just the granola and peanut butter were over four hundred.",
 "I still eat smoothie bowls. I just measure the toppings now, and snap everything first.",
 "Six kilos down. Healthy food still has calories. I just couldn't see them.",
]
lines = [
 "Snap your plate. Know your calories.",
 "PlateSnap AI scans your meal, and estimates calories and macros in seconds.",
 "Track every macro, every day, and watch your progress add up.",
 "Log by photo or text, follow your trends, and see how far you've come.",
 "PlateSnap AI. Download free today.",
]
prefix = "vo"
if which == "fdoe":
    lines, prefix = FDOE, "fdoe-vo"
elif which == "story":
    lines, prefix = STORY, "story-vo"
elif which == "bulk":
    lines, prefix = BULK, "bulk-vo"
elif which == "healthy":
    lines, prefix = HEALTHY, "healthy-vo"
elif which == "triceps":
    lines, prefix = TRICEPS, "tri-vo"
for i, t in enumerate(lines):
    a, sr = k.create(t, voice=voice, speed=1.12 if which in ("story", "bulk", "healthy") else 1.0, lang="en-us")
    sf.write(f"{out}/{prefix}{i+1}.wav", a, sr)
    print(i+1, round(len(a)/sr, 2))
