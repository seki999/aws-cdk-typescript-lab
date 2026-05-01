import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as logs from 'aws-cdk-lib/aws-logs';

export interface LambdaConstructProps {
  vpc: ec2.IVpc;
  lambdaSecurityGroup: ec2.ISecurityGroup;
}

export class LambdaConstruct extends Construct {
  public readonly helloFunction: lambda.Function;

  constructor(scope: Construct, id: string, props: LambdaConstructProps) {
    super(scope, id);

    this.helloFunction = new lambda.Function(this, 'HelloFunction', {
      functionName: 'aws-cdk-typescript-lab-hello-function',
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      timeout: Duration.seconds(10),

      /**
       * 学习用：直接 inline code。
       * 以后正式项目建议改成 lambda.Code.fromAsset('lambda/hello')
       */
      code: lambda.Code.fromInline(`
        exports.handler = async function(event) {
          console.log("event:", JSON.stringify(event));
          return {
            statusCode: 200,
            body: JSON.stringify({
              message: "Hello from Lambda created by AWS CDK"
            })
          };
        };
      `),

      /**
       * 放到 private-app isolated subnet。
       * 注意：放进 VPC 后，如果没有 NAT/VPC Endpoint，
       * Lambda 不能直接访问公网。
       */
      vpc: props.vpc,
      vpcSubnets: {
        subnetGroupName: 'private-app',
      },
      securityGroups: [props.lambdaSecurityGroup],

      logRetention: logs.RetentionDays.ONE_WEEK,
    });

    this.helloFunction.applyRemovalPolicy(RemovalPolicy.DESTROY);
  }
}