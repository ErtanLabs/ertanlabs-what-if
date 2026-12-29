# ErtanLabs What If

Make a short cartoon from a story idea. Start with a 20-second silent film so you can check the acting before adding a voice.

| I use | Download | How I get my MP4 |
| --- | --- | --- |
| **Claude in a browser** | [Web Starter ZIP](https://github.com/ErtanLabs/ertanlabs-what-if/releases/latest/download/ErtanLabs-Web-Starter-09.zip) | Claude writes the movie file. Open it in Cast Studio and save the MP4 in Chrome. |
| **Claude Code on my computer** | [Claude Code ZIP](https://github.com/ErtanLabs/ertanlabs-what-if/releases/latest/download/ErtanLabs-What-If-Claude-Code.zip) | Ask Claude Code to write the project, run the local renderer and return the MP4 path. You can skip Cast Studio. |

Choose one download and extract it completely. Both kits include an example. Bring your own Claude access and any narration you want to use.

## Claude in a browser

### 1. Open the guide

Open `START_HERE.html` from the extracted Web Starter in desktop Chrome. Keep the folder together. **Open Cast Studio** launches the local animation tool.

Want to test your browser first? In the studio, choose **Open movie → Choose movie.json**, select `Extras/Lunch-example.json`, click **Preview movie**, then **Play**. You can skip straight to step 5 to try exporting.

### 2. Start a chat and attach one file

Open [Claude](https://claude.ai/) in a new tab. In a new chat, use **+ → Upload** or **Add files or photos** to attach **`ErtanLabs-What-If.txt`**. Wait for the attachment to appear and send this prompt.

> Read the attached guide. Give me ten original story ideas in English. Start each one with “What if...?” Change one everyday rule. Add one sentence to set up the problem. Keep the ending a secret and wait for me to choose.

The attachment stays in this conversation. For another chat, attach it again. For recurring use, the guide also explains how to install the optional `Extras/ErtanLabs-Skill.zip` on accounts that support custom skills. Leave that inner ZIP intact.

### 3. Choose the story

Replace **4** with the idea you want. Claude can choose the characters. To pick them yourself, try **Donut short → Partner** in Cast Studio, switch between Round and Fox, click **Export cast**, then attach `ErtanLabs-Cast.json` to the same chat before sending the next prompt.

> Use idea number 4. Keep my attached cast if I supplied one. Make a new 20-second silent cartoon at 30 fps. Give the lead a prop, let a friend react, and finish on a visual surprise. Return the complete movie.json for ErtanLabs Cast Studio, including both cast and story. If you cannot create a downloadable file, return one JSON code block I can copy.

### 4. Preview and fix a shot

1. Click **Open movie** in Cast Studio.
2. Select the downloaded `movie.json`, or paste the JSON from the first `{` to the last `}` into the paste field. Leave out the code fences.
3. Click **Preview movie → Play**. Watch hands, props and the timing of reactions.
4. If the studio reports an error, copy the exact message into the same chat. For a visual issue, give Claude the time and the visible change you need. Load the complete revised file and check it again.

> At 9.8 seconds the hand misses the post. Keep the hand on the post until release. Preserve the rest of the scene and the total duration. Return the full corrected movie.json.

### 5. Save the video

Click **Export MP4**, choose **720p** for a quick test or **1080p** for Full HD and click **Render MP4**. Keep the tab open until rendering finishes. Click **Save MP4** and play the downloaded file.

Browser export uses landscape framing, WebGL 2 and an H.264 encoder. Narrated exports also need AAC support. If encoding fails, try current desktop Chrome on a compatible computer or use the local renderer below.

## Claude Code on your computer

### 1. Prepare the local renderer

Extract the Claude Code ZIP into a new workspace. You should see `ertanlabs-what-if/SKILL.md` alongside the kit’s tools and guides. Leave room for a separate project folder beside the kit.

Install **Python 3.10+**, **Node.js 22.12+** with npm, **FFmpeg** with libx264, **FFprobe** and **Chrome** with WebGL 2. On macOS, Linux or a custom Windows setup, set `CHROME_PATH` to the full Chrome executable path if needed.

### 2. Give Claude Code the workspace

Start Claude Code in the folder containing `ertanlabs-what-if`. It needs permission to read the kit, create the project and run local commands. Review any install or command requests. The first dependency install may need network access.

### 3. Ask for the finished MP4

> Read @ertanlabs-what-if/SKILL.md and the kit README. Make a new 20-second silent cartoon about a lost umbrella that tries to walk home. Choose an original cast and give one friend a surprising reaction. Create the editable cast.json and story.json in a new folder named work beside the kit. Install the locked dependencies if needed. Compile the story and render work/movie.mp4 at 1080p, 30 fps without opening Cast Studio. Check the file with FFprobe and give me the full MP4 path.

Claude Code runs Chrome in the background. The local compiler creates `compiled.json` from the cast and story. The exporter turns that project into a video. To revise a shot, describe the timestamp and ask for a new filename such as `movie-v2.mp4`. The exporter protects existing files.

### 4. Check the output

Open `work/movie.mp4` and review the result. Keep the project files for revisions. If you want to run the commands yourself, start inside `ertanlabs-what-if` after Claude has written the two JSON files. Use `python3` if that is your local Python command.

```sh
npm ci --prefix studio/source --ignore-scripts --no-audit --no-fund
python tools/story.py ../work --silent
node studio/source/export-story.mjs --project ../work --quality hd --out ../work/movie.mp4
ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate,duration ../work/movie.mp4
```

Choose `preview` for 720p, `hd` for 1080p or `4k` for 2160p. For a first render without a chat, follow the [included donut exercise](ertanlabs-what-if/README.md#what-runs-locally).

## Add narration when you are ready

Use a recording you own or have permission to use. Finalize the take first. Export a 48 kHz, 16-bit PCM WAV and get word timings in seconds. Listen to the recording and review each timing before you animate. If you change the recording, review the timings again.

- **Web Starter** — Open `Extras/review.html`, load the WAV and word timings, approve the words and download `words.json`. Ask Claude for a narrated movie using those exact cues. In Cast Studio, select **Open movie → Include reviewed narration** and load the movie, original WAV and reviewed word file.
- **Claude Code** — Follow the [narration and timing guide](ertanlabs-what-if/references/timing.md) for the extra dependencies and audio checks. Ask Claude Code to compile against the approved words and render with the matching WAV.

Keep private recordings and credentials on your computer. Only share text and timings you are comfortable sending to a chat. No voice account or music is bundled.

## What you can change

Write your own story, choose the cast, stage reactions and adjust the camera. The illustrated renderer has a defined set of locations, actors, actions and props. The [story guide](ertanlabs-what-if/references/story.md) lists the available choices. Custom art and vertical layouts use the separate [layer workflow](ertanlabs-what-if/references/stage.md). The examples in the video include creative direction and revisions. Check your own export before publishing.

[Latest downloads and checksums](https://github.com/ErtanLabs/ertanlabs-what-if/releases/latest) · [Local kit](ertanlabs-what-if/) · [Web Starter files](web/)
