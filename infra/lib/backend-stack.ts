import { fileURLToPath } from 'node:url';
import { CfnOutput, Duration, RemovalPolicy, SecretValue, Stack, type StackProps } from 'aws-cdk-lib';
import * as apigw from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpJwtAuthorizer, HttpLambdaAuthorizer, HttpLambdaResponseType } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import { HttpLambdaIntegration, WebSocketLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as targets from 'aws-cdk-lib/aws-route53-targets';
import type { Construct } from 'constructs';
import { REGION, type Settings, domainsFor, originsFor } from './config';

const repo = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

export interface BackendStackProps extends StackProps {
  settings: Settings;
}

/**
 * Sign-in (Cognito, Google only), the characters table (DynamoDB) and the
 * character API (HTTP API + one Lambda). Idle, this costs close to nothing.
 */
export class BackendStack extends Stack {
  readonly apiUrl: string;
  readonly authUrl: string;
  readonly clientId: string;
  readonly liveUrl: string;

  constructor(scope: Construct, id: string, props: BackendStackProps) {
    super(scope, id, props);
    const s = props.settings;
    const prod = s.stage === 'prod';
    const domains = domainsFor(s);
    const origins = originsFor(s);
    const zone = route53.HostedZone.fromHostedZoneAttributes(this, 'Zone', { hostedZoneId: s.hostedZoneId, zoneName: s.zoneName });

    // One item per character: userId (Cognito sub) + characterId.
    const table = new dynamodb.TableV2(this, 'Characters', {
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'characterId', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: prod },
      deletionProtection: prod,
      removalPolicy: prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    // Game rooms: the room, its members, its chat log and open WebSockets (see server/src/games-dynamo.ts).
    const games = new dynamodb.TableV2(this, 'Games', {
      partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'sk', type: dynamodb.AttributeType.STRING },
      billing: dynamodb.Billing.onDemand(),
      timeToLiveAttribute: 'expiresAt',
      globalSecondaryIndexes: [
        {
          indexName: 'byUser',
          partitionKey: { name: 'gsi1pk', type: dynamodb.AttributeType.STRING },
          sortKey: { name: 'gsi1sk', type: dynamodb.AttributeType.STRING },
        },
      ],
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: prod },
      deletionProtection: prod,
      removalPolicy: prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    // Players only sign in with Google: no passwords, no self sign-up of
    // password accounts (federated users are still created on first sign-in).
    const pool = new cognito.UserPool(this, 'Players', {
      selfSignUpEnabled: false,
      signInAliases: { email: true },
      standardAttributes: { email: { required: false, mutable: true }, fullname: { required: false, mutable: true } },
      accountRecovery: cognito.AccountRecovery.NONE,
      deletionProtection: prod,
      removalPolicy: prod ? RemovalPolicy.RETAIN : RemovalPolicy.DESTROY,
    });

    const google = s.googleClientId
      ? new cognito.UserPoolIdentityProviderGoogle(this, 'Google', {
          userPool: pool,
          clientId: s.googleClientId,
          clientSecretValue: SecretValue.secretsManager(s.googleSecretName),
          scopes: ['openid', 'email', 'profile'],
          attributeMapping: {
            email: cognito.ProviderAttribute.GOOGLE_EMAIL,
            emailVerified: cognito.ProviderAttribute.GOOGLE_EMAIL_VERIFIED,
            fullname: cognito.ProviderAttribute.GOOGLE_NAME,
          },
        })
      : undefined;

    const returns = origins.map((o) => `${o}/`);
    const client = pool.addClient('Site', {
      generateSecret: false,
      authFlows: {},
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
        callbackUrls: returns,
        logoutUrls: returns,
      },
      supportedIdentityProviders: google ? [cognito.UserPoolClientIdentityProvider.GOOGLE] : [],
      preventUserExistenceErrors: true,
      enableTokenRevocation: true,
      accessTokenValidity: Duration.hours(1),
      idTokenValidity: Duration.hours(1),
      refreshTokenValidity: Duration.days(30),
    });
    if (google) client.node.addDependency(google);

    const hosted = pool.addDomain('Hosted', { cognitoDomain: { domainPrefix: `wodtempest-${s.stage}` } });

    const functionDefaults = {
      handler: 'handler',
      runtime: lambda.Runtime.NODEJS_22_X,
      architecture: lambda.Architecture.ARM_64,
      memorySize: 256,
      timeout: Duration.seconds(10),
      projectRoot: repo(''),
      depsLockFilePath: repo('package-lock.json'),
      // The AWS SDK is bundled, so what runs is what was tested.
      bundling: { minify: true, sourceMap: true, target: 'node22', externalModules: [] as string[] },
    };

    // Guest passes (players who don't sign in) are signed with this generated key.
    const guestSecret = new secretsmanager.Secret(this, 'GuestSecret', {
      description: 'Signs WoD Tempest guest passes',
      generateSecretString: { passwordLength: 64, excludePunctuation: true },
      removalPolicy: RemovalPolicy.DESTROY,
    });
    const identityEnv = {
      USER_POOL_ID: pool.userPoolId,
      CLIENT_ID: client.userPoolClientId,
      GUEST_SECRET_ARN: guestSecret.secretArn,
    };

    // Live updates for rooms: a WebSocket API. Its function checks the player's token and membership on connect.
    const liveFn = new nodejs.NodejsFunction(this, 'Live', {
      ...functionDefaults,
      entry: repo('server/src/live.ts'),
      environment: { GAMES_TABLE: games.tableName, ...identityEnv, NODE_OPTIONS: '--enable-source-maps' },
      logGroup: new logs.LogGroup(this, 'LiveLogs', { retention: logs.RetentionDays.ONE_MONTH, removalPolicy: RemovalPolicy.DESTROY }),
    });
    games.grantReadWriteData(liveFn);
    guestSecret.grantRead(liveFn);
    const liveIntegration = new WebSocketLambdaIntegration('Live', liveFn);
    const live = new apigw.WebSocketApi(this, 'LiveApi', {
      connectRouteOptions: { integration: liveIntegration },
      disconnectRouteOptions: { integration: liveIntegration },
      defaultRouteOptions: { integration: liveIntegration },
    });
    const liveStage = new apigw.WebSocketStage(this, 'LiveStage', {
      webSocketApi: live,
      stageName: 'live',
      autoDeploy: true,
      throttle: { rateLimit: 20, burstLimit: 40 },
    });

    const fn = new nodejs.NodejsFunction(this, 'Api', {
      ...functionDefaults,
      entry: repo('server/src/handler.ts'),
      environment: {
        TABLE_NAME: table.tableName,
        GAMES_TABLE: games.tableName,
        WS_MANAGEMENT_URL: liveStage.callbackUrl,
        GUEST_SECRET_ARN: guestSecret.secretArn,
        NODE_OPTIONS: '--enable-source-maps',
      },
      logGroup: new logs.LogGroup(this, 'ApiLogs', { retention: logs.RetentionDays.ONE_MONTH, removalPolicy: RemovalPolicy.DESTROY }),
    });
    table.grantReadWriteData(fn);
    games.grantReadWriteData(fn);
    liveStage.grantManagementApiAccess(fn);
    guestSecret.grantRead(fn);

    // Room routes accept a Google sign-in or a guest pass.
    const authorizerFn = new nodejs.NodejsFunction(this, 'Authorizer', {
      ...functionDefaults,
      entry: repo('server/src/authorizer.ts'),
      environment: { ...identityEnv, NODE_OPTIONS: '--enable-source-maps' },
      logGroup: new logs.LogGroup(this, 'AuthorizerLogs', { retention: logs.RetentionDays.ONE_MONTH, removalPolicy: RemovalPolicy.DESTROY }),
    });
    guestSecret.grantRead(authorizerFn);
    const playerOrGuest = new HttpLambdaAuthorizer('PlayerOrGuest', authorizerFn, {
      responseTypes: [HttpLambdaResponseType.SIMPLE],
      identitySource: ['$request.header.Authorization'],
      resultsCacheTtl: Duration.minutes(5),
    });

    const certificate = new acm.Certificate(this, 'ApiCertificate', { domainName: domains.api, validation: acm.CertificateValidation.fromDns(zone) });
    const apiDomain = new apigw.DomainName(this, 'ApiDomain', { domainName: domains.api, certificate });

    const api = new apigw.HttpApi(this, 'Http', {
      corsPreflight: {
        allowOrigins: origins,
        allowMethods: [apigw.CorsHttpMethod.GET, apigw.CorsHttpMethod.POST, apigw.CorsHttpMethod.PUT, apigw.CorsHttpMethod.DELETE],
        allowHeaders: ['authorization', 'content-type'],
        maxAge: Duration.hours(1),
      },
      defaultDomainMapping: { domainName: apiDomain },
      disableExecuteApiEndpoint: true,
    });

    const authorizer = new HttpJwtAuthorizer('Players', `https://cognito-idp.${REGION}.amazonaws.com/${pool.userPoolId}`, {
      jwtAudience: [client.userPoolClientId],
    });
    const integration = new HttpLambdaIntegration('Characters', fn);
    api.addRoutes({ path: '/characters', methods: [apigw.HttpMethod.GET], integration, authorizer });
    api.addRoutes({
      path: '/characters/{id}',
      methods: [apigw.HttpMethod.GET, apigw.HttpMethod.PUT, apigw.HttpMethod.DELETE],
      integration,
      authorizer,
    });
    api.addRoutes({ path: '/rooms', methods: [apigw.HttpMethod.GET, apigw.HttpMethod.POST], integration, authorizer: playerOrGuest });
    api.addRoutes({
      path: '/rooms/{proxy+}',
      methods: [apigw.HttpMethod.GET, apigw.HttpMethod.POST, apigw.HttpMethod.DELETE],
      integration,
      authorizer: playerOrGuest,
    });
    // Anyone may ask for a guest pass (rate-limited by the stage throttle below).
    api.addRoutes({ path: '/guest', methods: [apigw.HttpMethod.POST], integration });

    // A ceiling on requests, so a runaway script cannot run up a bill.
    const stage = api.defaultStage?.node.defaultChild as apigw.CfnStage;
    stage.defaultRouteSettings = { throttlingRateLimit: 25, throttlingBurstLimit: 50 };

    new route53.ARecord(this, 'ApiA', {
      zone,
      recordName: domains.api,
      target: route53.RecordTarget.fromAlias(new targets.ApiGatewayv2DomainProperties(apiDomain.regionalDomainName, apiDomain.regionalHostedZoneId)),
    });

    this.apiUrl = `https://${domains.api}`;
    this.authUrl = hosted.baseUrl();
    this.clientId = client.userPoolClientId;
    this.liveUrl = liveStage.url;

    new CfnOutput(this, 'ApiUrl', { value: this.apiUrl });
    new CfnOutput(this, 'AuthUrl', { value: this.authUrl });
    new CfnOutput(this, 'ClientId', { value: this.clientId });
    new CfnOutput(this, 'UserPoolId', { value: pool.userPoolId });
    new CfnOutput(this, 'GoogleRedirectUri', { value: `${this.authUrl}/oauth2/idpresponse` });
    new CfnOutput(this, 'TableName', { value: table.tableName });
    new CfnOutput(this, 'GamesTableName', { value: games.tableName });
    new CfnOutput(this, 'LiveUrl', { value: this.liveUrl });
  }
}
