/**
 * PC 端一键构建脚本
 * 流程：清理缓存 → 版本号递增（可跳过）→ Tauri 构建 → 复制产物 → 清理构建文件
 *
 * 用法：
 *   node scripts/build-pc.cjs                # 构建并递增版本号
 *   node scripts/build-pc.cjs --skip-bump    # 仅构建，不递增版本号
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const RELEASE_DIR = path.join(ROOT, 'release');
const TAURI_CONF = path.join(ROOT, 'src-tauri', 'tauri.conf.json');
const PKG_JSON = path.join(ROOT, 'package.json');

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

// 生产 API 地址：vite build 由 tauri beforeBuildCommand（npm run build）触发，
// 该命令不会自动注入 cross-env，需在此设置环境变量，避免产物中 API 地址为空。
if (!process.env.VITE_API_BASE_URL) {
  process.env.VITE_API_BASE_URL = 'https://api.ziweil.cc.cd';
}

// ── 工具函数 ──
function log(step, msg) {
  const line = `\n[${step}] ${msg}`;
  console.log(line);
}

// 收集从 ROOT 到文件系统根之间所有 node_modules/.bin（兼容 npm workspaces 依赖提升）
function binDirs() {
  const dirs = [];
  let cur = ROOT;
  while (true) {
    dirs.push(path.join(cur, 'node_modules', '.bin'));
    const parent = path.dirname(cur);
    if (parent === cur) break;
    cur = parent;
  }
  return dirs.join(';');
}

function run(cmd, opts = {}) {
  console.log(`  > ${cmd}`);
  return execSync(cmd, {
    cwd: ROOT,
    stdio: 'inherit',
    shell: true,
    env: {
      ...process.env,
      // npm scripts 会注入 node_modules/.bin，直接调用时需手动补齐
      PATH: `${binDirs()};${process.env.PATH || ''}`,
    },
    ...opts,
  });
}

function bump(v) {
  const [maj, min, pat] = v.split('.').map(Number);
  let np = pat + 1, nm = min, nM = maj;
  if (np >= 10) { np = 0; nm += 1; }
  if (nm >= 10) { nm = 0; nM += 1; }
  return `${nM}.${nm}.${np}`;
}

// ── 主流程 ──
function main() {
  // 1. 清理旧缓存（避免路径变更冲突）
  log('1/7', '清理旧缓存...');
  try { run('npx rimraf dist src-tauri\\target src-tauri\\gen', { stdio: 'pipe' }); } catch { /* ok */ }
  console.log('  ✓ 已清理');

  // 2. 前置检查
  log('2/7', '检查构建环境...');
  try { run('rustc --version'); } catch { console.error('错误：未找到 Rust'); process.exit(1); }
  try { run('node --version'); } catch { console.error('错误：未找到 Node.js'); process.exit(1); }

  // 3. 版本号递增
  let newVer;
  if (config.skipBump) {
    log('3/7', '跳过版本号递增');
    newVer = JSON.parse(fs.readFileSync(TAURI_CONF, 'utf-8')).version;
  } else {
    log('3/7', '统一递增版本号（三端同版本）...');
    // 以 client 版本为基准统一递增，同步所有端的版本文件，保证任何入口打包后版本一致
    const CLIENT_PKG = path.join(ROOT, '..', 'client', 'package.json');
    const REPO_PKG = path.join(ROOT, '..', '..', 'package.json');
    const CLIENT_GRADLE = path.join(ROOT, '..', 'client', 'android', 'app', 'build.gradle');

    const clientPkg = JSON.parse(fs.readFileSync(CLIENT_PKG, 'utf-8'));
    const tauriOld = JSON.parse(fs.readFileSync(TAURI_CONF, 'utf-8'));
    const pkgOld = JSON.parse(fs.readFileSync(PKG_JSON, 'utf-8'));
    const repoPkg = JSON.parse(fs.readFileSync(REPO_PKG, 'utf-8'));
    newVer = bump(clientPkg.version);

    tauriOld.version = newVer;
    pkgOld.version = newVer;
    clientPkg.version = newVer;
    repoPkg.version = newVer;
    fs.writeFileSync(TAURI_CONF, JSON.stringify(tauriOld, null, 2) + '\n');
    fs.writeFileSync(PKG_JSON, JSON.stringify(pkgOld, null, 2) + '\n');
    fs.writeFileSync(CLIENT_PKG, JSON.stringify(clientPkg, null, 2) + '\n');
    fs.writeFileSync(REPO_PKG, JSON.stringify(repoPkg, null, 2) + '\n');

    // android build.gradle（versionCode / versionName）
    const [maj, min, pat] = newVer.split('.').map(Number);
    const versionCode = maj * 10000 + min * 100 + pat;
    let gradle = fs.readFileSync(CLIENT_GRADLE, 'utf8');
    gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
    gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${newVer}"`);
    fs.writeFileSync(CLIENT_GRADLE, gradle);

    console.log(`  ${oldVersion} → ${newVer} (versionCode: ${versionCode})`);
  }

  // 4. 创建输出目录
  log('4/8', '创建 release/ 子目录...');
  const portableDir = path.join(RELEASE_DIR, 'portable');
  const installerDir = path.join(RELEASE_DIR, 'installer');
  [portableDir, installerDir].forEach(d => {
    if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  });

  // 5. Tauri 构建
  log('5/8', 'Tauri 构建中（前端 + Rust）...');
  try {
    run('npx tauri build');
  } catch {
    console.error('\n构建失败，请检查上方错误信息');
    process.exit(1);
  }

  // 检查构建产物是否存在
  const targetDir = path.join(ROOT, 'src-tauri', 'target', 'release');
  if (!fs.existsSync(targetDir)) {
    console.error('\n错误：未找到构建产物目录 src-tauri/target/release/');
    process.exit(1);
  }

  // 6. 复制产物
  log('6/8', '复制产物到 release/ ...');
  const bundleDir = path.join(targetDir, 'bundle');
  const exeName = `盛世天机-v${newVer}.exe`;
  const setupName = `盛世天机_${newVer}_x64-setup.exe`;

  let copied = 0;

  //  免安装版 → release/portable/
  const standaloneExe = path.join(targetDir, 'ziwei-desktop.exe');
  if (fs.existsSync(standaloneExe)) {
    fs.copyFileSync(standaloneExe, path.join(portableDir, exeName));
    console.log(`  ✓ [portable] ${exeName}`);
    copied++;
  } else {
    console.log('  ✗ 未找到免安装版 exe');
  }

  //  安装包 → release/installer/
  const nsisDir = path.join(bundleDir, 'nsis');
  if (fs.existsSync(nsisDir)) {
    // NSIS 安装包文件名包含版本号，尝试匹配
    const files = fs.readdirSync(nsisDir).filter(f => f.endsWith('.exe'));
    if (files.length > 0) {
      const src = path.join(nsisDir, files[0]);
      fs.copyFileSync(src, path.join(installerDir, setupName));
      console.log(`  ✓ [installer] ${setupName}`);
      copied++;
    } else {
      console.log('  ✗ 未找到安装包');
    }
  } else {
    console.log('  ✗ 未找到 NSIS 安装包目录');
  }

  if (copied === 0) {
    console.error('\n错误：未复制任何产物，构建可能未成功');
    process.exit(1);
  }

  log('7/8', '产物清单：');
  console.log('  release/');
  console.log('  ├─ portable/');
  fs.readdirSync(portableDir).forEach(f => console.log(`  │  └─ ${f}`));
  console.log('  └─ installer/');
  fs.readdirSync(installerDir).forEach(f => console.log(`     └─ ${f}`));

  // 8. 清理构建文件
  log('8/8', '清理构建文件...');
  try { run('npx rimraf dist src-tauri\\target', { stdio: 'pipe' }); console.log('  ✓ 已清理'); } catch { console.log('  ⚠ 清理失败，跳过'); }

  console.log('\n========================================');
  console.log(`  构建完成！产物在 release/ 目录`);
  console.log('========================================\n');
}

main();
