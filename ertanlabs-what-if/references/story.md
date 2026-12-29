# Direct a new animated story

Use this path for a new 16:9 cartoon. The museum is one exercise. Your new film runs from a different file named story.json. The story director is the person or assistant writing that file. The software plays those directions. It cannot infer a story from a voice recording.

## From idea to project

1. If the creator needs ideas, give ten distinct English What If questions with different visual problems. No endings yet. Wait for the pick unless you were asked to choose. Build a concrete chain of cause and effect, a character who notices and a final visual reversal. Write the read-aloud script separately in narration.txt.
2. Use the supplied cast.json or write a new one following the sample schema below. The interactive editor studio/Cast_Studio_EN.html is optional. Choose Lead, Partner and Visitor. Pick Round or Classic for human roles, Cat or Fox for two-legged animal roles. Choose colors and a haircut for each human. When using the editor, export the cast and save that JSON as cast.json in the film project. The director may also create the same JSON from the sample schema when asked to choose. Keep the same IDs for future episodes. Back up the project before revising it.
3. For a spoken production use the exact 48 kHz 16-bit PCM take.wav and words.json. Follow timing.md, listen in review.html and approve all the words. The first word must contain audio_sha256 for this exact recording. If only the script is available, deliver the text or an explicitly silent blocking test. Never estimate speech timing.
4. Read the cast and reviewed words, then author story.json using the grammar below. Keep source, dialogue and private audio in the project folder outside the kit. Use the names story.json, cast.json, take.wav and words.json. Check the compiled plan. Render the requested MP4 directly unless the creator asks for a preview first. Use a new output filename each time.

## Exact storyboard grammar

Write JSON, no JavaScript. Use the following five top-level fields for a narrated film.

