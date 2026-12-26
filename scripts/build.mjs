// 把 src/index.html + style.css + app.js 压成一个文件 dist/page.html，由 worker 直接返回。
// 用法：node scripts/build.mjs [app ...]，不写就是全部。
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { transform } from 'esbuild';

const root = new URL('../apps/', import.meta.url);
const all = ['home', 'story', 'codewords', 'holdem'];
const pick = process.argv.slice(2);

for (const app of pick.length ? pick : all) {
  if (!all.includes(app)) throw new Error(`没有这个项目：${app}`);
  const src = (f) => readFile(new URL(`${app}/src/${f}`, root), 'utf8');
  const min = async (f, loader) => (await transform(await src(f), { loader, minify: true, charset: 'utf8' })).code.trim();
  const [html, style, script] = await Promise.all([src('index.html'), min('style.css', 'css'), min('app.js', 'js')]);
  const page = html.replace('{{style}}', () => style).replace('{{script}}', () => script);
  await mkdir(new URL(`${app}/dist/`, root), { recursive: true });
  await writeFile(new URL(`${app}/dist/page.html`, root), page);
  console.log(`${app}: ${(page.length / 1024).toFixed(1)} KB`);
}
