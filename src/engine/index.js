// Motor de práctica (portado de la v1). Un solo punto de entrada.
import rng from './rng.js';
import text from './text.js';
import sampler from './sampler.js';
import items from './items.js';
import evaluator from './evaluator.js';
import srs from './srs.js';
import ramp from './ramp.js';
import progress from './progress.js';
import scheduler from './scheduler.js';
import engine from './engine.js';

export { rng, text, sampler, items, evaluator, srs, ramp, progress, scheduler, engine };
export const createEngine = engine.createEngine;
