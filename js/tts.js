import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const VOICE = process.env.TTS_VOICE || 'en-US-GuyNeural';

function duration(file) {
  return parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file]).toString());
}

// Makes one padded wav per scene, concatenates them, returns { audioFile, durations }.
export function makeVoiceover(scenes, dir) {
  fs.mkdirSync(dir, { recursive: true });
  const durations = [];
  const list = [];
  scenes.forEach((s, i) => {
    const mp3 = path.join(dir, `s${i}.mp3`);
    const wav = path.join(dir, `s${i}.wav`);
    execFileSync('edge-tts', ['--voice', VOICE, '--text', s.narration, '--write-media', mp3]);
    execFileSync('ffmpeg', ['-y', '-i', mp3, '-af', 'apad=pad_dur=0.4', '-ar', '44100', '-ac', '2', wav], { stdio: 'ignore' });
    durations.push(duration(wav));
    list.push(`file '${path.resolve(wav)}'`);
  });
  const listFile = path.join(dir, 'list.txt');
  fs.writeFileSync(listFile, list.join('\n'));
  const audioFile = path.join(dir, 'voice.wav');
  execFileSync('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-c', 'copy', audioFile], { stdio: 'ignore' });
  return { audioFile, durations };
}
