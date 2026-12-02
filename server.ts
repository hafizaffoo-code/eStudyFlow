import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import {
  ASSISTANT_BODY_LIMIT_BYTES,
  AssistantRequestError,
  generateAssistantReply,
  parseAssistantRequest,
} from './assistant-service';
import { isWithinAssistantRateLimit, verifyFirebaseIdToken } from './server-auth';
import { getOfficialNewsForLanguage } from './official-news-service';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: ASSISTANT_BODY_LIMIT_BYTES }));

app.get('/api/news', async (req, res) => {
  const requestedLanguage = req.query.lang;
  if (requestedLanguage !== undefined && requestedLanguage !== 'fr' && requestedLanguage !== 'en') {
    res.status(400).json({ error: 'invalid_language' });
    return;
  }
  try {
    res.json(await getOfficialNewsForLanguage(requestedLanguage === 'en' ? 'en' : 'fr'));
  } catch (error) {
    console.error('Official news request failed:', error);
    res.status(503).json({ error: 'official_news_unavailable' });
  }
});

app.post('/api/assistant', async (req, res) => {
  const token = req.header('Authorization')?.replace(/^Bearer\s+/i, '');
  if (!token) {
    res.status(401).json({ error: 'authentication_required' });
    return;
  }

  let uid: string | null;
  try {
    uid = await verifyFirebaseIdToken(token);
  } catch (error) {
    console.error('Firebase token validation failed:', error);
    res.status(503).json({ error: 'authentication_service_unavailable' });
    return;
  }
  if (!uid) {
    res.status(401).json({ error: 'invalid_session' });
    return;
  }
  if (!isWithinAssistantRateLimit(uid)) {
    res.status(429).json({ error: 'rate_limit_exceeded' });
    return;
  }

  let request;
  try {
    request = parseAssistantRequest(req.body);
  } catch (error) {
    res.status(400).json({ error: error instanceof AssistantRequestError ? error.message : 'invalid_request' });
    return;
  }

  try {
    res.json(await generateAssistantReply(request));
  } catch (error) {
    if (error instanceof Error && error.message === 'assistant_not_configured') {
      res.status(503).json({ error: error.message });
      return;
    }
    console.error('Assistant provider error:', error);
    res.status(502).json({ error: 'assistant_provider_error' });
  }
});

app.use(express.static(path.join(__dirname, 'dist')));
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
