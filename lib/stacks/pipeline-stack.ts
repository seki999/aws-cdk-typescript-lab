import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

import {
  CodeBuildStep,
  CodePipeline,
  CodePipelineSource,
  ManualApprovalStep,
} from 'aws-cdk-lib/pipelines';

import { LearningStage } from '../stages/learning-stage';

export class PipelineStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const account = cdk.Stack.of(this).account;
    const region = cdk.Stack.of(this).region;

    const githubConnectionArn =
      this.node.tryGetContext('githubConnectionArn') ??
      `arn:aws:codestar-connections:${region}:${account}:connection/xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`;

    const source = CodePipelineSource.connection(
      'seki999/aws-cdk-typescript-lab',
      'main',
      {
        connectionArn: githubConnectionArn,
      },
    );

    const pipeline = new CodePipeline(this, 'Pipeline', {
      pipelineName: 'aws-cdk-typescript-lab-pipeline',

      synth: new CodeBuildStep('Synth', {
        input: source,
        installCommands: ['npm install -g aws-cdk'],
        commands: [
          'npm ci',
          'npm run build',
          'npm test',
          'npx cdk synth -c appMode=infra',
        ],
      }),
    });

    const devStage = new LearningStage(this, 'Dev', {
      stageName: 'dev',
      env: {
        account,
        region,
      },
    });

    pipeline.addStage(devStage);

    /**
     * 学习阶段建议先不要启用 Prod。
     * 否则你每次 synth 都会多生成一套生产环境部署结构。
     */
    const enableProd = this.node.tryGetContext('enableProd') === 'true';

    if (enableProd) {
      const prodStage = new LearningStage(this, 'Prod', {
        stageName: 'prod',
        env: {
          account,
          region,
        },
      });

      pipeline.addStage(prodStage, {
        pre: [new ManualApprovalStep('PromoteToProd')],
      });
    }

    cdk.Tags.of(this).add('Project', 'aws-cdk-typescript-lab');
    cdk.Tags.of(this).add('Environment', 'pipeline');
    cdk.Tags.of(this).add('ManagedBy', 'aws-cdk');
  }
}