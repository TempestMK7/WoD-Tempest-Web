import type { App } from 'aws-cdk-lib';
import { BackendStack } from './backend-stack';
import { REGION, readSettings } from './config';
import { WebStack } from './web-stack';

/** Two stacks per stage: WodTempest-<stage>-Backend and WodTempest-<stage>-Web. */
export function build(app: App) {
  const settings = readSettings(app.node);
  const env = { account: process.env.CDK_DEFAULT_ACCOUNT, region: REGION };
  const prefix = `WodTempest-${settings.stage}`;
  const backend = new BackendStack(app, `${prefix}-Backend`, { env, settings, crossRegionReferences: false });
  new WebStack(app, `${prefix}-Web`, {
    env,
    settings,
    apiUrl: backend.apiUrl,
    authUrl: backend.authUrl,
    clientId: backend.clientId,
  });
  return { backend };
}
