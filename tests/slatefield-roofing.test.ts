import test from 'node:test';
import assert from 'node:assert/strict';
import { GET as landing } from '../app/slatefield/route.ts';
import { GET as tool } from '../app/slatefield/[tool]/route.ts';
import sitemap from '../app/sitemap.ts';
import robots from '../app/robots.ts';
import { calculatorRoutes } from '../app/slatefield/render.mjs';

test('six public roofing routes agree with the sitemap, canonical and working app', async () => {
  const all = new Set(sitemap().map(entry => entry.url));
  assert.equal(calculatorRoutes.length, 6);
  for (const url of calculatorRoutes) {
    assert.ok(all.has(url));
    const slug = new URL(url).pathname.split('/')[2];
    const render = (req: Request) => slug ? tool(req, {params: Promise.resolve({tool: slug})}) : landing(req);
    const response = await render(new Request(url));
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('x-robots-tag'), null);
    const html = await response.text();
    assert.ok(html.includes('rel="canonical" href="'+url+'"'));
    assert.ok(html.includes('href="https://slatefield.nashaimarkets.com"'));
    assert.equal(html.match(/<h1>/g)?.length, 1);
    const preview = await render(new Request(url.replace('www.nashaimarkets.com','preview.example')));
    assert.match(preview.headers.get('x-robots-tag') || '',/noindex/);
  }
  assert.equal(robots().sitemap, 'https://www.nashaimarkets.com/sitemap.xml');
  for (const keep of ['', '/pocket', '/pricing', '/privacy']) assert.ok(all.has('https://www.nashaimarkets.com'+keep));
});

test('unknown and inherited names have no roofing page', async () => {
  for (const name of ['missing','constructor','__proto__']) {
    const result = await tool(new Request('https://www.nashaimarkets.com/slatefield/'+name),{params:Promise.resolve({tool:name})});
    assert.equal(result.status,404);
  }
});
