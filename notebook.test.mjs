import test from 'node:test';
import assert from 'node:assert/strict';
import {summarize, difference, report, tableMarkup} from './notebook.mjs';

test('comparisons align changing sets of measurements by label', () => {
  const samples = [{fields:{a:'1',b:'2'}},{fields:{b:'2',c:'3'}}];
  const rows = summarize(samples);
  assert.deepEqual(rows.map(row => row.changed),[true,false,true]);
  assert.deepEqual(rows[2].values,['—','3']);
  assert.ok(!tableMarkup(samples,true).includes('<th>b</th>'));
});

test('deltas only compare simple quantities in matching units', () => {
  assert.equal(difference('0.3 m','0.1 m'),'+0.2 m');
  assert.equal(difference('420 m³','1,260 m³'),'-840 m³');
  assert.equal(difference('20%','30%'),'-10 pp');
  assert.equal(difference('10 cm','10 m'),'');
  assert.equal(difference('−1','2'),'-3');
  assert.equal(difference('—','0'),'');
});

test('export treats record names and data as text', () => {
  const html = report('A & B',[{name:'<test>', fields:{draft:'</td><script>alert(1)</script>'}}]);
  assert.ok(html.includes('&lt;test&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('A &amp; B'));
});
