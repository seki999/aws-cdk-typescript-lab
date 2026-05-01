import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { LearningInfraStack } from '../stacks/learning-infra-stack';

export interface LearningStageProps extends cdk.StageProps {
  stageName: string;
}

export class LearningStage extends cdk.Stage {
  constructor(scope: Construct, id: string, props: LearningStageProps) {
    super(scope, id, props);

    new LearningInfraStack(this, 'LearningInfraStack', {
      description: `AWS CDK TypeScript Lab infrastructure stack for ${props.stageName}`,
    });
  }
}