/* Public metadata only; no credentials or quota assumptions. Every deployment is disabled until verified. */
export const AI_PRESETS=Object.freeze([
  {
    "id": "openai",
    "name": "OpenAI",
    "mark": "OA",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.openai.com/v1/chat/completions",
    "cap": "max_completion_tokens",
    "docs": "https://developers.openai.com/api/reference/"
  },
  {
    "id": "gemini",
    "name": "Google Gemini",
    "mark": "G",
    "protocol": "gemini",
    "auth": "x-goog-api-key",
    "endpoint": "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
    "cap": "maxOutputTokens",
    "docs": "https://ai.google.dev/gemini-api/docs"
  },
  {
    "id": "anthropic",
    "name": "Anthropic Claude",
    "mark": "A",
    "protocol": "anthropic",
    "auth": "x-api-key",
    "endpoint": "https://api.anthropic.com/v1/messages",
    "cap": "max_tokens",
    "docs": "https://platform.claude.com/docs/en/api/overview"
  },
  {
    "id": "xai",
    "name": "xAI Grok",
    "mark": "X",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.x.ai/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://docs.x.ai/"
  },
  {
    "id": "groq",
    "name": "GroqCloud",
    "mark": "GQ",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.groq.com/openai/v1/chat/completions",
    "cap": "max_completion_tokens",
    "docs": "https://console.groq.com/docs/api-reference"
  },
  {
    "id": "huggingface",
    "name": "Hugging Face",
    "mark": "HF",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://router.huggingface.co/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://huggingface.co/docs/inference-providers/tasks/chat-completion"
  },
  {
    "id": "deepseek",
    "name": "DeepSeek",
    "mark": "DS",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.deepseek.com/chat/completions",
    "cap": "max_tokens",
    "docs": "https://api-docs.deepseek.com/"
  },
  {
    "id": "openrouter",
    "name": "OpenRouter",
    "mark": "OR",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://openrouter.ai/api/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://openrouter.ai/docs"
  },
  {
    "id": "mistral",
    "name": "Mistral AI",
    "mark": "M",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.mistral.ai/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://docs.mistral.ai/api/endpoint/chat"
  },
  {
    "id": "cerebras",
    "name": "Cerebras",
    "mark": "CB",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.cerebras.ai/v1/chat/completions",
    "cap": "max_completion_tokens",
    "docs": "https://inference-docs.cerebras.ai/"
  },
  {
    "id": "fireworks",
    "name": "Fireworks AI",
    "mark": "FW",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.fireworks.ai/inference/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://docs.fireworks.ai/"
  },
  {
    "id": "sambanova",
    "name": "SambaNova",
    "mark": "SN",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.sambanova.ai/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://docs.sambanova.ai/"
  },
  {
    "id": "ollama",
    "name": "Ollama Cloud",
    "mark": "OL",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://ollama.com/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://github.com/ollama/ollama/blob/main/docs/api/authentication.mdx"
  },
  {
    "id": "cohere",
    "name": "Cohere",
    "mark": "CO",
    "protocol": "cohere",
    "auth": "bearer",
    "endpoint": "https://api.cohere.com/v2/chat",
    "cap": "max_tokens",
    "docs": "https://docs.cohere.com/v2/reference/chat"
  },
  {
    "id": "together",
    "name": "Together AI",
    "mark": "TA",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.together.xyz/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://docs.together.ai/"
  },
  {
    "id": "perplexity",
    "name": "Perplexity",
    "mark": "PX",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://api.perplexity.ai/chat/completions",
    "cap": "max_tokens",
    "docs": "https://docs.perplexity.ai/"
  },
  {
    "id": "qwen",
    "name": "Alibaba Qwen (EUA)",
    "mark": "Q",
    "protocol": "chat",
    "auth": "bearer",
    "endpoint": "https://dashscope-us.aliyuncs.com/compatible-mode/v1/chat/completions",
    "cap": "max_tokens",
    "docs": "https://www.alibabacloud.com/help/en/model-studio/compatibility-of-openai-with-dashscope"
  }
].map(preset=>Object.freeze(preset)));
export const AI_PROTOCOL_LABELS=Object.freeze({chat:'OpenAI Chat Completions',gemini:'Gemini generateContent',anthropic:'Anthropic Messages',cohere:'Cohere Chat v2'});
