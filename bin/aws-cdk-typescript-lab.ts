#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { LearningInfraStack } from '../lib/stacks/learning-infra-stack';

const app = new cdk.App();

new LearningInfraStack(app, 'LearningInfraStack', {
  description: 'AWS CDK TypeScript learning infrastructure stack',
});