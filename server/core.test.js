import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {dayIST,generate,quotes,render,svgFor} from './core.js';
test('IST day changes at 18:30 UTC',()=>{assert.equal(dayIST(new Date('2026-12-23T18:29:59Z')),'2026-12-23');assert.equal(dayIST(new Date('2026-12-23T18:30:00Z')),'2026-12-24');});
test('local fallback excludes previous quotes',async()=>{delete process.env.GEMINI_API_KEY;const p=await generate(quotes.slice(0,-1).map(quote=>({quote})));assert.equal(p.quote,quotes.at(-1));assert.equal(p.source,'Local quote bank');});
test('exhausted quote library refuses duplicates',async()=>{await assert.rejects(generate(quotes.map(quote=>({quote}))),/exhausted/);});
test('render generates 1080px square JPEG',async()=>{const m=await sharp(await render(quotes[0])).metadata();assert.equal(m.width,1080);assert.equal(m.height,1080);assert.equal(m.format,'jpeg');});
test('XML special characters escaped',()=>assert.ok(svgFor('Progress & patience').includes('&amp;')));
