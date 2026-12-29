// Render a compiled Cast Studio story. The project supplies data only.
import { parseArgs, promisify } from 'node:util';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, constants } from 'node:fs';
import { copyFile, link, mkdir, mkdtemp, readFile, rmdir, stat, unlink, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, join, extname, dirname } from 'node:path';
import { createInterface } from 'node:readline';
import puppeteer from 'puppeteer-core';

const root = fileURLToPath(new URL('.', import.meta.url));
const run = promisify(execFile);
const profiles = {
  preview: { width:1280, height:720, target:'3M', max:'4M', buffer:'1M' },
  hd:      { width:1920, height:1080, target:'7M', max:'9M', buffer:'2M' },
  '4k':    { width:3840, height:2160, target:'10M', max:'12M', buffer:'1500k' }
};
const help = [
  'node export-story.mjs --project ./story --out first.mp4 [--quality preview|hd|4k] [--audio take.wav]',
  'node export-story.mjs --project ./story --frames 0,10,45 --folder stills [--quality preview|hd|4k]',
  'Use a folder containing compiled.json. Frame numbers start at zero. Default quality is preview.',
  'An audio-timed MP4 requires the exact WAV used at compilation. A silent story accepts no WAV.',
  'Choose new output paths. Set CHROME_PATH if Chrome is installed elsewhere.'
].join('\n');

function frameCount(seconds, fps) {
  const n = seconds * fps;
  // Accept roundoff at whole-frame boundaries without hiding a partial frame.
  return Math.max(1, Math.ceil(n - Number.EPSILON * Math.max(1, n) * 4));
}

async function loadStory(project) {
  const path = join(resolve(project), 'compiled.json');
  const data = JSON.parse((await readFile(path,'utf8')).replace(/^\uFEFF/,''));
  if (!data || ![24,25,30,50,60].includes(data.fps) ||
      !Number.isSafeInteger(data.frames) || data.frames < 1 ||
      !Number.isFinite(data.seconds) || data.seconds <= 0 ||
      data.frames !== frameCount(data.seconds, data.fps)) {
    throw Error('Check fps, frames and seconds in compiled.json. Recompile the timeline.');
  }
  if (data.audioSha256 !== null && (typeof data.audioSha256 !== 'string' ||
      !/^[0-9a-f]{64}$/.test(data.audioSha256))) {
    throw Error('Expected audioSha256 from the compiler, or null for a silent story.');
  }
  return data;
}

async function fingerprint(path) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  return hash.digest('hex');
}

async function probe(path, wav=false) {
  const fields = 'stream=codec_name,codec_type,width,height,sample_rate,channels,time_base,' +
    'start_time,duration,duration_ts,avg_frame_rate,nb_frames,bit_rate:format=duration,size,format_name';
  const { stdout } = await run('ffprobe', [
    '-v','error','-protocol_whitelist','file', ...(wav ? ['-f','wav'] : []),
    '-show_entries', fields, '-of','json','-i',path
  ], { windowsHide:true });
  return JSON.parse(stdout);
}

async function verifyTake(path, story) {
  if (story.audioSha256 === null) throw Error('This story was compiled without sound. Recompile with the reviewed take.');
  if (extname(path).toLowerCase() !== '.wav' || !(await stat(path)).isFile()) {
    throw Error('Expected a local PCM WAV recording.');
  }
  if (await fingerprint(path) !== story.audioSha256) throw Error('WAV fingerprint mismatch. Use the take reviewed at compilation.');
  const info = await probe(path,true);
  const a = info.streams[0], rate = Number(a?.sample_rate);
  if (info.format.format_name !== 'wav' || info.streams.length !== 1 || a.codec_type !== 'audio' ||
      !a.codec_name.startsWith('pcm_') || !Number.isSafeInteger(rate) || rate <= 0 ||
      !Number.isSafeInteger(a.duration_ts) || a.duration_ts < 1 || a.time_base !== '1/' + rate) {
    throw Error('Cannot establish an exact sample count from this recording. Use a PCM WAV.');
  }
  if (Math.abs(story.seconds * rate - a.duration_ts) > 1 ||
      Math.ceil(a.duration_ts * story.fps / rate) !== story.frames) {
    throw Error('The reviewed WAV length and compiled timeline disagree. Recompile without trimming the recording.');
  }
  return a.duration_ts / rate;
}

