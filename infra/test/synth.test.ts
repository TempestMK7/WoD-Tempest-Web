import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { describe, expect, it } from 'vitest';
import { build } from '../lib/app';

function synth(context: Record<string, string>) {
  const siteDir = mkdtempSync(join(tmpdir(), 'wod-site-'));
  writeFileSync(join(siteDir, 'index.html'), '<!doctype html>');
  const app = new App({ context: { hostedZoneId: 'Z000TEST', siteDir, ...context } });
  build(app);
  const assembly = app.synth();
  return (name: string) => Template.fromJSON(assembly.getStackByName(name).template);
}

describe('infrastructure', () => {
  it('builds the dev stage with Google sign-in', () => {
    const t = synth({ stage: 'dev', googleClientId: 'test.apps.googleusercontent.com' });
    const backend = t('WodTempest-dev-Backend');
    backend.hasResourceProperties('AWS::Cognito::UserPoolIdentityProvider', { ProviderName: 'Google' });
    backend.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      CallbackURLs: ['https://dev.wodtempest.com/', 'http://localhost:5180/', 'http://localhost:5173/'],
      SupportedIdentityProviders: ['Google'],
      AllowedOAuthFlows: ['code'],
    });
    backend.hasResourceProperties('AWS::Cognito::UserPoolDomain', { Domain: 'wodtempest-dev' });
    backend.hasResourceProperties('AWS::ApiGatewayV2::DomainName', { DomainName: 'api.dev.wodtempest.com' });
    backend.resourceCountIs('AWS::DynamoDB::GlobalTable', 2);
    backend.hasResourceProperties('AWS::DynamoDB::GlobalTable', {
      TimeToLiveSpecification: { AttributeName: 'expiresAt', Enabled: true },
      GlobalSecondaryIndexes: [Match.objectLike({ IndexName: 'byUser' })],
    });
    backend.hasResourceProperties('AWS::ApiGatewayV2::Api', { ProtocolType: 'WEBSOCKET' });
    // 4 character routes + 5 room routes + POST /guest on HTTP, 3 on the WebSocket API
    backend.resourceCountIs('AWS::ApiGatewayV2::Route', 13);
    backend.hasResourceProperties('AWS::ApiGatewayV2::Authorizer', { AuthorizerType: 'REQUEST', EnableSimpleResponses: true });
    backend.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: 'POST /guest', AuthorizationType: 'NONE' });
    backend.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: 'GET /characters', AuthorizationType: 'JWT' });
    backend.hasResourceProperties('AWS::ApiGatewayV2::Route', { RouteKey: 'POST /rooms', AuthorizationType: 'CUSTOM' });
    backend.resourceCountIs('AWS::SecretsManager::Secret', 1);
    backend.hasResourceProperties('AWS::ApiGatewayV2::Authorizer', { AuthorizerType: 'JWT' });

    const web = t('WodTempest-dev-Web');
    web.hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: { Aliases: ['dev.wodtempest.com'] },
    });
    web.resourceCountIs('Custom::CDKBucketDeployment', 1);
  });

  it('builds prod on the bare domain without local origins', () => {
    const t = synth({ stage: 'prod' });
    const backend = t('WodTempest-prod-Backend');
    backend.hasResourceProperties('AWS::Cognito::UserPoolClient', { CallbackURLs: ['https://wodtempest.com/'] });
    backend.hasResourceProperties('AWS::DynamoDB::GlobalTable', {
      Replicas: [Match.objectLike({ DeletionProtectionEnabled: true, PointInTimeRecoverySpecification: { PointInTimeRecoveryEnabled: true } })],
    });
    expect(JSON.stringify(backend.toJSON())).not.toContain('localhost');
    t('WodTempest-prod-Web').hasResourceProperties('AWS::CloudFront::Distribution', {
      DistributionConfig: { Aliases: ['wodtempest.com'] },
    });
  });

  it('makes a deploy role that only trusts the main branch', () => {
    const t = synth({ stage: 'dev', githubSubjectPrefix: 'owner@1/repo@2', githubProviderArn: 'arn:aws:iam::123456789012:oidc-provider/token.actions.githubusercontent.com' });
    const ops = t('WodTempest-shared-Ops');
    ops.resourceCountIs('Custom::AWSCDKOpenIdConnectProvider', 0);
    ops.hasResourceProperties('AWS::IAM::Role', {
      RoleName: 'wodtempest-github-deploy',
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Condition: {
              StringEquals: { 'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com' },
              StringLike: {
                'token.actions.githubusercontent.com:sub': [
                  'repo:TempestMK7/WoD-Tempest-Web:ref:refs/heads/main',
                  'repo:owner@1/repo@2:ref:refs/heads/main',
                ],
              },
            },
          }),
        ],
      },
    });
  });

  it('refuses to build without a hosted zone', () => {
    const app = new App({ context: { stage: 'dev' } });
    expect(() => build(app)).toThrow(/hostedZoneId/);
  });
});
