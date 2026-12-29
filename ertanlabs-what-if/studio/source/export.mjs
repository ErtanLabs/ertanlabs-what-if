// ErtanLabs Cast Studio | deterministic 30 fps export, using only local modules.
import { parseArgs } from 'node:util';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, mkdir, stat, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve, join, extname, dirname } from 'node:path';
import puppeteer from 'puppeteer-core';

const root=fileURLToPath(new URL('.',import.meta.url));
const fps=30, length=453;
const help=[
  'node export.mjs --out film.mp4 [--width 1920] [--audio mix.wav] [--cast cast.json]',
  'node export.mjs --frames 0,82,452 --folder stills [--width 960] [--cast cast.json]',
  'Widths 960, 1280 or 1920. Frames 0 through 452. Choose unused output paths.'
].join('\n');

function checkCast(data) {
  const roles=['lead','partner','visitor'], colors=['coat','hair','skin'];
  const exact=(o,fields)=>o && typeof o==='object' && !Array.isArray(o) &&
    Object.keys(o).length===fields.length && fields.every(k=>Object.hasOwn(o,k));
  if(!exact(data,roles))throw Error('Invalid cast roles.');
  for(const role of roles){
    const a=data[role];
    if(!(exact(a,['cut',...colors]) || (exact(a,['cut','style',...colors]) && ['round','classic','cat','fox'].includes(a.style))) || !['sweep','curl','bob','crop','smooth'].includes(a.cut) ||
      !colors.every(k=>typeof a[k]==='string' && /^#[0-9a-f]{6}$/i.test(a[k])))
      throw Error('Invalid character settings for '+role+'.');
  }
  return data;
}

async function localSite(width,height){
  const html='<!doctype html><meta charset="utf-8"><script type="importmap">'+
    '{"imports":{"three":"./node_modules/three/build/three.module.js"}}</script>'+
    '<canvas id="film" width="'+width+'" height="'+height+'"></canvas>';
  const server=createServer(async(req,res)=>{
    if(req.method!=='GET' || req.headers.host!=='127.0.0.1:'+server.address().port){
      res.writeHead(403).end();return;
    }
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self' 'unsafe-inline'; img-src data: blob:; frame-ancestors 'none'");
    if(req.url==='/') {
      res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);return;
    }
    if(!/^\/[a-zA-Z0-9_-]+\.js$/.test(req.url) &&
      !['/node_modules/three/build/three.module.js','/node_modules/three/build/three.core.js'].includes(req.url)){
      res.writeHead(404).end();return;
    }
    try{
      const js=await readFile(join(root,req.url.slice(1)));
      res.writeHead(200,{'Content-Type':'text/javascript; charset=utf-8'}).end(js);
    }catch{res.writeHead(404).end();}
  });
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  return server;
}

async function openFilm(origin,width,height,cast){
  const args=['--disable-background-networking','--disable-sync','--disable-component-update',
    '--no-first-run','--mute-audio','--disable-dev-shm-usage','--enable-webgl',
    '--window-size='+width+','+height];
  const browser=await puppeteer.launch({
    executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless:true,defaultViewport:{width,height,deviceScaleFactor:1},args
  });
  try {
    const page=await browser.newPage();
    await page.setRequestInterception(true);
    page.on('request',r=>r.url().startsWith(origin+'/')?r.continue():r.abort());
    page.on('pageerror',error=>console.error(error.message));
    await page.goto(origin+'/',{waitUntil:'domcontentloaded'});
    await page.evaluate(async (data,w,h)=>{
      const {createFilm,defaultCast}=await import(location.origin+'/film.js');
      const canvas=document.querySelector('#film');
      const movie=createFilm(canvas);
      const cast=data || structuredClone(defaultCast);
      window.take=(frame,png)=>{
        movie.draw(frame/30,cast);
        if(canvas.width!==w || canvas.height!==h)throw Error('Unexpected canvas dimensions.');
        return canvas.toDataURL(png?'image/png':'image/jpeg',0.975).split(',')[1];
      };
    },cast,width,height);
    return {browser,page};
  }catch(e){await browser.close();throw e;}
}

function encoder(output,audio){
  const args=['-hide_banner','-loglevel','error','-nostdin','-n','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','pipe:0'];
  if(audio)args.push('-protocol_whitelist','file','-i',audio,'-map','0:v:0','-map','1:a:0',
    '-af','atrim=end=15.1,asetpts=PTS-STARTPTS,apad=whole_dur=15.1,afade=t=out:st=15.055:d=0.045',
    '-c:a','aac','-ar','48000','-ac','2','-b:a','256k');
  else args.push('-an');
  args.push('-map_metadata','-1','-map_chapters','-1','-t','15.1',
    '-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p',
    '-c:v','libx264','-preset','fast','-b:v','7M','-maxrate:v','9M','-bufsize:v','2M',
    '-pix_fmt','yuv420p','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
    '-r','30','-movflags','+faststart',output);
  const proc=spawn('ffmpeg',args,{stdio:['pipe','ignore','inherit'],windowsHide:true});
  let error;
  proc.stdin.on('error',e=>error=e);
  const closed=once(proc,'close').then(([code])=>code).catch(e=>{error=e;return -1;});
  return {
    async write(buffer){
      if(error)throw error;
      await new Promise((ok,fail)=>proc.stdin.write(buffer,e=>e?fail(e):ok()));
    },
    async finish(){
      proc.stdin.end();
      const code=await closed;
      if(error)throw error;
      if(code!==0)throw Error('FFmpeg exited with status '+code+'.');
    },
    stop(){if(proc.exitCode===null)proc.kill();}
  };
}

async function main(){
  const options=Object.fromEntries(['out','width','audio','cast','frames','folder'].map(k=>[k,{type:'string'}]));
  options.help={type:'boolean',short:'h'};
  const {values:o}=parseArgs({options});
  if(o.help){console.log(help);return;}
  const width=Number(o.width??1920),height=width*9/16;
  const png=o.frames!==undefined;
  if(![960,1280,1920].includes(width))throw Error(help);
  let frames,output,audio,cast=null;
  if(png){
    if(!o.folder || o.out || o.audio || !/^\d+(,\d+)*$/.test(o.frames))throw Error(help);
    frames=[...new Set(o.frames.split(',').map(Number))];
    if(frames.some(n=>n>=length))throw Error(help);
    output=resolve(o.folder);
  }else{
    if(!o.out || o.folder || extname(o.out).toLowerCase()!=='.mp4')throw Error(help);
    output=resolve(o.out);
    frames=Array.from({length},(_,i)=>i);
    if(o.audio){
      audio=resolve(o.audio);
      if(!(await stat(audio)).isFile())throw Error('Expected an audio file.');
    }
  }
  const dest=n=>png?join(output,'f'+String(n).padStart(4,'0')+'.png'):output;
  for(const n of png?frames:[0])if(existsSync(dest(n)))throw Error('Output exists. '+dest(n));
  if(o.cast){
    if((await stat(o.cast)).size>8192)throw Error('Cast file is too large.');
    cast=checkCast(JSON.parse((await readFile(o.cast,'utf8')).replace(/^\uFEFF/,'')));
  }
  if(!existsSync(join(root,'film.js')))throw Error('Missing film.js in the demo folder.');
  await mkdir(png?output:dirname(output),{recursive:true});
  const server=await localSite(width,height);
  const origin='http://127.0.0.1:'+server.address().port;
  let session,video;
  try{
    session=await openFilm(origin,width,height,cast);
    if(!png)video=encoder(output,audio);
    for(const n of frames){
      const raw=await session.page.evaluate((frame,still)=>window.take(frame,still),n,png);
      if(!raw)throw Error('Canvas returned no pixels at frame '+n+'.');
      const buffer=Buffer.from(raw,'base64');
      if(png){
        await writeFile(dest(n),buffer,{flag:'wx'});
        console.log(dest(n));
      }else{
        await video.write(buffer);
        if(n%30===0 || n===length-1)console.log((n+1)+' / '+length);
      }
    }
    if(video){await video.finish();console.log(output);}
  }finally{
    video?.stop();
    server.close();
    server.closeAllConnections();
    await session?.browser.close();
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
