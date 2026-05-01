import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export class NetworkConstruct extends Construct {
  public readonly vpc: ec2.Vpc;
  public readonly webServerSecurityGroup: ec2.SecurityGroup;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    /**
     * VPC
     *
     * natGateways: 0
     * 学习阶段避免创建 NAT Gateway，减少费用风险。
     */
    this.vpc = new ec2.Vpc(this, 'LabVpc', {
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
     * Security Group
     */
    this.webServerSecurityGroup = new ec2.SecurityGroup(
      this,
      'WebServerSecurityGroup',
      {
        vpc: this.vpc,
        securityGroupName: 'aws-cdk-typescript-lab-web-sg',
        description: 'Security group for CDK TypeScript lab EC2 instance',
        allowAllOutbound: true,
      },
    );

    /**
     * Inbound Rule
     *
     * 允许 HTTP 访问。
     */
    this.webServerSecurityGroup.addIngressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(80),
      'Allow HTTP access from anywhere',
    );
  }
}