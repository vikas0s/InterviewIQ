import env from '../config/env.js';
import logger from '../utils/logger.js';

const DEFAULT_DISCLAIMER =
  'Questions are generated from publicly reported interview patterns and AI domain knowledge. No question is guaranteed to be asked in an actual interview.';

/**
 * Attempt Gemini Google Search Grounding if supported by the configured API key/tier.
 */
async function tryGeminiSearchGrounding(query) {
  try {
    const model = env.GEMINI_MODEL || 'gemini-flash-lite-latest';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${env.GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [
                {
                  text: `Find publicly reported interview experiences and commonly asked topics for: ${query}. Summarize key patterns briefly.`,
                },
              ],
            },
          ],
          tools: [{ googleSearch: {} }],
        }),
        signal: AbortSignal.timeout(7000),
      }
    );

    if (!res.ok) {
      return null;
    }

    const data = await res.json();
    const candidate = data.candidates?.[0];
    const grounding = candidate?.groundingMetadata;
    const chunks = grounding?.groundingChunks || [];

    const sources = chunks
      .filter((c) => c.web?.uri)
      .slice(0, 5)
      .map((c) => ({
        title: c.web.title || 'Web Source',
        url: c.web.uri,
        publishedAt: '',
        snippet: candidate?.content?.parts?.[0]?.text?.slice(0, 220) || '',
      }));

    if (sources.length > 0) {
      return {
        searchPerformed: true,
        searchProvider: 'gemini_google_search',
        sources,
      };
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Search optional Tavily or Serper API if keys are configured in environment.
 */
async function tryConfiguredSearchApi(query) {
  if (env.TAVILY_API_KEY) {
    try {
      const res = await fetch('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: env.TAVILY_API_KEY,
          query,
          max_results: 5,
        }),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        const sources = (data.results || []).slice(0, 5).map((r) => ({
          title: r.title || 'Interview Resource',
          url: r.url,
          publishedAt: r.published_date || '',
          snippet: (r.content || '').slice(0, 220),
        }));
        if (sources.length > 0) {
          return { searchPerformed: true, searchProvider: 'tavily', sources };
        }
      }
    } catch (err) {
      logger.warn('Tavily search failed', { error: err.message });
    }
  }

  if (env.SERPER_API_KEY) {
    try {
      const res = await fetch('https://google.serper.dev/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': env.SERPER_API_KEY,
        },
        body: JSON.stringify({ q: query, num: 5 }),
        signal: AbortSignal.timeout(6000),
      });
      if (res.ok) {
        const data = await res.json();
        const sources = (data.organic || []).slice(0, 5).map((r) => ({
          title: r.title || 'Interview Resource',
          url: r.link,
          publishedAt: r.date || '',
          snippet: (r.snippet || '').slice(0, 220),
        }));
        if (sources.length > 0) {
          return { searchPerformed: true, searchProvider: 'serper', sources };
        }
      }
    } catch (err) {
      logger.warn('Serper search failed', { error: err.message });
    }
  }

  return null;
}

/**
 * Query real public engineering/interview search APIs (HackerNews Algolia & GitHub Search)
 * so genuine public interview reports & repositories with real URLs and dates are retrieved.
 */
async function queryPublicSearchAPIs(company, role, roundLabel) {
  const sources = [];
  const hnQuery = `${company} ${role} interview`.trim();
  const ghQuery = `${company} interview questions`.trim();

  const [hnResult, ghResult] = await Promise.allSettled([
    fetch(
      `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(hnQuery)}&tags=story&hitsPerPage=3`,
      { signal: AbortSignal.timeout(4500) }
    ).then((r) => (r.ok ? r.json() : null)),
    fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(ghQuery)}&sort=stars&per_page=3`,
      {
        headers: { 'User-Agent': 'InterviewIQ-App' },
        signal: AbortSignal.timeout(4500),
      }
    ).then((r) => (r.ok ? r.json() : null)),
  ]);

  if (hnResult.status === 'fulfilled' && hnResult.value?.hits) {
    for (const hit of hnResult.value.hits) {
      const url = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
      if (hit.title) {
        sources.push({
          title: hit.title,
          url,
          publishedAt: hit.created_at ? hit.created_at.slice(0, 10) : '',
          snippet: `Public Hacker News interview discussion (${roundLabel || 'interview'} context)`,
        });
      }
    }
  }

  if (ghResult.status === 'fulfilled' && ghResult.value?.items) {
    for (const repo of ghResult.value.items) {
      if (repo.html_url) {
        sources.push({
          title: `${repo.full_name} — ${repo.description ? repo.description.slice(0, 90) : 'Interview Prep Repository'}`,
          url: repo.html_url,
          publishedAt: repo.updated_at ? repo.updated_at.slice(0, 10) : '',
          snippet: repo.description ? repo.description.slice(0, 200) : '',
        });
      }
    }
  }

  return {
    searchPerformed: sources.length > 0,
    searchProvider: sources.length > 0 ? 'public_search_apis' : 'none',
    sources: sources.slice(0, 5),
  };
}

/**
 * Perform genuine backend research for company-specific interviews.
 * Never claims a live search occurred if search failed or returned no sources.
 */
async function researchCompanyInterview({ company, role, interviewRound }) {
  if (!company || company.toLowerCase() === 'general') {
    return {
      searchPerformed: false,
      searchProvider: 'none',
      disclaimer: DEFAULT_DISCLAIMER,
      sources: [],
    };
  }

  const roundReadable = (interviewRound || 'technical').replace(/_/g, ' ');
  const query = `${company} ${role} ${roundReadable} interview questions experience`;

  // 1. Try configured search API (Tavily / Serper) if available
  const configuredResult = await tryConfiguredSearchApi(query);
  if (configuredResult) {
    return { ...configuredResult, disclaimer: DEFAULT_DISCLAIMER };
  }

  // 2. Try Gemini Google Search Grounding if supported by the API key
  const geminiGrounded = await tryGeminiSearchGrounding(query);
  if (geminiGrounded) {
    return { ...geminiGrounded, disclaimer: DEFAULT_DISCLAIMER };
  }

  // 3. Query verified public APIs (HackerNews Algolia + GitHub Search)
  const publicResult = await queryPublicSearchAPIs(company, role, roundReadable);
  return {
    ...publicResult,
    disclaimer: DEFAULT_DISCLAIMER,
  };
}

export default { researchCompanyInterview };

