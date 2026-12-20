#!/bin/bash
# 跑全部 SQL 测试：每个 t_*.sql 用 DO 块 + assert；失败就停。
set -e
cd "$(dirname "$0")/../.."
bash tests/sql/setup.sh >/dev/null
export PGHOST=/tmp PGPORT=5499 PGUSER=postgres
n=0
for t in tests/sql/t_*.sql; do
  [ -e "$t" ] || continue
  psql -q -v ON_ERROR_STOP=1 -d kk -f "$t" >/tmp/kkt.out 2>&1 || { echo "FAIL $t"; tail -5 /tmp/kkt.out; exit 1; }
  n=$((n+1)); echo "ok $t"
done
echo "SQL tests: $n passed"
