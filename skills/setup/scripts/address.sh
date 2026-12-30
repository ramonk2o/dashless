#!/bin/sh
# Tests a workers.dev address before the first publication. Changes nothing.
# free: the account's part exists and no site answers there. taken: something already answers.
# missing: the account's part doesn't exist, or was created minutes ago. unknown: no connection to tell.

host=${1#https://}
host=${host%%/*}
case $host in
  *.*.workers.dev) ;;
  *) echo "Usage: address.sh https://site-name.account-part.workers.dev"; exit 2 ;;
esac

# Asked to Cloudflare directly, because the Mac remembers for a while that an address didn't exist.
if ! answer=$(dig +short +time=5 +tries=2 @1.1.1.1 "$host" A 2>/dev/null); then
  echo "unknown: couldn't ask Cloudflare about $host"
  exit 1
fi
ip=$(echo "$answer" | grep -E '^[0-9.]+$' | head -1)
if [ -z "$ip" ]; then
  echo "missing: ${host#*.} doesn't exist"
  exit 1
fi

page=$(curl -sS -m 20 --resolve "$host:443:$ip" -w '\n%{http_code}' "https://$host/" 2>&1) || {
  echo "unknown: $page"
  exit 1
}
# With 404, 1042 is Cloudflare's answer when no site is served at a workers.dev address.
case $page in
  *'error code: 1042'*404) echo "free: https://$host" ;;
  *) echo "taken: something already answers at https://$host (code $(echo "$page" | tail -1))"; exit 1 ;;
esac
