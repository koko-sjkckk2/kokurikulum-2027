#!/bin/bash
# 全部测试：SQL（本机 PostgreSQL 16）+ Apps Script（node）
set -e
cd "$(dirname "$0")/.."
bash tests/sql/run.sh
for t in tests/gs/t_*.js; do [ -e "$t" ] && node "$t"; done
for t in tests/web/t_*.py; do [ -e "$t" ] && python3 "$t" 2>&1 | grep -v "agent-proxy\|accounts.google\|^If a host\|^Allowed domains\|^Use the Read" ; [ "${PIPESTATUS[0]}" = 0 ] || exit 1; done
echo "ALL TESTS PASSED"
