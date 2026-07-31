/**
 * PC 端一键构建脚本
 * 流程：清理缓存 → 版本号递增 → Tauri 构建 → 复制产物 → 清理构建文件
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const RELEASE_DIR = path.join(ROOT, 'release');
const TAURI_CONF = path.join(ROOT, 'src-tauri', 'tauri.conf.json');
const PKG_JSON = path.join(ROOT, 'package.json');

// ── 工具函数 ──
function log(step, msg) {
  const line = `\n[${step}] ${msg}`;
  console.log(line);
}

function run(cmd, opts = {}) {
  console.log(`  > ${cmd}`);
  return execSync(cmd, { cwd: ROOT, stdio: 'inherit', ...opts });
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
  log('3/7', '递增版本号...');
  const tauriOld = JSON.parse(fs.readFileSync(TAURI_CONF, 'utf-8'));
  const pkgOld = JSON.parse(fs.readFileSync(PKG_JSON, 'utf-8'));
  const newVer = bump(tauriOld.version);
  tauriOld.version = newVer;
  pkgOld.version = newVer;
  fs.writeFileSync(TAURI_CONF, JSON.stringify(tauriOld, null, 2) + '\n');
  fs.writeFileSync(PKG_JSON, JSON.stringify(pkgOld, null, 2) + '\n');
  console.log(`  ${tauriOld.version} → ${newVer}`);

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
