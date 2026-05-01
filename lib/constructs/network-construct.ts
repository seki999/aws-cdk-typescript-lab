import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export class NetworkConstruct extends Construct {
  public readonly vpc: ec2.Vpc;
  public readonly webServerSecurityGroup: ec2.SecurityGroup;
  public readonly lambdaSecurityGroup: ec2.SecurityGroup;
  public readonly databaseSecurityGroup: ec2.SecurityGroup;

  constructor(scope: Construct, id: string) {
    super(scope, id);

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
          name: 'private-app',
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
          cidrMask: 24,
        },
        {
          name: 'private-db',
          subnetType: ec2.SubnetType.PRIVATE_ISOLATED,
          cidrMask: 24,
        },
      ],
    });

    this.webServerSecurityGroup = new ec2.SecurityGroup(
      this,
      'WebServerSecurityGroup',
      {
        vpc: this.vpc,
        securityGroupName: 'aws-cdk-typescript-lab-web-sg',
        description: 'Security group for web server',
        allowAllOutbound: true,
      },
    );

    this.webServerSecurityGroup.addIngressRule(
      ec2.Peer.anyIpv4(),
      ec2.Port.tcp(80),
      'Allow HTTP access from anywhere',
    );

    this.lambdaSecurityGroup = new ec2.SecurityGroup(
      this,
      'LambdaSecurityGroup',
      {
        vpc: this.vpc,
        securityGroupName: 'aws-cdk-typescript-lab-lambda-sg',
        description: 'Security group for Lambda functions',
        allowAllOutbound: true,
      },
    );

    this.databaseSecurityGroup = new ec2.SecurityGroup(
      this,
      'DatabaseSecurityGroup',
      {
        vpc: this.vpc,
        securityGroupName: 'aws-cdk-typescript-lab-db-sg',
        description: 'Security group for RDS database',
        allowAllOutbound: true,
      },
    );

    /**
     * 只允许 Lambda 访问 RDS PostgreSQL 5432。
     * 如果你用 MySQL，就改成 3306。
     */
    this.databaseSecurityGroup.addIngressRule(
      this.lambdaSecurityGroup,
      ec2.Port.tcp(5432),
      'Allow PostgreSQL access from Lambda',
    );

    /**
     * 如果你希望 EC2 也能访问 RDS，可以追加这条。
     */
    this.databaseSecurityGroup.addIngressRule(
      this.webServerSecurityGroup,
      ec2.Port.tcp(5432),
      'Allow PostgreSQL access from web server',
    );
  }
}