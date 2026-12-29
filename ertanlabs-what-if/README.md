# ErtanLabs What If for Claude Code

Create an original cartoon on your computer. The assistant can write the cast, direct a story and render an MP4 without opening an editor. Cast Studio is available if you want to make visual changes yourself.

## Ask for a film

Extract the complete `ertanlabs-what-if` folder. Give your coding assistant access to the kit and a separate project folder. Run the assistant from the kit folder or point it to [SKILL.md](SKILL.md). For example, ask the following.

> Read SKILL.md and references/story.md. Make an original 20-second silent cartoon about a lost umbrella that insists on walking home. Choose new characters, let one friend intervene, and make the ending clear without captions. Put the editable files in a new project folder beside the kit. Render an HD MP4 at 30 fps locally, check the output and give me its path. Skip the interactive editor.

A request for ideas can stop before production. For example, ask for ten English story ideas and wait for a choice. You can also request a targeted revision by describing a visible issue and its timestamp. Use a fresh project copy and a new output name when revising.

## What runs locally

A coding assistant needs local file and command access to make an MP4. The story exporter uses Python 3.10+, Node.js 22.12+, npm, FFmpeg with libx264, FFprobe and a local Chrome installation with WebGL 2. Chrome runs headlessly on a temporary loopback address. For a nonstandard Windows path or another system, set `CHROME_PATH` to the full path of the Chrome executable. Keep the browser sandbox enabled.

Run these commands from the folder containing `SKILL.md`. Use your system's Python 3 command and adjust the example paths to your authorized project location. The dependency install uses the locked npm versions and may need an internet connection.

    npm ci --prefix studio/source --ignore-scripts --no-audit --no-fund

For a first local check, copy the editable donut exercise into a new folder, compile it, and export a silent 720p movie.

    python -c "import shutil; shutil.copytree('examples/donuts','../test-film',ignore=shutil.ignore_patterns('compiled.json'))"
    python tools/story.py ../test-film --silent
    node studio/source/export-story.mjs --project ../test-film --quality preview --out ../test-film/example.mp4

## Render your own story

Give the assistant a premise. Ask it to create a fresh `cast.json` and `story.json` following the [story guide](references/story.md). They belong together in a separate folder, shown here as `../work`. Only these two files are needed to compile a silent story.

    python tools/story.py ../work --silent
    node studio/source/export-story.mjs --project ../work --quality hd --out ../work/movie.mp4

The compiler regenerates `compiled.json` and prints frame numbers you can use for still checks. The MP4 exporter requires an unused output path. Choose `preview` for 720p, `hd` for 1080p or `4k` for 2160p. The 4K profile targets 10 Mbps and limits video bitrate to 12 Mbps. The illustrated story renderer supports 16:9 landscapes, four sets, two human styles and two animal styles. The [layer renderer](references/stage.md) supports custom artwork and vertical layouts.

For a project from the web edition, copy the `cast` and `story` objects from `movie.json` into those separate files and validate them with the compiler. If you see an error, ask for a correction using the exact error message.

## Optional narration and editing

- For narration, use your recording or a licensed take. Follow the [timing guide](references/timing.md) to review actual word boundaries before compiling. The exporter expects the matching WAV. Use `python -m pip install -r requirements.txt` for the additional audio checks and image tools.
- For an interactive preview, open [Cast Studio](studio/Cast_Studio_EN.html) in a desktop browser, choose **Open film** and load the generated `compiled.json`. **Load WAV** opens the matching take. **Export cast** saves character changes for recompilation.
- The [museum exercise](studio/README.md) and [donut project](examples/donuts/story.json) are examples. See the [tool guide](references/tools.md) for details about the workflow.

## Privacy and credits

Keep personal recordings, credentials and work files outside this kit. Inspect the exported picture and sound before release. No voice, music, personal project files or service account is supplied. Three.js powers the sets under its [MIT license](studio/THREE-LICENSE.txt). The optional local dependencies, browser and encoder are installed separately.
