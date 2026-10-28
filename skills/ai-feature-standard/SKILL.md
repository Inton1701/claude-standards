---
name: ai-feature-standard
description: Use when building or reviewing a feature that calls an LLM or other AI model — generating, summarizing, classifying, extracting, grading, chat, agents, tool use, or embeddings/RAG — on any provider.
---

# AI feature standard

Model output is untrusted input, model calls are slow and metered, and prompts can be attacked.
Based on the OWASP Top 10 for LLM Applications 2025. Structure rules from
`backend-architecture-standard` apply (the model provider is an outside vendor behind an adapter);
security rules from `security-standard`. For provider-specific API details, read the provider's
current docs (e.g. the `claude-api` skill for Claude).

## Required

**Boundary**
- [ ] The model provider sits behind the project's own interface (`ContentGenerator.generate(source, options)`); only the adapter imports the SDK; model ID and limits come from config
- [ ] Calls longer than a few seconds run as a background job: request returns 202 + job ID, client polls or gets a push; the job is idempotent by job ID
- [ ] Timeout, retry with backoff on retryable errors only, circuit breaker, per-dependency concurrency limit

**Prompt injection** (LLM01, LLM07)
- [ ] User or document content is passed as clearly delimited data, never concatenated into instructions; the system prompt says to treat it as material only
- [ ] The model gets no more power than the feature needs: no tools, or only read-only tools scoped to the caller; anything that changes data or spends money needs a human confirm (LLM06)
- [ ] Nothing secret goes in the system prompt; assume it can be extracted

**Output handling** (LLM05, LLM09)
- [ ] Output requested in a structured format and validated against a schema; then checked by code for business rules (option count, answer in range, no duplicates, length caps)
- [ ] Output escaped before rendering; never executed, never used as SQL, a path, a URL to fetch, or HTML without sanitizing
- [ ] Generated content that others rely on (published content, scores, messages to customers) is saved as a draft for human review, tagged `source = ai`, with the model ID and prompt version stored
- [ ] Refusals, truncation (max tokens hit), and empty results handled as distinct, honest outcomes

**Data** (LLM02)
- [ ] Send the minimum: no personal data (names, IDs, contact details) unless the feature needs it; redact before sending
- [ ] Check the provider's data retention and training terms match the privacy policy; children's and other sensitive-category data need extra care
- [ ] Prompts and outputs in logs are masked or sampled, with a retention limit

**Cost** (LLM10)
- [ ] Input size capped; output tokens capped; count of items per request capped
- [ ] Usage caps per user/plan per day and month, enforced in the DB (shared across servers), not in process memory
- [ ] Only one running generation per user per resource (DB lock or unique pending job), checked before the call
- [ ] Token usage and cost recorded per request; a real alert (deduplicated, not a repeated log line) on spend spikes
- [ ] A global kill switch as a runtime flag that needs no restart (see `release-operations-standard`); circuit breaker and concurrency limits shared across servers when more than one runs

**Quality**
- [ ] A small fixed test set (inputs with expected properties) run before changing the model, prompt, or parameters; results compared to the previous version
- [ ] Prompt versions stored in the repo, not edited live in production

**RAG / embeddings** (LLM08) — only when used
- [ ] Retrieval filters by the caller's permissions before ranking; documents from users are treated as untrusted instructions

## Rationalizations

| Excuse | Reality |
|---|---|
| "Call the SDK straight from the route, it's one call" | Vendor, model and prompts change. Adapter now, one file later |
| "An in-memory lock stops double-clicks" | Two servers = two locks = double spend. Use the DB |
| "Waiting 60 s in the request is fine" | Proxies time out, phones lose signal, retries double-charge. Use a job |
| "The model follows the system prompt" | Injection gets around it. Validate output and limit the model's powers |
| "We'll judge quality by trying it" | Without a test set, a prompt change silently makes it worse |

## Red flags

- User text inserted into the instruction part of a prompt
- Model output saved or shown without schema validation
- A usage limit counted in a variable in memory
- No cap on input length or output tokens
- Model ID hard-coded in a route
