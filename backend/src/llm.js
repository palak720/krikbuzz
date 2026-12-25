// one place for all Groq calls; returns null when there is no key, a timeout or a rate limit
export async function askLLM(system, user, model = process.env.GROQ_MODEL || 'openai/gpt-oss-20b') {
  if (!process.env.GROQ_API_KEY) return null;
  try {
    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(3000),
      body: JSON.stringify({
        model, temperature: 0, reasoning_effort: 'low', max_completion_tokens: 300,
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    });
    if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text()}`);
    return (await res.json()).choices[0].message.content?.trim() || null;
  } catch (e) {
    console.warn(e.message);
    return null;
  }
}
