import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const requestWindows = new Map<string, { startedAt: number; count: number }>();

/**
 * Local emulator sessions (npm run dev:local) can only be checked by the Auth emulator:
 * `firebase emulators:exec` sets FIREBASE_AUTH_EMULATOR_HOST for the dev server.
 */
const AUTH_LOOKUP_BASE = process.env.FIREBASE_AUTH_EMULATOR_HOST
  ? `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com`
  : 'https://identitytoolkit.googleapis.com';

export async function verifyFirebaseIdToken(token: string): Promise<string | null> {
  const response = await fetch(
    `${AUTH_LOOKUP_BASE}/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken: token }),
    },
  );
  if (!response.ok) return null;
  const result = await response.json() as { users?: Array<{ localId?: string }> };
  return result.users?.[0]?.localId || null;
}

export function isWithinAssistantRateLimit(uid: string): boolean {
  const now = Date.now();
  const window = requestWindows.get(uid);
  if (!window || now - window.startedAt >= 60_000) {
    requestWindows.set(uid, { startedAt: now, count: 1 });
    if (requestWindows.size > 10_000) {
      for (const [key, value] of requestWindows) {
        if (now - value.startedAt >= 60_000) requestWindows.delete(key);
      }
    }
    return true;
  }
  if (window.count >= 20) return false;
  window.count += 1;
  return true;
}
