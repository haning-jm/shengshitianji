const fs = require('fs');
const path = require('path');

const configPath = path.join(__dirname, '..', 'android', 'app', 'src', 'main', 'assets', 'capacitor.plugins.json');
const plugins = JSON.parse(fs.readFileSync(configPath, 'utf8'));

const exists = plugins.some(p => p.classpath === 'com.ziwei.app.AppUpdatePlugin');
if (!exists) {
  plugins.push({ pkg: 'app-update', classpath: 'com.ziwei.app.AppUpdatePlugin' });
  fs.writeFileSync(configPath, JSON.stringify(plugins, null, '\t') + '\n');
  console.log('Registered AppUpdate plugin');
} else {
  console.log('AppUpdate plugin already registered');
}
