import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { NetworkConstruct } from '../constructs/network-construct';
import { StorageConstruct } from '../constructs/storage-construct';
import { ComputeConstruct } from '../constructs/compute-construct';
import { MonitoringConstruct } from '../constructs/monitoring-construct';
import { VpnConstruct } from '../constructs/vpn-construct';
import { LambdaConstruct } from '../constructs/lambda-construct';
import { DatabaseConstruct } from '../constructs/database-construct';
import { CdnConstruct } from '../constructs/cdn-construct';

export class LearningInfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    const network = new NetworkConstruct(this, 'NetworkConstruct');

    const storage = new StorageConstruct(this, 'StorageConstruct');

    const compute = new ComputeConstruct(this, 'ComputeConstruct', {
      vpc: network.vpc,
      webServerSecurityGroup: network.webServerSecurityGroup,
    });

    const lambdaConstruct = new LambdaConstruct(this, 'LambdaConstruct', {
      vpc: network.vpc,
      lambdaSecurityGroup: network.lambdaSecurityGroup,
    });

    const database = new DatabaseConstruct(this, 'DatabaseConstruct', {
      vpc: network.vpc,
      databaseSecurityGroup: network.databaseSecurityGroup,
    });

    const cdn = new CdnConstruct(this, 'CdnConstruct', {
      bucket: storage.labBucket,
    });

    const monitoring = new MonitoringConstruct(this, 'MonitoringConstruct', {
      webServerInstance: compute.webServerInstance,
    });

    /**
     * Site-to-Site VPN
     *
     * 注意：
     * 这里先用示例值。
     * 真实 deploy 前必须改成你的 on-premise VPN 设备公网 IP 和真实内部网段。
     */
    const enableVpn = this.node.tryGetContext('enableVpn') === 'true';

    if (enableVpn) {
      new VpnConstruct(this, 'VpnConstruct', {
        vpc: network.vpc,
        customerGatewayIp: '203.0.113.10',
        customerGatewayAsn: 65000,
        onPremiseCidr: '192.168.10.0/24',
      });
    }

    cdk.Tags.of(this).add('Project', 'aws-cdk-typescript-lab');
    cdk.Tags.of(this).add('Environment', 'learning');
    cdk.Tags.of(this).add('ManagedBy', 'aws-cdk');

    new cdk.CfnOutput(this, 'VpcId', {
      value: network.vpc.vpcId,
      description: 'The ID of the lab VPC',
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: storage.labBucket.bucketName,
      description: 'The name of the lab S3 bucket',
    });

    new cdk.CfnOutput(this, 'CloudFrontDomainName', {
      value: cdn.distribution.distributionDomainName,
      description: 'The CloudFront distribution domain name',
    });

    new cdk.CfnOutput(this, 'WebServerInstanceId', {
      value: compute.webServerInstance.instanceId,
      description: 'The EC2 instance ID of the web server',
    });

    new cdk.CfnOutput(this, 'LambdaFunctionName', {
      value: lambdaConstruct.helloFunction.functionName,
      description: 'The name of the Lambda function',
    });

    new cdk.CfnOutput(this, 'DatabaseEndpoint', {
      value: database.database.dbInstanceEndpointAddress,
      description: 'The RDS database endpoint address',
    });

    new cdk.CfnOutput(this, 'AppLogGroupName', {
      value: monitoring.appLogGroup.logGroupName,
      description: 'The name of the application log group',
    });

    new cdk.CfnOutput(this, 'AlarmTopicArn', {
      value: monitoring.alarmTopic.topicArn,
      description: 'The ARN of the SNS alarm topic',
    });
  }
}