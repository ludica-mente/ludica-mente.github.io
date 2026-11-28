import type { Locale } from './locale';
import type { KnowledgeDoc } from './knowledgeSearch';

// The future authenticated server owns credentials, quotas and safety checks.
// No provider is configured in the static preview; no query leaves the device.
export type SearchAssistance =
  | { status: 'unavailable' }
  | { status: 'quota'; retryAt?: number }
  | { status: 'ready'; explanation: string; routes: string[] };
export type SearchProvider = (query: string, locale: Locale, signal: AbortSignal) => Promise<SearchAssistance>;

export async function requestSearchAssistance(query: string, locale: Locale, catalog: KnowledgeDoc[], signal: AbortSignal, provider?: SearchProvider): Promise<SearchAssistance> {
  const clean = query.trim().slice(0, 300);
  if (!provider || !clean || signal.aborted) return {status:'unavailable'};
  let abort: (()=>void)|undefined;
  try {
    const cancelled = new Promise<SearchAssistance>(resolve=>{abort=()=>resolve({status:'unavailable'});signal.addEventListener('abort',abort,{once:true});});
    const answer = await Promise.race([provider(clean, locale, signal),cancelled]);
    if (signal.aborted) return {status:'unavailable'};
    if (answer.status === 'quota') return {status:'quota', retryAt: Number.isFinite(answer.retryAt) ? answer.retryAt : undefined};
    if (answer.status !== 'ready' || typeof answer.explanation !== 'string' || !answer.explanation.trim()) return {status:'unavailable'};
    const allowed = new Set(catalog.map(d=>d.route));
    return {status:'ready', explanation:answer.explanation.trim().slice(0,1800), routes:[...new Set(Array.isArray(answer.routes)?answer.routes.filter(r=>allowed.has(r)):[])].slice(0,5)};
  } catch {
    return {status:'unavailable'};
  } finally {if(abort)signal.removeEventListener('abort',abort);}
}