// Only modules in the installed toolkit are served. No project file is ever
// treated as a page, a script or a path in this local server.
async function openSite(width,height) {
  const html = '<!doctype html><meta charset="utf-8"><script type="importmap">' +
    '{"imports":{"three":"./node_modules/three/build/three.module.js"}}</script>' +
    '<canvas id="film" width="' + width + '" height="' + height + '"></canvas>';
  const server = createServer(async (req,res) => {
    if (req.method !== 'GET' || req.headers.host !== '127.0.0.1:' + server.address()?.port) {
      res.writeHead(403).end();return;
    }
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; img-src data: blob:; frame-ancestors 'none'");
    if (req.url === '/') {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);return;
    }
    if (!/^\/[a-zA-Z0-9_-]+\.js$/.test(req.url) &&
        !['/node_modules/three/build/three.module.js','/node_modules/three/build/three.core.js'].includes(req.url)) {
      res.writeHead(404).end();return;
    }
    try {
      const js = await readFile(join(root,req.url.slice(1)));
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'}).end(js);
    } catch { res.writeHead(404).end(); }
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return server;
}

async function closeCamera(browser) {
  if(!browser)return;
  const child=browser.process();
  // The export is complete. Bound shutdown if a busy headless browser stops responding.
  let timer;
  const closed = await Promise.race([
    (async () => {
      if (!child) { await browser.close(); return true; }
      if (child.exitCode !== null || child.signalCode !== null) return true;
      const exited = once(child,'exit').then(() => true);
      // Release the WebGL document before asking this private instance to quit.
      const session = await browser.target().createCDPSession();
      const pages = await browser.pages();
      await Promise.allSettled(pages.map(page => page.close()));
      if (child.exitCode === null && child.signalCode === null) {
        await session.send('Browser.close').catch(() => {});
      }
      return await exited;
    })().catch(() => false),
    new Promise(resolve => { timer = setTimeout(() => resolve(false), 12000); })
  ]);
  clearTimeout(timer);
  if (!closed) {
    console.warn('The render browser did not close normally. Stopping the export session.');
    try { await Promise.race([browser.disconnect(), new Promise(r=>setTimeout(r,500))]); } catch {}
    if (child && child.exitCode === null && child.signalCode === null) {
      try { child.kill(); } catch (error) { console.warn(error.message); }
    }
  }
}
async function startCamera(origin, profile, data) {
  const { width,height } = profile;
  const args = ['--disable-background-networking','--disable-sync','--disable-component-update',
    '--no-first-run','--mute-audio','--enable-webgl','--window-size=' + width + ',' + height];
  const browser = await puppeteer.launch({
    executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true,pipe:true,timeout:90000,defaultViewport:{width,height,deviceScaleFactor:1},args
  });
  try {
    const page = await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request',r => r.url().startsWith(origin + '/') ? r.continue() : r.abort());
    let failure;
    page.on('pageerror',e => { failure = e; });
    await page.goto(origin + '/', {waitUntil:'domcontentloaded',timeout:90000});
    await page.evaluate(async (story,w,h) => {
      const {createStory} = await import(location.origin + '/story.js');
      const canvas = document.getElementById('film');
      const movie = await createStory(canvas,story);
      let lost = false;
      window.addEventListener('webglcontextlost', () => { lost=true; }, true);
      window.take = async (frame,still) => {
        await movie.draw(frame);
        if (lost) throw Error('WebGL context lost.');
        if (canvas.width !== w || canvas.height !== h) throw Error('Unexpected canvas dimensions.');
        const image = canvas.toDataURL(still ? 'image/png' : 'image/jpeg', w === 3840 ? 1 : .985);
        return image.slice(image.indexOf(',') + 1);
      };
    }, data,width,height);
    return {
      browser,
      async take(n,still) {
        const encoded = await page.evaluate((frame,png) => window.take(frame,png),n,still);
        if (failure) throw failure;
        if (!encoded) throw Error('No pixels returned for frame ' + n);
        return Buffer.from(encoded,'base64');
      }
    };
  } catch (error) { await closeCamera(browser);throw error; }
}

function encoder(file,audio,fps,profile) {
  const args = ['-hide_banner','-loglevel','error','-xerror','-nostdin','-n',
    '-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0'];
  // The WAV plays in full. The picture can extend by less than one frame.
  if (audio) args.push('-protocol_whitelist','file','-f','wav','-i',audio,
    '-map','0:v:0','-map','1:a:0','-c:a','aac','-ar','48000','-ac','2','-b:a','256k');
  else args.push('-map','0:v:0','-an');
  args.push('-map_metadata','-1','-map_chapters','-1',
    '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-preset','fast','-b:v',profile.target,'-maxrate:v',profile.max,'-bufsize:v',profile.buffer,
    '-g',String(fps*2),'-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709',
    '-color_trc','bt709','-color_primaries','bt709','-movie_timescale','48000','-movflags','+faststart',file);
  const proc = spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true});
  let failure;
  proc.stdin.on('error',e => { failure=e; });
  const closed = once(proc,'close').then(([code]) => code).catch(e => {failure=e;return -1;});
  return {
    async push(buffer) {
      if (failure) throw failure;
      if (proc.exitCode !== null || proc.stdin.destroyed) throw Error('FFmpeg closed its input early.');
      // Back pressure limits the live pipe to one frame, even for long films.
      await new Promise((ok,fail) => proc.stdin.write(buffer,e => e ? fail(e) : ok()));
    },
    async finish() {
      proc.stdin.end();
      const code = await closed;
      if (failure) throw failure;
      if (code !== 0) throw Error('FFmpeg exited with status ' + code);
    },
    async stop() {
      if (proc.exitCode === null && proc.signalCode === null) proc.kill();
      await closed;
    }
  };
}

