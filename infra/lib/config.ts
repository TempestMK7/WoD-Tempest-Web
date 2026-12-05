import type { Node } from 'constructs';

/** Everything runs in us-east-1: CloudFront only takes certificates from there. */
export const REGION = 'us-east-1';

export type Stage = 'dev' | 'prod';

/**
 * Deploy settings, given as CDK context (`-c name=value`). Account and zone ids
 * are never committed: pass them on the command line (or keep them in
 * cdk.context.json, which git ignores).
 */
export interface Settings {
  stage: Stage;
  /** The registered domain, e.g. wodtempest.com. */
  zoneName: string;
  /** Route 53 hosted zone id of `zoneName`. */
  hostedZoneId: string;
  /** Google OAuth client id. Without it the pool has no Google sign-in yet. */
  googleClientId?: string;
  /** Secrets Manager secret holding the Google client secret (plain string). */
  googleSecretName: string;
  /** Folder with the built site (`npm run build` in the repo root). */
  siteDir: string;
}

export function readSettings(node: Node): Settings {
  const get = (k: string) => {
    const v = node.tryGetContext(k);
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  };
  const stage = (get('stage') ?? 'dev') as Stage;
  if (stage !== 'dev' && stage !== 'prod') throw new Error('stage must be dev or prod');
  const hostedZoneId = get('hostedZoneId');
  if (!hostedZoneId) throw new Error('Pass the hosted zone id: -c hostedZoneId=Z...');
  return {
    stage,
    zoneName: get('zoneName') ?? 'wodtempest.com',
    hostedZoneId,
    googleClientId: get('googleClientId'),
    googleSecretName: get('googleSecretName') ?? 'wodtempest/google',
    siteDir: get('siteDir') ?? '../dist',
  };
}

/** prod: wodtempest.com + api.wodtempest.com; dev: dev.wodtempest.com + api.dev.wodtempest.com */
export function domainsFor(s: Pick<Settings, 'stage' | 'zoneName'>) {
  const site = s.stage === 'prod' ? s.zoneName : `dev.${s.zoneName}`;
  return { site, api: `api.${site}` };
}

/** Pages allowed to sign in and call the API. The dev stage also allows local dev servers. */
export function originsFor(s: Pick<Settings, 'stage' | 'zoneName'>): string[] {
  const { site } = domainsFor(s);
  const origins = [`https://${site}`];
  if (s.stage === 'dev') origins.push('http://localhost:5180', 'http://localhost:5173');
  return origins;
}
