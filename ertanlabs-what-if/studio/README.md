For a new film, follow [the story guide](../references/story.md). This page covers the built-in exercise only.

# Cast Studio

Open **Cast_Studio_EN.html** in Chrome or Edge with WebGL 2 enabled. The silent preview runs locally with no sign-in, installation or network request. On a slow device the player may skip frames during playback. Pause and step through to see each frame.

## Try a change

Choose Lead. Try Smooth and change the jacket to teal. Play the clip. The new look follows the actor into the reflection on the badge. Choose Partner to see the double take or Visitor to see the wave. Shuffle changes the selected actor. The curved arrow resets only that actor. Export cast saves a JSON settings file. Open cast restores the three roles.

Donut short opens a separate seven-shot exercise with a cat and a fox. Use Back to demo to return to the museum. Use the story exporter for the donut short. The museum performance runs from frame 0 to frame 452 at 30 fps. The controls change the appearance of three roles in that performance. The three background visitors have their own fixed designs. This exercise includes no voice, music, channel artwork or other recordings.

## Render the sample as MP4

Keep a copy of the source directory in your own project. The optional exporter needs Node.js 22.12 or newer, npm, Chrome and FFmpeg with libx264 on PATH. The default Chrome path is for Windows. Set CHROME_PATH to the absolute path of your browser elsewhere. Run the following inside the source copy. The first command installs dependencies from the npm registry.

    npm ci --ignore-scripts
    node export.mjs --out ../first-take.mp4 --width 1920

To render the settings you saved in the editor, put the JSON one level above the source folder and run the next command. The HTML preview and exporter share the same actor and camera code.

    node export.mjs --cast ../ErtanLabs-Cast.json --out ../my-take.mp4 --width 1920
    node export.mjs --cast ../ErtanLabs-Cast.json --frames 50,68,165,307 --width 1280 --folder ../review

For an optional local soundtrack append --audio ../mix.wav to an MP4 command. Use a mix timed to this scene. Output is limited to 15.1 seconds. A longer take is cut, a shorter one is padded with silence and the last 45 ms fade. The exporter accepts 960, 1280 and 1920 pixels wide at 16:9. It renders every frame and refuses to replace existing files.

## Direct a new shot

The interactive file is a standalone build. Edits to the source copy affect its own index.html and the command-line export. After installing the dependencies, run the following in that copy and go to http://127.0.0.1:8765/ to see source changes. Stop the server with Ctrl+C.

    python -m http.server 8765 --bind 127.0.0.1

In cast.js, the head function draws the expressions. Figure poses use local coordinates relative to the hips, with positive Y pointing down. Hand targets, foot targets and a two-bone joint solver control the limbs. In gallery.js, the room is a Three.js set with positive Y up. In film.js, lens sets the perspective camera, actor projects a performer into the room and draw selects the shot.

| Frame | Visible action | Where to edit |
| --- | --- | --- |
| 38 | Cut in to see the partner look up | testGravity |
| 68 | Landing and recoil | testGravity |
| 165 | Two hands meet | arrival |
| 185 | Polishing starts in close-up | polish |
| 232 | The face appears in the badge | mirror |
| 292 | The visitor waves back | goodbye |
| 350 | Doors shut | goodbye |
| 379 | Shoe touches down | missedStep |
| 406 | The camera reveals the missing floor | missedStep |

For a first experiment, ask your coding assistant to work in a copy of the source folder.

> Keep the landing on frame 68. Have the guard look at the partner, then glance at the floor before the second lift. Leave the partner and the other shots unchanged. Render frames 67, 68, 75, 85 and 95 so I can check the eye line.

For an original film, use [the story workflow](../references/story.md). Leave the museum source and duration intact. Keep the new cast, shots, audio and timing in your project folder. The separate layer renderer works with images and does not read Cast Studio settings.

## Credits

The actors, designs, staging, scenery and browser controls were created for this ErtanLabs exercise. Three.js 0.180.0 powers the room. Its MIT license is included in the standalone preview and in THREE-LICENSE.txt. The optional command uses puppeteer-core to control a local browser and FFmpeg for encoding. No browser or encoder binary is included.