// One H.264 packet per frame, measured in decode order. Keep only one second
// of packet sizes in memory. A shorter film reports its total encoded bits.
async function packets(file,fps) {
  const child = spawn('ffprobe',['-v','error','-select_streams','v:0','-show_entries',
    'packet=size','-of','csv=p=0','-i',file],{stdio:['ignore','pipe','inherit'],windowsHide:true});
  let error;
  const done = once(child,'close').then(([code])=>code).catch(e=>{error=e;return -1;});
  const ring = Array(fps).fill(0);
  let sum = 0, peak = 0, count = 0;
  for await (const line of createInterface({input:child.stdout,crlfDelay:Infinity})) {
    if (!line.trim()) continue;
    const size = Number(line.split(',')[0]);
    if (!Number.isSafeInteger(size) || size < 1) { error = Error('Could not measure the video packets.');break; }
    const index = count++ % fps;
    sum += size - ring[index];
    ring[index] = size;
    peak = Math.max(peak,sum);
  }
  if (error) child.kill();
  const code = await done;
  if (error) throw error;
  if (code !== 0) throw Error('FFprobe could not count the video packets.');
  return {count,peakBits:8*peak};
}

async function verifyOutput(file,story,profile,takeSeconds) {
  const info = await probe(file);
  const [v,a] = info.streams;
  const {fps,frames} = story;
  if (info.streams.length !== (takeSeconds ? 2 : 1) || v?.codec_name !== 'h264' ||
      v.width !== profile.width || v.height !== profile.height || Number(v.nb_frames) !== frames ||
      v.avg_frame_rate !== fps + '/1' || Number(v.start_time) !== 0 ||
      !(Math.abs(Number(v.duration)-frames/fps) < .000002)) {
    throw Error('Output video format, frame count, start or duration does not match the timeline.');
  }
  if (takeSeconds && (a?.codec_name !== 'aac' || a.sample_rate !== '48000' || a.channels !== 2 ||
      Number(a.start_time) !== 0 || !(Math.abs(Number(a.duration)-takeSeconds) <= 2/48000) ||
      Math.abs(Number(v.duration)-Number(a.duration)) > 1/fps + 2/48000)) {
    throw Error('Output audio start or duration does not match the reviewed recording.');
  }
  const {count,peakBits} = await packets(file,fps);
  if (count !== frames) throw Error('Encoded packet count does not match the timeline.');
  if (profile.width === 3840 && peakBits > 12_000_000) {
    throw Error('4K output exceeded 12 Mbps over a one-second window. Review the encoder settings.');
  }
  return {
    width:v.width, height:v.height, fps, frames:count, bytes:Number(info.format.size),
    videoSeconds:Number(v.duration), videoBps:Number(v.bit_rate), maxOneSecondBits:peakBits,
    audioSeconds:a ? Number(a.duration) : null, audioBps:a ? Number(a.bit_rate) : null,
    audioStartSeconds:a ? Number(a.start_time) : null, reviewedWavSeconds:takeSeconds
  };
}

