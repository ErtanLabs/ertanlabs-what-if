# What each tool does

For a direct local MP4, follow [the headless workflow](../README.md). To experiment visually, open studio/Cast_Studio_EN.html. Use Chrome or Edge with WebGL 2. Click Donut short, select Partner, change Fox to Round, then play. Switch back to Fox and watch the catch. Export cast saves the three designs. Keep the file as cast.json in a separate project.

| Stage | Tool | What to look for |
|---|---|---|
| Idea and direction | Claude Code or a local coding assistant | The assistant reads SKILL.md, proposes ideas and writes narration.txt. After the cast and timing are ready, it writes shot directions in story.json. Another coding assistant can follow the same file format. |
| Voice | Creator recording or licensed voice | Narration is optional. Record your own lines or supply a take you can use. The kit includes no account, service key or voice. |
| Timing | Python | Check words against the recording. The compiler uses the approved take.wav, words.json, cast.json and story.json to produce compiled.json and subtitles.srt. A silent study skips audio. |
| Sets | Three.js | The virtual camera, lights, walls and props in the room give the cartoon depth. Compare a wide view with a close-up. |
| Actors | Canvas 2D | Drawing code builds faces, eyes, clothing, hands, paws and the moving props over the 3D view. The cast file controls the actors in every shot. |
| Rendering | Node.js, Puppeteer Core and Chrome | Node runs the exporter. Puppeteer Core runs a headless Chrome instance and requests each numbered frame. Chrome draws the image. |
| Encoding | FFmpeg and FFprobe | FFmpeg turns the frame stream and approved audio into an MP4. FFprobe checks the resulting streams, frame count, timing and bitrate. Review the film with sound and inspect contacts frame by frame. |

The studio has two built-in exercises. Back to demo returns to the museum. To see a new film, use Open film and choose its compiled.json. Load WAV accepts the exact recording used in the compile step. Export cast saves settings. To create a video, recompile the saved project and follow [the render commands](story.md). A new voice take needs new timing approval.

Use the assistant and voice that fit the creator's workflow. Describe a model, voice or account as used only when the project confirms it. Keep private recordings and credentials outside the kit.
