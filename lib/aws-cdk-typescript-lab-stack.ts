import * as cdk from 'aws-cdk-lib';
import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from 'aws-cdk-lib/aws-sns';

export class AwsCdkTypescriptLabStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    /**
     * 1. VPC
     *
     * 这里创建一个学习用 VPC。
     *
     * 注意：
     * - natGateways: 0 表示不创建 NAT Gateway，避免将来部署时产生 NAT Gateway 费用。
     * - subnetConfiguration 里定义两个子网类型：
     *   - PUBLIC：公网子网
     *   - PRIVATE_ISOLATED：私有隔离子网，不出公网
     */
    const vpc = new ec2.Vpc(this, 'LabVpc', {
      vpcName: 'aws-cdk-typescript-lab-vpc',
      maxAzs: 2,
      natGateways: 0,
      subnetConfiguration: [
        {
          name: 'public',
          subnetType: ec2.SubnetType.PUBLIC,
          cidrMask: 24,
        },
        {
          name: 'private-isolated',
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
          cidrMask: 24,
        },
      ],
    });

    /**
     * 2. Security Group
     *
     * 这个 SG 给 EC2 使用。
     * 这里暂时不开放 SSH 22 端口，避免安全风险。
     */
    const webServerSg = new ec2.SecurityGroup(this, 'WebServerSecurityGroup', {
      vpc,
      securityGroupName: 'aws-cdk-typescript-lab-web-sg',
      description: 'Security group for CDK TypeScript lab EC2 instance',
      allowAllOutbound: true,
    });

    /**
     * 示例：只开放 HTTP 80。
     *
     * 如果你只是本地 synth，不会真的创建资源。
     * 如果将来 deploy，这条规则会允许外部访问 80 端口。
     */
    webServerSg.addIngressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(80),
      'Allow HTTP access from anywhere',
    );

    /**
     * 3. S3 Bucket
     *
     * 学习用 Bucket。
     *
     * blockPublicAccess: BLOCK_ALL
     * - 禁止公网访问，比较安全。
     *
     * versioned: true
     * - 开启版本控制。
     *
     * removalPolicy / autoDeleteObjects
     * - 学习环境方便删除。
     * - 生产环境不要这么写。
     */
    const labBucket = new s3.Bucket(this, 'LabBucket', {
      bucketName: undefined,
      versioned: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,

      /**
       * 学习用配置：
       * cdk destroy 时删除 Bucket。
       *
       * 生产环境建议改成：
       * removalPolicy: RemovalPolicy.RETAIN
       */
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    /**
     * 4. CloudWatch Log Group
     *
     * 学习日志组。
     * 以后你可以把 Lambda / EC2 / App 的日志输出到这里。
     */
    const appLogGroup = new logs.LogGroup(this, 'AppLogGroup', {
      logGroupName: '/aws-cdk-typescript-lab/app',
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    /**
     * 5. SNS Topic
     *
     * CloudWatch Alarm 可以通知到 SNS。
     * 这里先只创建 Topic，不绑定邮箱。
     */
    const alarmTopic = new sns.Topic(this, 'AlarmTopic', {
      topicName: 'aws-cdk-typescript-lab-alarm-topic',
      displayName: 'AWS CDK TypeScript Lab Alarm Topic',
    });

    /**
     * 6. EC2 Instance
     *
     * 创建一个学习用 EC2。
     *
     * 注意：
     * - 如果只是 cdk synth，不会产生费用。
     * - 如果将来 cdk deploy，会真的创建 EC2，可能产生费用。
     */
    const webServer = new ec2.Instance(this, 'WebServerInstance', {
      vpc,
      instanceName: 'aws-cdk-typescript-lab-web',
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T3,
        ec2.InstanceSize.MICRO,
      ),
      machineImage: ec2.MachineImage.latestAmazonLinux2023(),
      securityGroup: webServerSg,

      /**
       * 为了学习 HTTP 访问，这里放在 public subnet。
       * 更正式的架构通常会把应用放在 private subnet，
       * 前面用 ALB / CloudFront 入口。
       */
      vpcSubnets: {
        subnetType: ec2.SubnetType.PUBLIC,
      },
    });

    /**
     * 7. EC2 User Data
     *
     * EC2 启动时执行的脚本。
     * 这里安装 nginx，并写一个简单页面。
     */
    webServer.addUserData(
      'dnf update -y',
      'dnf install -y nginx',
      'systemctl enable nginx',
      'systemctl start nginx',
      `echo "<h1>Hello from AWS CDK TypeScript Lab</h1>" > /usr/share/nginx/html/index.html`,
      `echo "<p>This EC2 instance was created by AWS CDK.</p>" >> /usr/share/nginx/html/index.html`,
    );

    /**
     * 8. CloudWatch Alarm
     *
     * 监控 EC2 CPU。
     * CPU 超过 80% 时进入 ALARM 状态。
     *
     * 注意：
     * 这里只创建 Alarm。
     * 要让它发 SNS 通知，还可以继续追加 AlarmAction。
     */
    const cpuAlarm = new cloudwatch.Alarm(this, 'WebServerHighCpuAlarm', {
      alarmName: 'aws-cdk-typescript-lab-web-high-cpu',
      metric: new cloudwatch.Metric({
        namespace: 'AWS/EC2',
        metricName: 'CPUUtilization',
        dimensionsMap: {
          InstanceId: webServer.instanceId,
        },
        period: Duration.minutes(5),
        statistic: 'Average',
      }),
      threshold: 80,
      evaluationPeriods: 2,
      datapointsToAlarm: 2,
      comparisonOperator:
        cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
    });

    /**
     * 9. Tags
     *
     * 给整个 Stack 里的资源加标签。
     * 实际工作中很常用，比如区分 project / env / owner。
     */
    cdk.Tags.of(this).add('Project', 'aws-cdk-typescript-lab');
    cdk.Tags.of(this).add('Environment', 'learning');
    cdk.Tags.of(this).add('ManagedBy', 'aws-cdk');

    /**
     * 10. Outputs
     *
     * 部署完成后，CloudFormation 会输出这些值。
     * 即使你现在只 synth，也能在模板中看到这些 Outputs。
     */
    new cdk.CfnOutput(this, 'VpcId', {
      value: vpc.vpcId,
      description: 'The ID of the lab VPC',
    });

    new cdk.CfnOutput(this, 'BucketName', {
      value: labBucket.bucketName,
      description: 'The name of the lab S3 bucket',
    });

    new cdk.CfnOutput(this, 'LogGroupName', {
      value: appLogGroup.logGroupName,
      description: 'The name of the application log group',
    });

    new cdk.CfnOutput(this, 'AlarmTopicArn', {
      value: alarmTopic.topicArn,
      description: 'The ARN of the SNS alarm topic',
    });

    new cdk.CfnOutput(this, 'WebServerInstanceId', {
      value: webServer.instanceId,
      description: 'The EC2 instance ID of the web server',
    });

    new cdk.CfnOutput(this, 'WebServerPublicDnsName', {
      value: webServer.instancePublicDnsName,
      description: 'The public DNS name of the web server',
    });

    /**
     * 这个变量目前没有被进一步使用。
     * 为了避免 lint 报 unused，可以简单引用一下。
     */
    cpuAlarm.node.addMetadata('purpose', 'Learning CloudWatch Alarm with CDK');
  }
}