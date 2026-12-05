import { CfnOutput, Duration, Stack, type StackProps } from 'aws-cdk-lib';
import * as iam from 'aws-cdk-lib/aws-iam';
import type { Construct } from 'constructs';

export const DEPLOY_ROLE_NAME = 'wodtempest-github-deploy';

export interface OpsStackProps extends StackProps {
  /** `owner/name` of the GitHub repository whose `main` branch may deploy. */
  githubRepo: string;
  /**
   * For repositories with immutable OIDC subjects: `owner@ownerId/name@repoId`
   * (`sub_claim_prefix` from `gh api repos/<owner>/<name>/actions/oidc/customization/sub`, without `repo:`).
   */
  githubSubjectPrefix?: string;
  /** ARN of the account's GitHub OIDC provider, when it already has one (an account can only have one). */
  githubProviderArn?: string;
}

/**
 * Shared by both stages: the role GitHub Actions deploys with. It signs in
 * through OIDC (no AWS keys stored in GitHub) and only from the main branch.
 * Deploy this stack by hand, once, with your own credentials.
 */
export class OpsStack extends Stack {
  constructor(scope: Construct, id: string, props: OpsStackProps) {
    super(scope, id, props);

    const provider = props.githubProviderArn
      ? iam.OpenIdConnectProvider.fromOpenIdConnectProviderArn(this, 'GitHub', props.githubProviderArn)
      : new iam.OpenIdConnectProvider(this, 'GitHub', { url: 'https://token.actions.githubusercontent.com', clientIds: ['sts.amazonaws.com'] });

    const subjects = [`repo:${props.githubRepo}:ref:refs/heads/main`];
    if (props.githubSubjectPrefix) subjects.push(`repo:${props.githubSubjectPrefix}:ref:refs/heads/main`);

    const role = new iam.Role(this, 'Deploy', {
      roleName: DEPLOY_ROLE_NAME,
      description: 'GitHub Actions (main branch of the WoD Tempest repo) deploys the WodTempest stacks',
      maxSessionDuration: Duration.hours(1),
      assumedBy: new iam.WebIdentityPrincipal(provider.openIdConnectProviderArn, {
        StringEquals: { 'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com' },
        StringLike: { 'token.actions.githubusercontent.com:sub': subjects },
      }),
    });
    // cdk deploy works through the bootstrap roles (publishing assets, CloudFormation).
    role.addToPolicy(new iam.PolicyStatement({ actions: ['sts:AssumeRole'], resources: [`arn:aws:iam::${this.account}:role/cdk-hnb659fds-*`] }));
    role.addToPolicy(new iam.PolicyStatement({ actions: ['cloudformation:DescribeStacks'], resources: ['*'] }));

    new CfnOutput(this, 'DeployRoleArn', { value: role.roleArn });
  }
}
