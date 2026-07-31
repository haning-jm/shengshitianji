/**
 * Web 端一键构建脚本
 * 流程：版本号递增 → 构建 → 清理
 */
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const PKG_JSON = path.join(ROOT, 'package.json');

function log(step, msg) {
  console.log(`\n[${step}] ${msg}`);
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

function main() {
  // 1. 版本号递增
  log('1/3', '递增版本号...');
  const pkgOld = JSON.parse(fs.readFileSync(PKG_JSON, 'utf-8'));
  const newVer = bump(pkgOld.version);
  pkgOld.version = newVer;
  fs.writeFileSync(PKG_JSON, JSON.stringify(pkgOld, null, 2) + '\n');
  console.log(`  ${pkgOld.version} → ${newVer}`);

  // 按新版重新读取（上面写入了）
  const pkg = JSON.parse(fs.readFileSync(PKG_JSON, 'utf-8'));

  // 2. 构建
  log('2/3', '构建中...');
  try {
    run(pkg.scripts.build);
  } catch {
    console.error('\n构建失败');
    process.exit(1);
  }

  // 3. 完成
  log('3/3', '完成');
  console.log('\n========================================');
  console.log(`  构建完成！版本 ${pkg.version}，产物在 dist/`);
  console.log('========================================\n');
}

main();
