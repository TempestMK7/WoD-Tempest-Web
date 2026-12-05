import type { App } from 'aws-cdk-lib';
import { BackendStack } from './backend-stack';
import { REGION, readSettings } from './config';
import { OpsStack } from './ops-stack';
import { WebStack } from './web-stack';

/**
 * WodTempest-shared-Ops (the GitHub deploy role, deployed by hand once) and two
 * stacks per stage: WodTempest-<stage>-Backend and WodTempest-<stage>-Web.
 */
export function build(app: App) {
  const settings = readSettings(app.node);
  const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: REGION };
  const ctx = (k: string) => {
    const v = app.node.tryGetContext(k);
    return typeof v === 'string' && v.trim() ? v.trim() : undefined;
  };

  new OpsStack(app, 'WodTempest-shared-Ops', {
    env,
    githubRepo: ctx('githubRepo') ?? 'TempestMK7/WoD-Tempest-Web',
    githubSubjectPrefix: ctx('githubSubjectPrefix'),
    githubProviderArn: ctx('githubProviderArn'),
  });

  const prefix = `WodTempest-${settings.stage}`;
  const backend = new BackendStack(app, `${prefix}-Backend`, { env, settings });
  new WebStack(app, `${prefix}-Web`, {
    env,
    settings,
    apiUrl: backend.apiUrl,
    authUrl: backend.authUrl,
    clientId: backend.clientId,
    liveUrl: backend.liveUrl,
  });
  return { backend };
}
