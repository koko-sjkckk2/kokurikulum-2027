#!/bin/bash
# 本机 PostgreSQL 16：建一个临时资料库，载入 repo 全部 SQL。用法：bash tests/sql/setup.sh
set -e
cd "$(dirname "$0")/../.."
PGBIN=/usr/lib/postgresql/16/bin; D=/tmp/kkpg; export PGHOST=/tmp PGPORT=5499 PGUSER=postgres
if [ ! -f $D/PG_VERSION ]; then
  mkdir -p $D && chown postgres $D 2>/dev/null || true
  su postgres -c "$PGBIN/initdb -D $D -U postgres -A trust" >/dev/null
fi
su postgres -c "$PGBIN/pg_ctl -D $D -o '-p 5499 -k /tmp' -l /tmp/kkpg.log status" >/dev/null 2>&1 || \
  su postgres -c "$PGBIN/pg_ctl -D $D -o '-p 5499 -k /tmp' -l /tmp/kkpg.log -w start" >/dev/null
psql -q -c "drop database if exists kk" -c "create database kk" postgres
for f in tests/sql/stub.sql supabase/schema.sql supabase/kehadiran.sql supabase/laporan.sql supabase/ajk.sql \
         supabase/baru.sql supabase/carian.sql supabase/pasukan.sql supabase/surat.sql supabase/sandaran.sql supabase/ic.sql supabase/atas.sql supabase/sasaran.sql supabase/segak.sql supabase/sijil.sql supabase/minit.sql ${EXTRA_SQL}; do
  psql -q -v ON_ERROR_STOP=1 -d kk -f "$f" >/dev/null 2>/tmp/kkpg-load.err || { echo "LOAD FAIL: $f"; cat /tmp/kkpg-load.err; exit 1; }
done
echo "setup ok"
