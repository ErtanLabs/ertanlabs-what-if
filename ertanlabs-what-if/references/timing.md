# Timing with the recorded voice

Start with the exact audio that will run under the film. Do all trimming, pauses and retiming before review. Use a separate folder named work in the following commands. Keep the actual narration and any artwork outside the public kit.

## 1. Fix the audio timeline

If needed, convert the approved file once to PCM WAV. Preserve silence before the first word. All times are seconds from the start of that WAV.

```sh
ffmpeg -n -i ../work/voice.mp3 -map 0:a:0 -ar 48000 -c:a pcm_s16le ../work/take.wav
```

For a sound mix with accents, keep the voice at the original sample offset. If you change the WAV, review it again. A file fingerprint protects against accidentally reusing old timings.

## 2. Prepare word markers

Use time-aligned data from the take or mark the actual onsets and ends in an audio editor. Provide a JSON array of objects with word, start and end. Use one spoken token per entry, in chronological order. No overlapping intervals. A sentence subtitle does not provide individual word onsets.

Optional local recognition with an existing model can propose initial marks. It requires faster-whisper installed separately. Use a model folder containing model.bin, config.json and tokenizer.json. The tool requests local files only.

```sh
python tools/transcribe.py ../work/take.wav --model-dir ../models/local-asr --lang en --out ../work/proposed.json
```

Treat each result as a suggestion. Compare it with the spoken text, resolving missing, split or repeated words before review. A new recording requires fresh timings. Avoid estimating positions from the number of characters.

## 3. Listen before marking contact

Open review.html locally in a current desktop browser. Choose the exact WAV and the proposed timing JSON. Listen to the selected region, correct the marks, replay and approve the word. Save the reviewed array as words.json. Keep the first entry’s audio fingerprint. Only review.html creates it. The optional --finalize command validates a corrected transcript but cannot bind it to the WAV on its own. If the browser reports a missing fingerprint, reopen the same WAV in a desktop browser with Web Crypto before the final export. If you change the text, recount repeated words. Turkish input needs --lang tr for dotted and dotless I in the timing commands.

A cue array connects meaningful events to the reviewed take. Count each occurrence from one, including occurrences in the setup. For instance, this marker refers to the second spoken “go”.

```json
[{"id":"release","word":"go","occurrence":2}]
```

Save that structure as cues.json using the words in your own recording. To inspect target frames separately, run

```sh
python tools/cues.py ../work/words.json ../work/cues.json --fps 30 --out ../work/timeline.json
```

The frame index starts at zero. Each onset maps to the nearest frame, with ties rounded forward. offset_ms measures rounding alone. A 30 fps frame lasts 33.33 ms. A small rounding error says nothing about the quality of the original word mark.

## 4. Verify the result

At the target frame and both adjacent frames, inspect the first visible contact and listen to the recorded syllable. Verify that preparation can start early without causing an early hit. Record the observed contact frame and subtract the target. Retiming only the hand should leave other actors and cut points unchanged.

After encoding, check the audio reference against the MP4 at the export rate.

```sh
python tools/check_audio.py ../work/take.wav ../work/film.mp4 --fps 30
```

The checker measures audio delay. Verify the picture separately. A signal shorter than three seconds or a quiet or ambiguous signal can give an inconclusive reading. Review those cases manually and note any unresolved issue.
