// Experimental entrypoint; never included in production shell or imported by the site.
// The worker handles an isolated WebLLM runtime; parent must validate catalog and install policy.
import {WebWorkerMLCEngineHandler} from '@mlc-ai/web-llm';
const handler=new WebWorkerMLCEngineHandler();
self.onmessage=(event:MessageEvent)=>handler.onmessage(event);
