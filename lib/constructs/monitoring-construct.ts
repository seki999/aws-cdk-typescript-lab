import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as logs from 'aws-cdk-lib/aws-logs';
import * as cloudwatch from 'aws-cdk-lib/aws-cloudwatch';
import * as sns from 'aws-cdk-lib/aws-sns';

export interface MonitoringConstructProps {
  webServerInstance: ec2.Instance;
}

export class MonitoringConstruct extends Construct {
  public readonly appLogGroup: logs.LogGroup;
  public readonly alarmTopic: sns.Topic;
  public readonly cpuAlarm: cloudwatch.Alarm;

  constructor(scope: Construct, id: string, props: MonitoringConstructProps) {
    super(scope, id);

    /**
     * CloudWatch Log Group
     */
    this.appLogGroup = new logs.LogGroup(this, 'AppLogGroup', {
      logGroupName: '/aws-cdk-typescript-lab/app',
      retention: logs.RetentionDays.ONE_WEEK,
      removalPolicy: RemovalPolicy.DESTROY,
    });

    /**
     * SNS Topic
     */
    this.alarmTopic = new sns.Topic(this, 'AlarmTopic', {
      topicName: 'aws-cdk-typescript-lab-alarm-topic',
      displayName: 'AWS CDK TypeScript Lab Alarm Topic',
    });

    /**
     * CloudWatch Alarm
     */
    this.cpuAlarm = new cloudwatch.Alarm(this, 'WebServerHighCpuAlarm', {
      alarmName: 'aws-cdk-typescript-lab-web-high-cpu',
      metric: new cloudwatch.Metric({
        namespace: 'AWS/EC2',
        metricName: 'CPUUtilization',
        statistic: 'Average',
        period: Duration.minutes(5),
        dimensionsMap: {
          InstanceId: props.webServerInstance.instanceId,
        },
      }),
      threshold: 80,
      evaluationPeriods: 2,
      datapointsToAlarm: 2,
      comparisonOperator:
        cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
    });
  }
}