/**
 * 三端一键构建打包脚本（Web / Android / PC）
 *
 * 流程：前置检查 → 统一递增版本号（三端同版本）→ 依次打包 Web → Android → PC
 *
 * 用法：
 *   node scripts/release-all.cjs              # 统一递增版本号并打包三端
 *   node scripts/release-all.cjs --skip-bump  # 不递增版本号，按当前版本打包三端
 *
 * 产物：
 *   Web:     apps/client/dist/
 *   Android: apps/client/apk/盛世天机-v{版本}.apk
 *   PC:      apps/pc/release/portable/  +  release/installer/
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const REPO = path.resolve(__dirname, '..');
const CLIENT = path.join(REPO, 'apps', 'client');
const PC = path.join(REPO, 'apps', 'pc');
const REPO_PKG = path.join(REPO, 'package.json');
const CLIENT_PKG = path.join(CLIENT, 'package.json');
const PC_PKG = path.join(PC, 'package.json');
const TAURI_CONF = path.join(PC, 'src-tauri', 'tauri.conf.json');
const GRADLE = path.join(CLIENT, 'android', 'app', 'build.gradle');
const RELEASE_DIR = path.join(REPO, 'release');

// ── 解析命令行参数 ──────────────────────────────────────────────
const args = process.argv.slice(2);
const config = { skipBump: false };

for (const arg of args) {
  if (arg === '--skip-bump') {
    config.skipBump = true;
  } else {
    console.error(`未知参数: ${arg}`);
    process.exit(1);
  }
}

// ── 工具函数 ────────────────────────────────────────────────────
function log(step, msg) {
  console.log(`\n[${step}] ${msg}`);
}

function run(cmd, opts = {}) {
  console.log(`  > ${cmd}`);
  return execSync(cmd, { cwd: REPO, stdio: 'inherit', ...opts });
}

function bump(v) {
  const [maj, min, pat] = v.split('.').map(Number);
  let np = pat + 1, nm = min, nM = maj;
  if (np >= 10) { np = 0; nm += 1; }
  if (nm >= 10) { nm = 0; nM += 1; }
  return `${nM}.${nm}.${np}`;
}

// ── 主流程 ──────────────────────────────────────────────────────
function main() {
  // 1. 前置检查
  log('1/7', '检查构建环境...');
  try { run('node --version'); } catch { console.error('错误：未找到 Node.js'); process.exit(1); }
  try { run('rustc --version'); } catch { console.error('错误：未找到 Rust'); process.exit(1); }

  // 2. 统一递增版本号（三端同版本）
  let ver;
  if (config.skipBump) {
    log('2/7', '跳过版本号递增');
    ver = JSON.parse(fs.readFileSync(CLIENT_PKG, 'utf-8')).version;
    console.log(`  当前版本 ${ver}`);
  } else {
    log('2/7', '统一递增版本号（三端同版本）...');
    const repoPkg = JSON.parse(fs.readFileSync(REPO_PKG, 'utf-8'));
    const clientPkg = JSON.parse(fs.readFileSync(CLIENT_PKG, 'utf-8'));
    const pcPkg = JSON.parse(fs.readFileSync(PC_PKG, 'utf-8'));
    const tauriConf = JSON.parse(fs.readFileSync(TAURI_CONF, 'utf-8'));
    ver = bump(clientPkg.version);

    // 仓库根 / client / pc package.json
    repoPkg.version = ver;
    clientPkg.version = ver;
    pcPkg.version = ver;
    fs.writeFileSync(REPO_PKG, JSON.stringify(repoPkg, null, 2) + '\n');
    fs.writeFileSync(CLIENT_PKG, JSON.stringify(clientPkg, null, 2) + '\n');
    fs.writeFileSync(PC_PKG, JSON.stringify(pcPkg, null, 2) + '\n');

    // tauri.conf.json
    tauriConf.version = ver;
    fs.writeFileSync(TAURI_CONF, JSON.stringify(tauriConf, null, 2) + '\n');

    // android build.gradle（versionCode / versionName）
    const [maj, min, pat] = ver.split('.').map(Number);
    const versionCode = maj * 10000 + min * 100 + pat;
    let gradle = fs.readFileSync(GRADLE, 'utf8');
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
    gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${ver}"`);
    fs.writeFileSync(GRADLE, gradle);

    console.log(`  ${clientPkg.version} → ${ver} (versionCode: ${versionCode})`);
  }

  // 3. Web 端
  log('3/7', '打包 Web 端...');
  run('node apps/client/scripts/build-web.cjs --skip-bump');

  // 4. Android 端
  log('4/7', '打包 Android 端...');
  run('node apps/client/scripts/build-apk.cjs --skip-bump');

  // 5. PC 端
  log('5/7', '打包 PC 端...');
  run('node apps/pc/scripts/build-pc.cjs --skip-bump');

  // 6. 收集三端产物到根目录 release/（分类管理）
  log('6/7', '收集产物到根目录 release/ ...');

  // Web → release/web/
  const webSrc = path.join(CLIENT, 'dist');
  if (fs.existsSync(webSrc)) {
    fs.mkdirSync(path.join(RELEASE_DIR, 'web'), { recursive: true });
    fs.cpSync(webSrc, path.join(RELEASE_DIR, 'web'), { recursive: true });
    console.log('  ✓ [web]     → release/web/');
  } else {
    console.log('  ✗ [web]     未找到 dist/');
  }

  // Android → release/android/
  const apkSrc = path.join(CLIENT, 'apk');
  if (fs.existsSync(apkSrc)) {
    fs.mkdirSync(path.join(RELEASE_DIR, 'android'), { recursive: true });
    for (const f of fs.readdirSync(apkSrc)) {
      if (f.endsWith('.apk')) {
        fs.copyFileSync(path.join(apkSrc, f), path.join(RELEASE_DIR, 'android', f));
        console.log(`  ✓ [android] → release/android/${f}`);
      }
    }
  } else {
    console.log('  ✗ [android] 未找到 apk/');
  }

  // PC → release/pc/{portable,installer}/
  const pcRelease = path.join(PC, 'release');
  for (const sub of ['portable', 'installer']) {
    const src = path.join(pcRelease, sub);
    if (fs.existsSync(src)) {
      fs.mkdirSync(path.join(RELEASE_DIR, 'pc', sub), { recursive: true });
      fs.cpSync(src, path.join(RELEASE_DIR, 'pc', sub), { recursive: true });
      console.log(`  ✓ [pc]      → release/pc/${sub}/`);
    } else {
      console.log(`  ✗ [pc]     未找到 release/${sub}/`);
    }
  }

  // 6.5 清理中间产物（工作区只保留根目录 release/，其余构建产物全部删除）
  log('6.5/7', '清理中间产物...');
  const cleanTargets = [
    // Web
    path.join(CLIENT, 'dist'),
    // Android
    path.join(CLIENT, 'apk'),
    path.join(CLIENT, 'android', 'app', 'build'),
    path.join(CLIENT, 'android', 'build'),
    path.join(CLIENT, 'android', '.gradle'),
    path.join(CLIENT, 'android', 'app', 'src', 'main', 'assets', 'public'),
    path.join(CLIENT, 'android', 'app', 'src', 'main', 'assets', 'capacitor.plugins.json'),
    path.join(CLIENT, 'android', 'app', 'src', 'main', 'assets', 'capacitor.config.json'),
    path.join(CLIENT, 'android', 'capacitor-cordova-android-plugins', 'build'),
    // PC
    path.join(PC, 'release'),
    path.join(PC, 'dist'),
    path.join(PC, 'src-tauri', 'gen'),
    path.join(PC, 'src-tauri', 'target'),
  ];
  let removed = 0;
  for (const p of cleanTargets) {
    if (fs.existsSync(p)) {
      fs.rmSync(p, { recursive: true, force: true });
      removed++;
    }
  }
  console.log(`  ✓ 已清理 ${removed} 项中间产物`);

  // 7. 汇总产物
  log('7/7', `三端打包完成（v${ver}），统一产物目录：`);
  console.log('  release/');
  console.log('  ├─ web/       （Web 站点文件）');
  console.log('  ├─ android/   （APK 安装包）');
  console.log('  └─ pc/');
  console.log('     ├─ portable/   （免安装版 exe）');
  console.log('     └─ installer/  （安装包 exe）');
  console.log('\n========================================');
  console.log('  三端一键打包完成！');
  console.log('========================================\n');
}

main();