async function renderVideo(camera,output,audio,story,profile,takeSeconds) {
  const scratch = await mkdtemp(join(dirname(output),'.cast-render-'));
  const temp = join(scratch,'video.mp4');
  let video;
  try {
    video = encoder(temp,audio,story.fps,profile);
    for (let frame=0; frame<story.frames; frame++) {
      await video.push(await camera.take(frame,false));
      if (frame % story.fps === 0 || frame + 1 === story.frames) console.log((frame+1) + ' / ' + story.frames);
    }
    await video.finish();
    if (audio && await fingerprint(audio) !== story.audioSha256) throw Error('The WAV changed during export.');
    const report = await verifyOutput(temp,story,profile,takeSeconds);
    // Publish only a verified file. Never overwrite another render.
    try { await link(temp,output); }
    catch (error) {
      if (error.code === 'EEXIST') throw error;
      await copyFile(temp,output,constants.COPYFILE_EXCL);
    }
    console.log(JSON.stringify({...report,output},null,2));
  } finally {
    await video?.stop();
    await unlink(temp).catch(e=>{if(e.code !== 'ENOENT') throw e;});
    await rmdir(scratch);
  }
}

async function main() {
  const options = Object.fromEntries(['project','out','quality','audio','frames','folder'].map(k=>[k,{type:'string'}]));
  options.help = {type:'boolean',short:'h'};
  const {values:o} = parseArgs({options});
  if (o.help) {console.log(help);return;}
  const quality = o.quality ?? 'preview';
  if (!o.project || !Object.hasOwn(profiles,quality)) throw Error(help);
  const profile = profiles[quality];
  const story = await loadStory(o.project);
  const still = o.frames !== undefined;
  const audio = o.audio === undefined ? null : resolve(o.audio);
  const pathFor = frame => join(resolve(o.folder),'f' + String(frame).padStart(4,'0') + '.png');
  let selection,output;
  if (still) {
    if (!o.folder || o.out !== undefined || !/^\d+(,\d+)*$/.test(o.frames)) throw Error(help);
    selection = [...new Set(o.frames.split(',').map(Number))];
    for (const n of selection) {
      if (n >= story.frames) throw Error('Choose frames from 0 through ' + (story.frames-1));
      if (existsSync(pathFor(n))) throw Error('Output exists. ' + pathFor(n));
    }
  } else {
    if (!o.out || o.folder !== undefined || extname(o.out).toLowerCase() !== '.mp4') throw Error(help);
    output = resolve(o.out);
    if (existsSync(output)) throw Error('Output exists. ' + output);
    if (story.audioSha256 !== null && !audio) throw Error('Supply the reviewed WAV with --audio.');
  }
  const takeSeconds = audio ? await verifyTake(audio,story) : null;
  if (!existsSync(join(root,'story.js'))) throw Error('Missing story.js in the toolkit.');
  await mkdir(still ? resolve(o.folder) : dirname(output),{recursive:true});
  const server = await openSite(profile.width,profile.height);
  const origin = 'http://127.0.0.1:' + server.address().port;
  let camera;
  try {
    camera = await startCamera(origin,profile,story);
    if (still) {
      for (const frame of selection) {
        await writeFile(pathFor(frame),await camera.take(frame,true),{flag:'wx'});
        console.log(pathFor(frame));
      }
    } else {
      await renderVideo(camera,output,audio,story,profile,takeSeconds);
    }
  } finally {
    server.close();
    server.closeAllConnections();
    await closeCamera(camera?.browser);
  }
}

main().catch(error => {console.error(error.message);process.exitCode=1;}).finally(() => {
  // Normally exit when all handles drain. Only a leaked transport keeps this CLI alive.
  setTimeout(() => process.exit(process.exitCode ?? 0), 2500).unref();
});
