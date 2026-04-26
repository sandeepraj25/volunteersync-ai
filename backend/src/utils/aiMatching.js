const crypto = require('crypto');

const { computeMatchScore } = require('./matching');

function cosineSimilarity(a, b) {
  if (!Array.isArray(a) || !Array.isArray(b) || a.length === 0 || b.length === 0) return 0;
  const n = Math.min(a.length, b.length);
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < n; i += 1) {
    const x = Number(a[i]) || 0;
    const y = Number(b[i]) || 0;
    dot += x * y;
    na += x * x;
    nb += y * y;
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

function sha256(input) {
  return crypto.createHash('sha256').update(String(input)).digest('hex');
}

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\s,.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildVolunteerEmbeddingText(volunteer) {
  const skills = (volunteer.skills || []).join(', ');
  return normalizeText([skills].filter(Boolean).join(' '));
}

function buildTaskEmbeddingText(task) {
  const skills = (task.requiredSkills || []).join(', ');
  const extra = [task.title, task.description].filter(Boolean).join(' ');
  return normalizeText([skills, extra].filter(Boolean).join(' '));
}

function tokenize(text) {
  const t = normalizeText(text);
  if (!t) return [];
  return t
    .split(/\s+/g)
    .map((x) => x.trim())
    .filter(Boolean);
}

function tfidfVector(text, vocab, idfByTerm) {
  const tokens = tokenize(text);
  const tf = new Map();
  for (const tok of tokens) tf.set(tok, (tf.get(tok) || 0) + 1);
  const vec = new Array(vocab.length).fill(0);
  for (let i = 0; i < vocab.length; i += 1) {
    const term = vocab[i];
    const termTf = tf.get(term) || 0;
    if (termTf === 0) continue;
    const idf = idfByTerm.get(term) || 0;
    vec[i] = termTf * idf;
  }
  return vec;
}

function tfidfCosineSimilarity(textA, textB) {
  const tokensA = new Set(tokenize(textA));
  const tokensB = new Set(tokenize(textB));
  const vocab = Array.from(new Set([...tokensA, ...tokensB]));

  const docCountByTerm = new Map();
  for (const term of vocab) {
    let docs = 0;
    if (tokensA.has(term)) docs += 1;
    if (tokensB.has(term)) docs += 1;
    docCountByTerm.set(term, docs);
  }

  const idfByTerm = new Map();
  const N = 2;
  for (const term of vocab) {
    const df = docCountByTerm.get(term) || 1;
    const idf = Math.log((N + 1) / (df + 1)) + 1;
    idfByTerm.set(term, idf);
  }

  const vecA = tfidfVector(textA, vocab, idfByTerm);
  const vecB = tfidfVector(textB, vocab, idfByTerm);
  return cosineSimilarity(vecA, vecB);
}

async function openAIEmbedding(text) {
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_EMBEDDING_MODEL || 'text-embedding-3-small';
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set');

  const resp = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      input: text,
    }),
  });

  if (!resp.ok) {
    const body = await resp.text();
    throw new Error(`OpenAI embeddings failed: ${resp.status} ${body}`);
  }

  const json = await resp.json();
  const vec = json?.data?.[0]?.embedding;
  if (!Array.isArray(vec)) throw new Error('OpenAI embeddings returned invalid response');
  return vec;
}

async function getEmbeddingVector({ text }) {
  const normalized = normalizeText(text);
  if (!normalized) return { provider: 'none', vector: [] };

  if (process.env.OPENAI_API_KEY) {
    const vector = await openAIEmbedding(normalized);
    return { provider: 'openai', vector };
  }

  return { provider: 'tfidf', vector: [] };
}

async function getSemanticSimilarity({ volunteerText, taskText }) {
  const normalizedVolunteer = normalizeText(volunteerText);
  const normalizedTask = normalizeText(taskText);

  if (!normalizedVolunteer || !normalizedTask) {
    return {
      provider: 'none',
      similarity: 0,
      debug: { volunteerHash: sha256(normalizedVolunteer), taskHash: sha256(normalizedTask) },
    };
  }

  if (process.env.OPENAI_API_KEY) {
    const [vEmb, tEmb] = await Promise.all([getEmbeddingVector({ text: normalizedVolunteer }), getEmbeddingVector({ text: normalizedTask })]);
    const similarity = Math.max(0, Math.min(1, cosineSimilarity(vEmb.vector, tEmb.vector)));
    return {
      provider: 'openai',
      similarity,
      debug: { volunteerHash: sha256(normalizedVolunteer), taskHash: sha256(normalizedTask) },
    };
  }

  const similarity = Math.max(0, Math.min(1, tfidfCosineSimilarity(normalizedVolunteer, normalizedTask)));
  return {
    provider: 'tfidf',
    similarity,
    debug: { volunteerHash: sha256(normalizedVolunteer), taskHash: sha256(normalizedTask) },
  };
}

async function scoreVolunteerForTaskHybrid({ volunteer, task, ruleWeight = 0.6 }) {
  const rule = computeMatchScore({ volunteer, task });
  const volunteerText = buildVolunteerEmbeddingText(volunteer);
  const taskText = buildTaskEmbeddingText(task);

  const semantic = await getSemanticSimilarity({ volunteerText, taskText });

  const ruleScore = Math.max(0, Math.min(100, Number(rule.total) || 0));
  const embeddingScore = Math.max(0, Math.min(1, Number(semantic.similarity) || 0));

  const finalScore = Math.max(0, Math.min(100, ruleScore * ruleWeight + embeddingScore * 40));

  return {
    volunteerId: volunteer._id,
    finalScore,
    ruleScore,
    embeddingScore,
    explanation: {
      ruleBreakdown: rule.breakdown,
      semantic: {
        provider: semantic.provider,
        similarity: embeddingScore,
        textHashes: semantic.debug,
      },
    },
  };
}

async function ensureEmbeddingCache({ doc, text, embeddingProvider }) {
  const normalized = normalizeText(text);
  const hash = sha256(normalized);

  if (!doc) return;
  if (!doc.embeddingMeta) return;

  const currentHash = doc.embeddingMeta?.textHash;
  const currentProvider = doc.embeddingMeta?.provider;
  if (currentHash === hash && currentProvider === embeddingProvider) return;

  if (embeddingProvider === 'openai') {
    const vector = await openAIEmbedding(normalized);
    doc.embedding = vector;
    doc.embeddingMeta = { provider: 'openai', textHash: hash, updatedAt: new Date() };
    await doc.save();
  }
}

module.exports = {
  cosineSimilarity,
  buildVolunteerEmbeddingText,
  buildTaskEmbeddingText,
  scoreVolunteerForTaskHybrid,
  ensureEmbeddingCache,
};
