#!/usr/bin/env bash
# Points kotibam.uz at the CRM. Run once on the server, after the first deploy:
#   sudo bash /var/www/prohome/frontend/crm/deploy/setup-domain.sh
# The previous config is kept and comes back by itself if nginx refuses the new one.
set -euo pipefail

NGINX_DIR=${NGINX_DIR:-/etc/nginx}
TEMPLATE="$(dirname "$(realpath "$0")")/kotibam.uz.conf"
BACKUP="$NGINX_DIR/kotibam.uz.before-crm"
stop() { echo "XATO: $*" >&2; exit 1; }

curl -fsS -o /dev/null http://127.0.0.1:8085/ || stop "CRM 127.0.0.1:8085 da ishlamayapti. Avval deploy qiling."

mapfile -t found < <(grep -rlE '^\s*server_name\s([^;]*\s)?(www\.)?kotibam\.uz[ ;]' \
  "$NGINX_DIR/sites-enabled" "$NGINX_DIR/conf.d" 2>/dev/null -R | xargs -r realpath | sort -u)
[ "${#found[@]}" -eq 1 ] || stop "kotibam.uz uchun bitta config kutilgan edi, topildi: ${found[*]:-hech narsa}"
CONF=${found[0]}

# On a second run the old site is still described only by the backup.
[ -f "$BACKUP" ] || cp -p "$CONF" "$BACKUP"
value() { sed -nE "s/^\s*$1\s+([^;]+);.*/\1/p" "$BACKUP" | sort -u; }

others=$(value server_name | tr -s ' ' '\n' | grep -vxE '(www\.)?kotibam\.uz' || true)
[ -z "$others" ] || { rm -f "$BACKUP"; stop "$CONF ichida boshqa domen ham bor: $others"; }

extra=$(grep -E '^\s*location\s' "$BACKUP" | grep -vE 'location\s+(=\s*)?/(index\.html|assets/?|\.well-known\S*)?\s*\{' || true)
if [ -n "$extra" ] && [ "${1:-}" != --yes ]; then
  printf 'Eski configda qo'"'"'shimcha qoidalar bor, yangisida ular yo'"'"'q:\n%s\nKerak emas bo'"'"'lsa: --yes bilan qayta ishga tushiring.\n' "$extra"
  exit 1
fi

one() { local v; v=$(value "$1"); [ "$(grep -c . <<<"$v")" -eq 1 ] || stop "eski configda '$1' bitta emas: ${v:-topilmadi}"; echo "$v"; }
CERT=$(one ssl_certificate)
KEY=$(one ssl_certificate_key)
if [ -n "$(value proxy_pass)" ]; then
  OLD_SITE="proxy_pass $(one proxy_pass | sed -E 's#(://[^/]+)/$#\1#'); proxy_set_header Host \$host;"
else
  OLD_SITE="root $(value root | grep -vx /var/www/html | tail -1); try_files \$uri /index.html =404;"
  # The "=404" matters: a last "/index.html" would start over and land in the CRM.
  [[ $OLD_SITE != "root ;"* ]] || stop "eski sayt papkasi (root) topilmadi"
fi

previous=$(mktemp)
cp "$CONF" "$previous"
sed -e "s#@CERT@#$CERT#" -e "s#@KEY@#$KEY#" -e "s#@OLD_SITE@#$OLD_SITE#" "$TEMPLATE" >"$CONF"
if ! ${NGINX_TEST:-nginx -t}; then
  cp "$previous" "$CONF"
  stop "nginx yangi configni qabul qilmadi, eskisi qaytarildi."
fi
${NGINX_RELOAD:-systemctl reload nginx}
echo "Tayyor: https://kotibam.uz yangi CRM'ni ochadi."
echo "Ortga qaytarish: cp $BACKUP $CONF && nginx -t && systemctl reload nginx"
