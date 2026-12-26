// 把每个项目的 index.html + style.css + app.js 压成一个文件 dist/<项目>.html，由 src/worker.js 直接返回。
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { transform } from 'esbuild';

const root = new URL('../', import.meta.url);
await mkdir(new URL('dist/', root), { recursive: true });

for (const app of ['home', 'story', 'codewords', 'holdem']) {
  const src = (f) => readFile(new URL(`apps/${app}/${f}`, root), 'utf8');
  const min = async (f, loader) =>
    (await transform(await src(f), { loader, minify: true, charset: 'utf8' })).code.trim();
  const [html, style, script] = await Promise.all([
    src('index.html'),
    min('style.css', 'css'),
    min('app.js', 'js'),
  ]);
  const page = html.replace('{{style}}', () => style).replace('{{script}}', () => script);
  await writeFile(new URL(`dist/${app}.html`, root), page);
  console.log(`${app}: ${(page.length / 1024).toFixed(1)} KB`);
}
