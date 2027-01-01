import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeSensor, measurement, minuteCoverage, researchCsv } from './sensor-analysis.ts';
const p=(ph,minute=0,extra={})=>({ph,timestamp:new Date(Date.UTC(2026,0,1,0,minute)).toISOString(),...extra});
test('statistics exclude missing, invalid, uncalibrated samples and preserve zero',()=>{
 const stats=analyzeSensor([p(0),p(2),p(4),p(undefined),p(NaN),p(7,0,{phCalibrated:false}),p(15)],'ph',1,3);
 assert.deepEqual(stats,{count:3,missing:4,min:0,max:4,mean:2,median:2,sd:2,below:1,within:1,above:1});
 assert.equal(measurement(p(1,0,{tds:200,tdsCalibrated:false}),'tds'),null);
});
test('empty and single sample do not fabricate standard deviation',()=>{
 assert.equal(analyzeSensor([],'ph',1,3).mean,null);
 assert.equal(analyzeSensor([p(2)],'ph',1,3).sd,null);
 assert.equal(analyzeSensor([p(2),p(3)],'ph',1,3).median,2.5);
});
test('coverage counts missing minute slots, not duration outside observed span',()=>{
 assert.deepEqual(minuteCoverage([p(1,0),p(2,0),p(3,3)]),{recorded:2,absent:2});
 assert.deepEqual(minuteCoverage([]),{recorded:0,absent:0});
});
test('CSV preserves raw numeric values and missing cells, quotes metadata and uses WIB',()=>{
 const csv=researchCsv([p(undefined,0,{tds:357.123,temperature:32.2,phCalibrated:false})],{profile:'=HYPERLINK("x")',sensor:'pH',min:5.5,max:6.5,unit:'pH',simulated:false});
 assert.ok(csv.startsWith('\uFEFF'));
 assert.ok(csv.includes('"\'=HYPERLINK(""x"")"'));
 assert.ok(csv.includes('07:00:00.000 +07:00'));
 assert.ok(csv.includes('"","357.123","32.2","Tidak","Tidak tersedia"'));
});

test('stored database values remain visible regardless of calibration flags', async()=>{
 const {parseSupabaseReading}=await import('./telemetry-reading.ts');
 const rows=[0,4,8].map(second=>parseSupabaseReading({recorded_at:`2027-01-01T01:00:0${second}.000Z`,ph:6.12,tds:812,temperature:25,ph_calibrated:false,tds_calibrated:false}));
 assert.equal(rows.length,3);
 for(const row of rows){assert.equal(measurement(row,'ph'),6.12);assert.equal(measurement(row,'tds'),812);assert.equal(row.tdsCalibrated,false);}
 assert.equal(analyzeSensor(rows,'tds',700,900).count,3);
 assert.equal(measurement(parseSupabaseReading({recorded_at:'2027-01-01T01:00:12Z',tds:null}),'tds'),null);
});
