import { registry } from '../data/registry.js';
import { validateState } from '../state.js';
const resultId = () => Math.random().toString(36).slice(2,9)+Date.now().toString(36);
export async function getAssessment(id) { const entry=registry.find(item=>item.id===id);if(!entry)return null;const module=await entry.loader();return module.default; }
export function answerProgress(test,answers={}) { if(test.kind==='workshop')return Object.values(answers).filter(Boolean).length;if(test.kind==='matrix')return Number(Boolean(answers.object&&answers.activity));if(test.kind==='reflection')return Number(Boolean(answers.text?.trim()));if(test.kind==='points')return test.sections.filter((_,i)=>Array.isArray(answers[i])).length;return Object.keys(answers).length; }
export function createResult(test,answers,compute=test.compute) { if(typeof compute!=='function')throw new TypeError('Методика не поддерживает расчёт результата');const safe=structuredClone(answers||{});return {id:resultId(),testId:test.id,date:new Date().toISOString(),answers:safe,leadSummary:compute.call(test,safe)}; }
export function updateAssessmentState(current,patch) { return validateState({...current,...patch}); }
