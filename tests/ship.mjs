// One command to publish getscamprep.com:  npm run ship
//
// It refuses to upload unless the checks pass, so the site can never go live
// untested. In order:
//   1. Confirms you are on `main` with every site change committed (Wrangler
//      uploads whatever is in the folder, committed or not).
//   2. Clean build, static checks, and the browser tests in Chrome at desktop and
//      phone size (`npm run test:quick`). Any FAIL stops here; nothing is uploaded.
//   3. Uploads dist/ to Cloudflare Pages (the only step that changes the live site).
//   4. Checks the live site against what was just built (`live-checks.mjs`).
//
// It does not push to GitHub. Run `git push origin main` afterward as the backup.
//
//   SHIP_DRY_RUN=1 npm run ship    run steps 1 and 2 only, then say what would be uploaded
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dryRun = process.env.SHIP_DRY_RUN === '1';
const DEPLOY = ['wrangler', 'pages', 'deploy', 'dist', '--project-name=sprysafe-site', '--branch=main'];

const out = (cmd, args) => spawnSync(cmd, args, { cwd: repo, encoding: 'utf8' }).stdout.trim();
const run = (cmd, args) => spawnSync(cmd, args, { cwd: repo, stdio: 'inherit' }).status === 0;
const stop = (why) => { console.error(`\nNOT PUBLISHED. ${why}\n`); process.exit(1); };
const step = (n, what) => console.log(`\n=== ${n}. ${what} ===`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

step(1, 'Checking the branch and that everything is committed');
const branch = out('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
if (branch !== 'main') stop(`You are on the branch "${branch}". Publishing happens from main: merge the change into main first.`);
// Anything that ends up in the built site: changed OR brand-new files count.
const loose = out('git', ['status', '--porcelain', '--', 'src', 'public', 'astro.config.mjs', 'package.json', 'package-lock.json']);
if (loose) stop(`These site files are not committed yet, and the upload would include them anyway:\n${loose}\nCommit them (or put them back), then run this again.`);
const commit = out('git', ['log', '-1', '--format=%h %s']);
console.log(`On main at ${commit}`);

step(2, 'Clean build, static checks, and browser tests (Chrome, desktop and phone)');
if (!run('npm', ['run', 'test:quick'])) stop('A check failed (see FAIL lines above). Fix it, commit, and run this again.');

if (dryRun) {
  console.log(`\nDry run: checks passed. Nothing was uploaded. A real run would now run:\n  npx ${DEPLOY.join(' ')}\n`);
  process.exit(0);
}

step(3, 'Uploading to Cloudflare Pages (this changes getscamprep.com)');
if (!run('npx', DEPLOY)) stop('The upload did not finish. The live site is unchanged unless Wrangler printed "Deployment complete!" above.');

step(4, 'Checking the live site against this build');
await sleep(15000);
let live = run('npm', ['--prefix', 'tests', 'run', 'live']);
if (!live) {
  console.log('\nThe live check failed. Cloudflare can take a moment to switch over, so trying once more in 45 seconds...');
  await sleep(45000);
  live = run('npm', ['--prefix', 'tests', 'run', 'live']);
}
if (!live) {
  console.error(`\nPUBLISHED, BUT THE LIVE CHECK FAILED (see FAIL lines above).\nIf the site looks wrong: Cloudflare, Workers & Pages, sprysafe-site, Deployments, and roll back to the previous production deployment (SITE-OPS.md).\n`);
  process.exit(1);
}
console.log(`\nPublished ${commit} and the live site matches it.\nLast step, the off-site backup:  git push origin main\nThen the 2-minute phone check in TESTING.md.\n`);
