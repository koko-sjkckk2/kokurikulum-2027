const { load, test, done } = require('./harness');
const g = load('Laporan.gs');
test('Laporan.gs 载入成功，ptHash_ 可用', () => { if (g.ptHash_('a').length !== 64) throw new Error('hash'); });
done();