- title is a short string. fps is an integer, one of 24, 25, 30, 50 and 60. language is auto for English or tr for Turkish. The director supplies cues and shots. Omit seconds for voice. A cue is {"id":"drop","word":"falls","occurrence":1}. Use one cue per important spoken beat. Count repeated words in the full reviewed track. Give each cue a short, unique ID. The first frame is the reserved name start. The recording defines the last frame.
- Each shot has at, set, camera, to, actors and props. Only at and set plus at least one actor or prop are required. The first at is "start". Later shot starts use cue IDs or {"cue":"drop","offset":-6} for a frame offset. A shot ends just before the next cut. Shots must be in order. An event on a cut belongs in the base fields of the new shot.
- A silent study instead has seconds, fps, title and shots. Omit cues. Use at in absolute seconds for cuts. Use the --silent flag. Silent scenes are useful for checking blocking and are separate from spoken renders.
- A set is park, classroom, street or museum. Each has a performance area around world (0,0,0). The actor faces the camera. Coordinates in meters. X right, Y up, Z toward camera. Feet rest on y=0. The full-height lead is about 2.04 m tall. Use x near -1 and +1 for two people and z around 0. Actor scale 0.77 makes a smaller child. Give them breathing room. The stage is 3D with hand-drawn 2D actors. Actors overlay the set. Do not send them behind walls.
- Optional camera and to are eight numbers [x,y,z,aimX,aimY,aimZ,verticalFovDegrees,rollDegrees]. Both default to a locked wide shot. For two actors use [0,1.4,5,0,1,0,34,0]. For a close-up of a face at x=-1 use [-0.9,1.48,2.3,-1,1.43,0,31,0]. For a low wide use [-1.45,0.55,4.8,0,1.05,0,36,-3]. Keep the camera in front of the action. Change the angle or size of the next shot for a reason. Keep the viewer oriented. Use to for a gentle dolly or purposeful follow. The camera travels between those poses.
- Each actor has id (lead, partner or visitor, at most once in a shot). Defaults are x and z 0, scale 1, lift 0, angle 0 degrees clockwise, opacity 1. Optional role chooses an outfit from lead, partner, visitor or extra. Default outfit matches the ID. Actor face and look range from -1 left to 1 right. Up is -1 looking up, +1 down. Tilt is a head angle in degrees. Lean is a local horizontal head offset, usually -15 to 15. Blink 1 closes the eyes. Back true gives a rear view.
- Pose names are idle, walk, run, wave, point, hold, throw, catch, reach, cheer, recoil, shrug, crouch, jump, think, fall. Change x for travel and lift for jumps. Mood names are smile, flat, focus, worry, shock, gasp, squint, grin, laugh, yay. In JSON use lowercase field names. Use different reactions, lead with the eyes, build anticipation, then contact and recoil. For fine control, left and right are optional local wrist [x,y] pairs relative to the hips in drawing units, Y down. Shoulders lie at (±36,-62). Stay within 80 units of the shoulder. Presets mirror when face is negative.
- Props use kind, x, y, z and scale (width in meters, default 0.4). Also angle, opacity, color (#rrggbb for supported details) and hold. Choose ball, apple, star, kite, book, pencil, clock, cloud, paperplane, phone, gift, donut, bubble, lightning, icecream, key, cup, spark, burst, puff, speed or custom. For custom use a path in SVG path syntax with coordinates roughly -50 to 50 and a solid color. Several synchronized shapes can make a new object. Keep the story readable with no labels. Effects are props too. Key their opacity from 0 to 1 and back.
- Set hold to "lead.R" or "partner.L" for a screen-right or screen-left hand. Use free to release a prop to an explicit x,y,z or change to another hand at contact. Keep the actor in that shot. Prop positions interpolate from or to the moving wrist. For an arc, insert a free high point.
- Actor and prop base fields describe the first frame. Optional keys are ordered changes relative to this shot. Each key has at and only changed fields. Values carry forward. Numeric fields interpolate smoothly, mood changes on arrival. A numeric key at is a fraction in (0,1] of this shot, never seconds. A named key at is an exact voice cue or an offset object as above. Place all keys strictly inside the shot, at least one frame apart. Add a holding key immediately before fast movement. Set scale above 0 even when opacity is 0. Never change kind, id, role, path or color inside keys. Always check what the audience sees at contact.

### Cast files

Open [the example cast](../examples/donuts/cast.json) for the exact format. Supply lead, partner and visitor. An actor may be absent from individual shots. Set style to round, classic, cat or fox. Older files without style use classic. Set cut to crop, sweep, bob, curl or smooth. Smooth makes a hairless head. Keep a cut even on animal roles so it is available when the user switches back. The colors coat, hair and skin each use a six-digit hex value beginning with #. For a cat or a fox, hair controls fur, skin controls the muzzle and paws. The two animal styles are upright puppets. They use the same gesture keys and hand positions as humans. Other animals and four-legged gaits need additional artwork and motion.

Choose the relative size for each actor in story.json using scale. Aim the camera with room above the ears. Look at the hand and tail silhouettes at each contact. In the optional editor, save edits with Export cast. To render them, place the new cast.json beside story.json and compile again. Back to demo discards unsaved film changes. The donut example uses this exact process. Run the following from the installed kit root after copying examples/donuts to a separate folder named test-film beside the kit.

    python tools/story.py ../test-film --silent
    node studio/source/export-story.mjs --project ../test-film --out ../test-film/example.mp4 --quality hd

### Minimal silent two-shot study

Use the three-role cast schema above. This illustrates data shape only. Invent new staging for each story.

    {"title":"Catch","fps":30,"seconds":3,"shots":[
     {"at":"start","set":"park","actors":[
      {"id":"lead","x":-1,"pose":"hold","face":0.7,"keys":[{"at":0.35,"pose":"throw"}]},
      {"id":"partner","x":1,"face":-0.8,"look":-1,"pose":"catch","keys":[{"at":0.83,"mood":"gasp"}]}],
      "props":[{"kind":"ball","scale":0.31,"hold":"lead.R","keys":[{"at":0.35},{"at":0.58,"hold":"free","x":0,"y":1.91},{"at":0.83,"hold":"partner.L"}]}]},
     {"at":2,"set":"park","camera":[1,1.4,2.6,1,1.26,0,34,0],"actors":[{"id":"partner","x":1,"mood":"gasp","pose":"catch","keys":[{"at":0.57,"mood":"grin"}]}],"props":[{"kind":"ball","scale":0.31,"hold":"partner.L"}]}]}

## Commands

Run from the kit root with Python 3.10+, Node 22.12+, npm, FFmpeg and FFprobe on PATH and a WebGL 2 capable Chrome. Set CHROME_PATH to its executable if outside the standard Windows location. Use npm ci once for story rendering. The Python requirements are for additional tools such as the image layer renderer. Installation needs internet or a populated local cache.

    python -m pip install -r requirements.txt
    npm ci --prefix studio/source --ignore-scripts --no-audit --no-fund

Compile the approved performance. This checks the WAV fingerprint, word order, exact cue references, shot lengths, camera poses and animation fields. The compiler replaces compiled.json and, for narration, subtitles.srt inside the chosen project. Keep these generated outputs separate from hand edits.

    python tools/story.py ../work
    python tools/story.py ../silent-study --silent

The editor is optional. For an interactive review, use Open film in Cast Studio to select compiled.json. Use Load WAV for your reviewed audio. Export cast after changes, replace cast.json in the project and recompile before rendering an MP4. For checking individual frames use the frame numbers printed by the compiler, and each contact plus the adjacent frames. The following examples assume a project named work and at least 46 frames.

    node studio/source/export-story.mjs --project ../work --frames 0,20,45 --folder ../checks
    node studio/source/export-story.mjs --project ../work --quality preview --audio ../work/take.wav --out ../work/preview.mp4
    node studio/source/export-story.mjs --project ../work --quality hd --audio ../work/take.wav --out ../work/hd.mp4
    node studio/source/export-story.mjs --project ../work --quality 4k --audio ../work/take.wav --out ../work/master.mp4
    python tools/check_audio.py ../work/take.wav ../work/master.mp4 --fps 30

For silent studies omit --audio. Match --fps in the audio check to the plan. Preview is 720p, HD is 1080p and 4K is 2160p at a 10 Mbps target and 12 Mbps ceiling. Inspect busy shots at full resolution, transitions, eyes and hands, sound and subtitles. Preserve the actual take, fixes and retry count. New sets beyond the four supplied ones need extra artwork or code. There is no automatic mouth animation, sound generation or built-in voice account.
