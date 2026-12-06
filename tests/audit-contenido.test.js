// T11 · A: el auditor de contenido (tools/audit-contenido.js) pasa con el contenido real y DETECTA cada tipo de defecto (se prueba con una copia rota de content/).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { RAIZ, CONTENIDO } from './helpers.js';

const correr = (contenido) => {
  const r = spawnSync(process.execPath, ['tools/audit-contenido.js', '--json'], { cwd: RAIZ, env: { ...process.env, DG_CONTENIDO: contenido }, encoding: 'utf8', maxBuffer: 1 << 26 });
  return { status: r.status, j: JSON.parse(r.stdout) };
};
const leer = (d, f) => JSON.parse(fs.readFileSync(path.join(d, f), 'utf8'));
const escribir = (d, f, doc) => fs.writeFileSync(path.join(d, f), JSON.stringify(doc));

test('el contenido real no tiene hallazgos graves y los números mínimos se cumplen', () => {
  const { status, j } = correr(CONTENIDO);
  assert.equal(status, 0, JSON.stringify(j.hallazgos.filter((h) => h.sev === 'grave').slice(0, 5)));
  assert.equal(j.graves, 0);
  assert.ok(j.info.ejercicios_publicados >= 1300 && j.info.lecciones >= 33 && j.info.feedback >= 37, JSON.stringify(j.info));
  assert.equal(j.info.motor.errores, 0);
  assert.ok(j.info.palabras_max_leccion <= 90);
});

test('detecta los defectos graves: una sola correcta, traducción, NFC, etiquetas de origen, marcadores sueltos, feedback largo, lección larga, ids repetidos', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dg-audit-'));
  try {
    fs.cpSync(CONTENIDO, tmp, { recursive: true });
    const ej = leer(tmp, 'preposiciones/ejercicios.json');
    const [a, b, c, d, e, f] = ej.items;
    a.accept = [...a.accept, a.options.find((o) => o !== a.answer)];                    // dos opciones válidas
    b.translation = '';                                                                   // sin traducción
    c.prompt = 'a\u0308' + c.prompt;                                                     // NFD
    d.explanation = 'Mira GA-12 y A1-06-01.';                                             // etiqueta de origen
    e.explanation = 'Se usa {algo} sin resolver.';                                        // marcador suelto
    f.options = [f.answer, f.answer, 'x'];                                                // opciones repetidas
    ej.items.push({ ...ej.items[10] });                                                   // id repetido
    escribir(tmp, 'preposiciones/ejercicios.json', ej);
    const fb = leer(tmp, 'preposiciones/feedback.json'); fb.items[0].plantilla += '\nuna\nlínea\nde más'; escribir(tmp, 'preposiciones/feedback.json', fb);
    const lec = leer(tmp, 'preposiciones/leccion.json'); lec.items[0].texto = Array(100).fill('palabra').join(' ') + '.'; escribir(tmp, 'preposiciones/leccion.json', lec);
    const { status, j } = correr(tmp);
    assert.equal(status, 1);
    const codigos = new Set(j.hallazgos.filter((h) => h.sev === 'grave').map((h) => h.code));
    for (const k of ['correcta-no-unica', 'sin-traduccion', 'nfc', 'etiqueta-de-origen', 'marcador-suelto', 'opciones-duplicadas', 'id-repetido', 'feedback-mas-de-3-lineas', 'leccion-larga']) assert.ok(codigos.has(k), `no detectó «${k}»: ${[...codigos].join(', ')}`);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

test('marca como medio el español de España (no rompe la CI, pero se ve en el informe)', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dg-audit-'));
  try {
    fs.cpSync(CONTENIDO, tmp, { recursive: true });
    const lec = leer(tmp, 'caso/leccion.json'); lec.items[0].texto = lec.items[0].texto + ' Vosotros coged el coche.'; escribir(tmp, 'caso/leccion.json', lec);
    const { j } = correr(tmp);
    assert.ok(j.hallazgos.some((h) => h.sev === 'medio' && h.code === 'espanol-de-espana'));
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
