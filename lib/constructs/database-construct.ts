import { Duration, RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';

import * as ec2 from 'aws-cdk-lib/aws-ec2';
import * as rds from 'aws-cdk-lib/aws-rds';

export interface DatabaseConstructProps {
  vpc: ec2.IVpc;
  databaseSecurityGroup: ec2.ISecurityGroup;
}

export class DatabaseConstruct extends Construct {
  public readonly database: rds.DatabaseInstance;

  constructor(scope: Construct, id: string, props: DatabaseConstructProps) {
    super(scope, id);

    this.database = new rds.DatabaseInstance(this, 'PostgresDatabase', {
      instanceIdentifier: 'aws-cdk-typescript-lab-postgres',

      engine: rds.DatabaseInstanceEngine.postgres({
        version: rds.PostgresEngineVersion.VER_16,
      }),

      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T4G,
        ec2.InstanceSize.MICRO,
      ),

      vpc: props.vpc,
      vpcSubnets: {
        subnetGroupName: 'private-db',
      },

      securityGroups: [props.databaseSecurityGroup],

      databaseName: 'labdb',
      credentials: rds.Credentials.fromGeneratedSecret('postgres'),

      allocatedStorage: 20,
      maxAllocatedStorage: 100,

      backupRetention: Duration.days(1),
      deletionProtection: false,

      /**
       * 学习环境为了删除方便。
       * 生产环境不要随便 DESTROY。
       */
      removalPolicy: RemovalPolicy.DESTROY,
      deleteAutomatedBackups: true,

      publiclyAccessible: false,
    });
  }
}