// Mapa de fuentes: las 4 fuentes se funden en UN mapa coherente (capítulos ↔ teoría ↔ competencias ↔ vocabulario). Sin vínculos rotos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const J = (n) => JSON.parse(fs.readFileSync(path.join(raiz, 'fuentes', 'mapa', n), 'utf8'));
const { capitulos, anexos } = J('capitulos.json'), { teoria } = J('teoria.json'), { competencias } = J('competencias.json'), { vocabulario } = J('vocabulario.json');
const idsCap = new Set(capitulos.map((c) => c.id)), idsTeo = new Set(teoria.map((t) => t.id)), idsGA = new Set(competencias.map((c) => c.id));

test('cobertura: 45 capítulos (A1 0–16, A2 1–16, B1 1–12), 8 anexos, 105 temas de teoría, 85 competencias, 1.904 voces', () => {
  assert.equal(capitulos.length, 45); assert.equal(anexos.length, 8); assert.equal(teoria.length, 105); assert.equal(competencias.length, 85); assert.equal(vocabulario.length, 1904);
  assert.deepEqual(['A1', 'A2', 'B1'].map((n) => capitulos.filter((c) => c.nivel === n).length), [17, 16, 12]);
});
test('sin vínculos rotos: cada teoría, competencia y voz apunta a algo que existe; los prerrequisitos son competencias reales', () => {
  teoria.forEach((t) => assert.ok(idsCap.has(t.capitulo), t.id));
  competencias.forEach((c) => { c.teoria.forEach((t) => assert.ok(idsTeo.has(t), `${c.id} → ${t}`)); c.prerreq.forEach((p) => assert.ok(idsGA.has(p), `${c.id} prerreq ${p}`)); assert.ok(c.nombre && c.patron, c.id + ' sin nombre/patrón'); });
  const ref = new Set([...idsCap, ...anexos.map((a) => a.id)]); vocabulario.forEach((v) => { assert.ok(ref.has(v.capitulo), v.id); assert.ok(v.de && v.es, v.id); });
  assert.equal(new Set(vocabulario.map((v) => v.id)).size, vocabulario.length, 'ids de voz únicos');
});
test('los capítulos cuentan las mismas voces que su índice y todos tienen teoría o competencias que los sostengan', () => {
  capitulos.forEach((c) => { assert.equal(vocabulario.filter((v) => v.capitulo === c.id).length, c.entradas, c.id); assert.ok(c.teoria.length + c.competencias.length > 0, c.id + ' vacío'); });
});
test('sin ciclos en los prerrequisitos (se puede ordenar el entrenamiento) y NFC en todo el mapa', () => {
  const visto = new Set(), en = new Set(); const porId = new Map(competencias.map((c) => [c.id, c]));
  const visita = (id) => { assert.ok(!en.has(id), 'ciclo en ' + id); if (visto.has(id)) return; en.add(id); porId.get(id).prerreq.forEach(visita); en.delete(id); visto.add(id); };
  competencias.forEach((c) => visita(c.id));
  for (const n of ['capitulos', 'teoria', 'competencias', 'vocabulario']) { const t = fs.readFileSync(path.join(raiz, 'fuentes', 'mapa', n + '.json'), 'utf8'); assert.equal(t, t.normalize('NFC'), n); }
});
test('las fuentes están en fuentes/ y el sitio publicado NO las incluye', () => {
  for (const f of ['Deutschraum_Gramatica_Das_Leben_A1_A2_B1.md', 'Deutschraum_Grammatik_Training_A1_B1.md', 'Deutschraum_Vocabulario_Das_Leben_A1_A2_B1.md', 'Clases_de_aleman_anon.md']) assert.ok(fs.existsSync(path.join(raiz, 'fuentes', f)), f);
  const build = fs.readFileSync(path.join(raiz, 'tools', 'build-site.js'), 'utf8'); assert.ok(!/fuentes/.test(build), 'build-site no debe copiar fuentes/');
});
