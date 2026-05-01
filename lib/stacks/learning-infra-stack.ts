import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';

import { NetworkConstruct } from '../constructs/network-construct';
import { StorageConstruct } from '../constructs/storage-construct';
import { ComputeConstruct } from '../constructs/compute-construct';
import { MonitoringConstruct } from '../constructs/monitoring-construct';

export class LearningInfraStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    /**
     * 1. Network Construct
     * 创建 VPC、Subnet、Security Group
     */
    const network = new NetworkConstruct(this, 'NetworkConstruct');

    /**
     * 2. Storage Construct
     * 创建 S3 Bucket
     */
    const storage = new StorageConstruct(this, 'StorageConstruct');

    /**
     * 3. Compute Construct
     * 创建 EC2，并使用 NetworkConstruct 里的 VPC / Security Group
     */
    const compute = new ComputeConstruct(this, 'ComputeConstruct', {
      vpc: network.vpc,
      webServerSecurityGroup: network.webServerSecurityGroup,
    });

    /**
     * 4. Monitoring Construct
     * 创建 LogGroup、SNS Topic、CloudWatch Alarm
     */
    const monitoring = new MonitoringConstruct(this, 'MonitoringConstruct', {
      webServerInstance: compute.webServerInstance,
    });

    /**
     * 5. Tags
     */
    cdk.Tags.of(this).add('Project', 'aws-cdk-typescript-lab');
    cdk.Tags.of(this).add('Environment', 'learning');
    cdk.Tags.of(this).add('ManagedBy', 'aws-cdk');

    /**
     * 6. Outputs
     */
    new cdk.CfnOutput(this, 'VpcId', {
      value: network.vpc.vpcId,
      description: 'The ID of the lab VPC',
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: storage.labBucket.bucketName,
      description: 'The name of the lab S3 bucket',
    });

    new cdk.CfnOutput(this, 'WebServerInstanceId', {
      value: compute.webServerInstance.instanceId,
      description: 'The EC2 instance ID of the web server',
    });

    new cdk.CfnOutput(this, 'WebServerPublicDnsName', {
      value: compute.webServerInstance.instancePublicDnsName,
      description: 'The public DNS name of the web server',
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