#!/bin/bash
# 全部测试：SQL（本机 PostgreSQL 16）+ Apps Script（node）
set -e
cd "$(dirname "$0")/.."
bash tests/sql/run.sh
for t in tests/gs/t_*.js; do [ -e "$t" ] && node "$t"; done
echo "ALL TESTS PASSED"
