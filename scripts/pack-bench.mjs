// Refresh the unlisted game using the same link. Pass the built game directory
// as the argument and the fragment from the original link on standard input.
import { createCipheriv, randomBytes } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const source = process.argv[2];
if (!source) throw new Error('Expected the Gradebench dist directory.');
const token = readFileSync(0, 'utf8').trim();
const key = Buffer.from(token, 'base64url');
if (key.length !== 16 || key.toString('base64url') !== token) throw new Error('Invalid link fragment.');

const read = file => readFileSync(join(source, file), 'utf8');
const page = read('higher-lower.html')
  .replace('<head>', '<head>\n  <meta name="referrer" content="no-referrer">')
  .replace(/<link rel="stylesheet" href="([\w.-]+\.css)(?:\?[^"]*)?">/g,
    (_, file) => '<style>' + read(file) + '</style>')
  .replace(/<script defer src="([\w.-]+\.js)(?:\?[^"]*)?"><\/script>/g,
    (_, file) => '<script>' + read(file).replace(/<\/script/gi, '<\\/script') + '</script>');
if (/<script[^>]+src=|<link[^>]+stylesheet/.test(page)) throw new Error('Unbundled page asset.');

// Web Crypto expects the authentication tag to follow the ciphertext.
const iv = randomBytes(12);
const cipher = createCipheriv('aes-128-gcm', key, iv);
const file = Buffer.concat([iv, cipher.update(page, 'utf8'), cipher.final(), cipher.getAuthTag()]);
writeFileSync(new URL('../public/bench/game.bin', import.meta.url), file);
