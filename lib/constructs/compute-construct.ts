import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export interface ComputeConstructProps {
  vpc: ec2.IVpc;
  webServerSecurityGroup: ec2.ISecurityGroup;
}

export class ComputeConstruct extends Construct {
  public readonly webServerInstance: ec2.Instance;

  constructor(scope: Construct, id: string, props: ComputeConstructProps) {
    super(scope, id);

    /**
     * EC2 Instance
     */
    this.webServerInstance = new ec2.Instance(this, 'WebServerInstance', {
      vpc: props.vpc,
      instanceName: 'aws-cdk-typescript-lab-web',
      instanceType: ec2.InstanceType.of(
        ec2.InstanceClass.T3,
        ec2.InstanceSize.MICRO,
      ),
      machineImage: ec2.MachineImage.latestAmazonLinux2023(),
      securityGroup: props.webServerSecurityGroup,
      vpcSubnets: {
        subnetType: ec2.SubnetType.PUBLIC,
      },
    });

    /**
     * User Data
     */
    this.webServerInstance.addUserData(
      'dnf update -y',
      'dnf install -y nginx',
      'systemctl enable nginx',
      'systemctl start nginx',
      'echo "<h1>Hello from AWS CDK TypeScript Lab</h1>" > /usr/share/nginx/html/index.html',
      'echo "<p>This EC2 instance was created by AWS CDK.</p>" >> /usr/share/nginx/html/index.html',
    );
  }
}