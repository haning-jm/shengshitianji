/**
 * 一键发布脚本
 * 自动执行：版本号递增 → Git 提交 → 创建 Tag → 推送到远程
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execSync } from 'child_process';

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

  if (newPatch >= 10) {
    newPatch = 0;
    newMinor += 1;
  }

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
  return oldVersion;
}

function updatePackageJson(newVersion) {
  const content = fs.readFileSync(packageJsonPath, 'utf-8');
  const json = JSON.parse(content);
  json.version = newVersion;
  fs.writeFileSync(packageJsonPath, JSON.stringify(json, null, 2) + '\n');
}

function gitCommand(cmd) {
  console.log(`执行: ${cmd}`);
  try {
    const result = execSync(cmd, { cwd: rootDir, encoding: 'utf-8' });
    console.log(result);
    return true;
  } catch (error) {
    console.error(`命令失败: ${error.message}`);
    return false;
  }
}

function main() {
  // 1. 读取当前版本号
  const tauriConf = JSON.parse(fs.readFileSync(tauriConfPath, 'utf-8'));
  const currentVersion = tauriConf.version;

  // 2. 计算新版本号
  const newVersion = bumpVersion(currentVersion);
  console.log(`\n========================================`);
  console.log(`版本号递增: ${currentVersion} → ${newVersion}`);
  console.log(`========================================\n`);

  // 3. 更新文件
  updateTauriConf(newVersion);
  updatePackageJson(newVersion);
  console.log(`已更新: tauri.conf.json, package.json\n`);

  // 4. Git 提交
  if (!gitCommand('git add src-tauri/tauri.conf.json package.json')) {
    console.error('git add 失败，请手动处理');
    return;
  }
  if (!gitCommand(`git commit -m "bump version to ${newVersion}"`)) {
    console.error('git commit 失败，请手动处理');
    return;
  }

  // 5. 创建 Tag
  if (!gitCommand(`git tag v${newVersion}`)) {
    console.error('git tag 失败，请手动处理');
    return;
  }

  // 6. 推送到远程
  console.log('\n========================================');
  console.log('推送更改到远程仓库...');
  console.log('========================================\n');

  if (!gitCommand('git push')) {
    console.error('git push 失败，请检查网络或凭据');
    return;
  }
  if (!gitCommand('git push --tags')) {
    console.error('git push --tags 失败，请检查网络或凭据');
    return;
  }

  console.log('\n========================================');
  console.log(`✓ 发布完成！版本 ${newVersion} 已推送`);
  console.log(`✓ GitHub Actions 将自动构建安装包`);
  console.log(`========================================\n`);
}

main();