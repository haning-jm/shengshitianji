/**
 * 版本号自动递增脚本
 * 规则：patch +1，当 patch=9 时升级 minor（minor=9 时升级 major）
 * 例如：1.0.1 → 1.0.2 → ... → 1.0.9 → 1.1.0 → ... → 1.9.9 → 2.0.0
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

const tauriConfPath = path.join(rootDir, 'src-tauri', 'tauri.conf.json');
const packageJsonPath = path.join(rootDir, 'package.json');

function parseVersion(version) {
  const parts = version.split('.').map(Number);
  return {
    major: parts[0] || 0,
    minor: parts[1] || 0,
    patch: parts[2] || 0,
  };
}

function bumpVersion(version) {
  const { major, minor, patch } = parseVersion(version);
  let newPatch = patch + 1;
  let newMinor = minor;
  let newMajor = major;

  // 当 patch 达到 10 时，升级 minor
  if (newPatch >= 10) {
    newPatch = 0;
    newMinor += 1;
  }

  // 当 minor 达到 10 时，升级 major
  if (newMinor >= 10) {
    newMinor = 0;
    newMajor += 1;
  }

  return `${newMajor}.${newMinor}.${newPatch}`;
}

function updateTauriConf(newVersion) {
  const content = fs.readFileSync(tauriConfPath, 'utf-8');
  const json = JSON.parse(content);
  const oldVersion = json.version;
  json.version = newVersion;
  fs.writeFileSync(tauriConfPath, JSON.stringify(json, null, 2) + '\n');
  console.log(`tauri.conf.json: ${oldVersion} → ${newVersion}`);
  return oldVersion;
}

function updatePackageJson(newVersion) {
  const content = fs.readFileSync(packageJsonPath, 'utf-8');
  const json = JSON.parse(content);
  const oldVersion = json.version;
  json.version = newVersion;
  fs.writeFileSync(packageJsonPath, JSON.stringify(json, null, 2) + '\n');
  console.log(`package.json: ${oldVersion} → ${newVersion}`);
}

function main() {
  // 读取当前版本号（从 tauri.conf.json）
  const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf-8'));
  const currentVersion = tauriConf.version;

  // 计算新版本号
  const newVersion = bumpVersion(currentVersion);

  // 更新两个文件
  const oldVersion = updateTauriConf(newVersion);
  updatePackageJson(newVersion);

  console.log(`\n版本号已更新：${oldVersion} → ${newVersion}`);
  console.log(`\n下一步：git add . && git commit -m "bump version to ${newVersion}" && git tag v${newVersion} && git push && git push --tags`);
}

main();