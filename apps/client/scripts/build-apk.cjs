/**
 * 紫微命盘 Android APK 打包脚本
 *
 * 功能：
 *   1. 自动递增版本号（patch+1，满9进位 minor）
 *   2. 构建前端资源 → 同步到 Android → 打包 APK
 *   3. 将 APK 复制到项目根目录，清理构建文件
 *
 * 用法：
 *   node scripts/build-apk.cjs                          # 默认输出到项目根目录
 *   node scripts/build-apk.cjs --out C:\apk             # 指定输出目录
 *   node scripts/build-apk.cjs --skip-bump              # 不递增版本号
 *   node scripts/build-apk.cjs -o D:\release --skip-bump
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// ── 解析命令行参数 ──────────────────────────────────────────────
const args = process.argv.slice(2);
const config = {
  outputDir: null,       // 输出目录，默认项目根目录
  skipBump: false,       // 是否跳过版本号递增
};

for (let i = 0; i < args.length; i++) {
  switch (args[i]) {
    case '-o':
    case '--out':
      config.outputDir = args[++i];
      break;
    case '--skip-bump':
      config.skipBump = true;
      break;
    default:
      console.error(`未知参数: ${args[i]}`);
      process.exit(1);
  }
}

// ── 路径常量 ────────────────────────────────────────────────────
const ROOT = path.resolve(__dirname, '..');
const PKG_PATH = path.join(ROOT, 'package.json');
const BUILD_GRADLE_PATH = path.join(ROOT, 'android', 'app', 'build.gradle');
const ANDROID_DIR = path.join(ROOT, 'android');
const APK_SRC_DIR = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'apk', 'release');
const APK_DEST_DIR = config.outputDir ? path.resolve(config.outputDir) : path.join(ROOT, 'apk');

// ── 工具函数 ────────────────────────────────────────────────────
function run(cmd, opts = {}) {
  console.log(`\n> ${cmd}`);
  execSync(cmd, {
    cwd: ROOT,
    stdio: 'inherit',
    shell: true,
    ...opts,
  });
}

function die(msg) {
  console.error(`\n[ERROR] ${msg}`);
  process.exit(1);
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// ── 步骤 1：前置检查 ────────────────────────────────────────────
console.log('=== 1/7 前置检查 ===');

const javaHome = process.env.JAVA_HOME || 'C:\\Program Files\\Eclipse Adoptium\\jdk-21.0.11.10-hotspot';
const androidHome = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || 'C:\\Users\\zhxiw\\AppData\\Local\\Android\\Sdk';

if (!fs.existsSync(javaHome)) {
  die(`JAVA_HOME 不存在: ${javaHome}\n请设置环境变量 JAVA_HOME 指向有效的 JDK 目录`);
}
if (!fs.existsSync(androidHome)) {
  die(`ANDROID_HOME 不存在: ${androidHome}\n请设置环境变量 ANDROID_HOME 指向有效的 Android SDK 目录`);
}
if (!fs.existsSync(path.join(ANDROID_DIR, 'gradlew.bat'))) {
  die(`gradlew.bat 不存在: ${path.join(ANDROID_DIR, 'gradlew.bat')}`);
}

console.log(`  JAVA_HOME: ${javaHome}`);
console.log(`  ANDROID_HOME: ${androidHome}`);

// 生产 API 地址：与 apps/client/package.json 的 build 脚本保持一致，
// 供下方 vite build 注入，避免产物中 API 地址为空导致三端无法访问后端。
const API_BASE_URL = process.env.VITE_API_BASE_URL || 'https://api.ziweil.cc.cd';

const env = {
  ...process.env,
  VITE_API_BASE_URL: API_BASE_URL,
  JAVA_HOME: javaHome,
  ANDROID_HOME: androidHome,
  ANDROID_SDK_ROOT: androidHome,
};

// ── 步骤 2：递增版本号 ──────────────────────────────────────────
if (config.skipBump) {
  console.log('\n=== 2/7 跳过版本号递增 ===');
} else {
  console.log('\n=== 2/7 统一递增版本号（三端同版本）===');

  const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
  const oldVersion = pkg.version;
  const [major, minor, patch] = pkg.version.split('.').map(Number);

  if (isNaN(major) || isNaN(minor) || isNaN(patch)) {
    die(`无法解析版本号: ${pkg.version}`);
  }

  let newMajor = major;
  let newMinor = minor;
  let newPatch = patch + 1;
  if (newPatch > 9) {
    newPatch = 0;
    newMinor += 1;
  }
  const newVersion = `${newMajor}.${newMinor}.${newPatch}`;
  const versionCode = newMajor * 10000 + newMinor * 100 + newPatch;

  // 同步三端版本号（client / 仓库根 / pc），保证任何入口打包后版本一致
  const REPO_PKG_PATH = path.join(ROOT, '..', '..', 'package.json');
  const PC_PKG_PATH = path.join(ROOT, '..', '..', 'apps', 'pc', 'package.json');
  const TAURI_CONF_PATH = path.join(ROOT, '..', '..', 'apps', 'pc', 'src-tauri', 'tauri.conf.json');

  pkg.version = newVersion;
  fs.writeFileSync(PKG_PATH, JSON.stringify(pkg, null, 2) + '\n');

  const repoPkg = JSON.parse(fs.readFileSync(REPO_PKG_PATH, 'utf8'));
  repoPkg.version = newVersion;
  fs.writeFileSync(REPO_PKG_PATH, JSON.stringify(repoPkg, null, 2) + '\n');

  const pcPkg = JSON.parse(fs.readFileSync(PC_PKG_PATH, 'utf8'));
  pcPkg.version = newVersion;
  fs.writeFileSync(PC_PKG_PATH, JSON.stringify(pcPkg, null, 2) + '\n');

  const tauriConf = JSON.parse(fs.readFileSync(TAURI_CONF_PATH, 'utf8'));
  tauriConf.version = newVersion;
  fs.writeFileSync(TAURI_CONF_PATH, JSON.stringify(tauriConf, null, 2) + '\n');

  // 更新 build.gradle
  let gradle = fs.readFileSync(BUILD_GRADLE_PATH, 'utf8');
  gradle = gradle.replace(/versionCode\s+\d+/, `versionCode ${versionCode}`);
  gradle = gradle.replace(/versionName\s+"[^"]+"/, `versionName "${newVersion}"`);
  fs.writeFileSync(BUILD_GRADLE_PATH, gradle);

  console.log(`  ${oldVersion} → ${newVersion}  (versionCode: ${versionCode})`);
}

// 读取当前版本号（可能已更新）
const currentPkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
const currentVersion = currentPkg.version;

// ── 步骤 3：构建前端 ────────────────────────────────────────────
console.log('\n=== 3/7 构建前端 (tsc + vite) ===');
run('npx tsc --noEmit', { env });
run('npx rimraf dist', { env });
run('npx vite build', { env });

// ── 步骤 4：同步到 Android ──────────────────────────────────────
console.log('\n=== 4/7 同步到 Android ===');
run('npx rimraf android/app/src/main/assets/public', { env });
run('npx cap sync android', { env });
run('node scripts/register-app-update-plugin.cjs', { env });

// ── 步骤 5：构建 APK ────────────────────────────────────────────
console.log('\n=== 5/7 构建 APK ===');
const gradlewCmd = path.join(ANDROID_DIR, 'gradlew.bat');
run(`"${gradlewCmd}" assembleRelease`, { cwd: ANDROID_DIR, env });

// ── 步骤 6：复制 APK 到输出目录 ─────────────────────────────────
console.log('\n=== 6/7 复制 APK ===');

const apkFileName = `盛世天机-v${currentVersion}.apk`;
const apkSrc = path.join(APK_SRC_DIR, apkFileName);

if (!fs.existsSync(apkSrc)) {
  // 兼容旧版文件名格式
  const files = fs.readdirSync(APK_SRC_DIR).filter(f => f.endsWith('.apk'));
  if (files.length === 0) {
    die(`APK 构建成功但未找到产物文件，请检查 ${APK_SRC_DIR}`);
  }
  // 取最新的 APK
  const latest = files.sort().reverse()[0];
  const srcApk = path.join(APK_SRC_DIR, latest);
  const destApk = path.join(APK_DEST_DIR, apkFileName);
  ensureDir(APK_DEST_DIR);
  fs.copyFileSync(srcApk, destApk);
  console.log(`  ${srcApk}`);
  console.log(`  → ${destApk}`);
} else {
  ensureDir(APK_DEST_DIR);
  const destApk = path.join(APK_DEST_DIR, apkFileName);
  fs.copyFileSync(apkSrc, destApk);
  console.log(`  ${apkSrc}`);
  console.log(`  → ${destApk}`);
}

// ── 完成 ────────────────────────────────────────────────────────
console.log(`\n===== 打包完成: ${apkFileName} =====`);

// ── 步骤 7：清理构建文件 ─────────────────────────────────────────
console.log('\n=== 7/7 清理构建文件 ===');

// 先停止 Gradle 守护进程，否则 .gradle 目录会被重建
run(`"${gradlewCmd}" --stop`, { cwd: ANDROID_DIR, env });

const cleanPaths = [
  path.join(ANDROID_DIR, 'app', 'build'),
  path.join(ANDROID_DIR, '.gradle'),
  path.join(ANDROID_DIR, 'build'),
  path.join(ANDROID_DIR, 'app', 'src', 'main', 'assets', 'public'),
  path.join(ANDROID_DIR, 'app', 'src', 'main', 'assets', 'capacitor.plugins.json'),
  path.join(ANDROID_DIR, 'app', 'src', 'main', 'assets', 'capacitor.config.json'),
];

for (const p of cleanPaths) {
  if (fs.existsSync(p)) {
    // 使用 rimraf 确保 Windows 上稳健删除（处理锁文件、长路径等）
    run(`npx rimraf "${p}"`);
  }
}

console.log('\n===== 清理完成 =====');