#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';

import { PipelineStack } from '../lib/stacks/pipeline-stack';
import { LearningInfraStack } from '../lib/stacks/learning-infra-stack';

const app = new cdk.App();

const appMode = app.node.tryGetContext('appMode') ?? 'infra';

const account =
  app.node.tryGetContext('account') ??
  process.env.CDK_DEFAULT_ACCOUNT;

const region =
  app.node.tryGetContext('region') ??
  process.env.CDK_DEFAULT_REGION;

if (appMode === 'infra') {
  /**
   * 纯本地学习模式：
   * 不指定 env，这样 CDK 不会强制访问 AWS。
   */
  new LearningInfraStack(app, 'LearningInfraStack', {
    description: 'AWS CDK TypeScript Lab infrastructure stack',
  });
} else {
  /**
   * Pipeline 模式：
   * Pipeline 必须明确 account / region。
   */
  if (!account || !region) {
    throw new Error(
      'Pipeline mode requires account and region. Example: cdk synth -c appMode=pipeline -c account=123456789012 -c region=ap-northeast-1',
    );
  }

  new PipelineStack(app, 'AwsCdkTypescriptLabPipelineStack', {
    env: {
      account,
      region,
    },
    description: 'CI/CD pipeline stack for aws-cdk-typescript-lab',
  });
}