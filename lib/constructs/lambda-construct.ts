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

    const functionName = 'aws-cdk-typescript-lab-hello-function';

    const helloFunctionLogGroup = new logs.LogGroup(
      this,
      'HelloFunctionLogGroup',
      {
        logGroupName: `/aws/lambda/${functionName}`,
        retention: logs.RetentionDays.ONE_WEEK,
        removalPolicy: RemovalPolicy.DESTROY,
      },
    );

    this.helloFunction = new lambda.Function(this, 'HelloFunction', {
      functionName,
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      timeout: Duration.seconds(10),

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

      vpc: props.vpc,
      vpcSubnets: {
        subnetGroupName: 'private-app',
      },
      securityGroups: [props.lambdaSecurityGroup],

      logGroup: helloFunctionLogGroup,
    });
  }
}