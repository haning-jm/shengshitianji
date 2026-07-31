#!/bin/bash
# 网站部署脚本 — 在服务器上以 root 运行
# 用法：
#   1. 本地构建：cd ziwei-web && npm install && npm run build
#   2. 上传：scp -r dist/* root@服务器IP:/opt/ziwei-web/
#   3. 上传本脚本和 nginx 配置到服务器
#   4. 在服务器上运行：bash deploy-web.sh
set -euo pipefail

WEB_DIR=/opt/ziwei-web
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

if [ "$EUID" -ne 0 ]; then
    echo "请以 root 运行"
    exit 1
fi

echo "=== 1. 确保网站目录存在 ==="
mkdir -p "$WEB_DIR"

echo "=== 2. 配置 Nginx ==="
cp "$SCRIPT_DIR/nginx-ziwei-web.conf" /etc/nginx/sites-available/ziwei-web
ln -sf /etc/nginx/sites-available/ziwei-web /etc/nginx/sites-enabled/ziwei-web
nginx -t && systemctl reload nginx

echo "=== 3. 申请 SSL 证书 ==="
if [ ! -d "/etc/letsencrypt/live/ziweil.cc.cd" ]; then
    certbot --nginx --non-interactive --agree-tos -m admin@ziweil.cc.cd -d ziweil.cc.cd --redirect
    certbot renew --dry-run
else
    echo "SSL 证书已存在，跳过申请"
fi
systemctl reload nginx

echo ""
echo "=============================================="
echo "网站部署完成！"
echo ""
echo "别忘了更新后端 .env 中的 CORS_ORIGINS："
echo "  添加 https://ziweil.cc.cd"
echo "  然后重启后端：systemctl restart ziwei-server"
echo "=============================================="