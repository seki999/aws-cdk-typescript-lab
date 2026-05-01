import { Construct } from 'constructs';
import * as ec2 from 'aws-cdk-lib/aws-ec2';

export interface VpnConstructProps {
  vpc: ec2.Vpc;

  /**
   * On-premise VPN 设备的公网 IP。
   * 示例：203.0.113.10
   */
  customerGatewayIp: string;

  /**
   * On-premise 侧 BGP ASN。
   * 静态路由场景也要给 Customer Gateway 设置一个 ASN。
   * 示例：65000
   */
  customerGatewayAsn: number;

  /**
   * On-premise 内部网段。
   * 示例：192.168.10.0/24
   */
  onPremiseCidr: string;
}

export class VpnConstruct extends Construct {
  public readonly customerGateway: ec2.CfnCustomerGateway;
  public readonly vpnGateway: ec2.CfnVPNGateway;
  public readonly vpnConnection: ec2.CfnVPNConnection;

  constructor(scope: Construct, id: string, props: VpnConstructProps) {
    super(scope, id);

    /**
     * 1. Customer Gateway
     * 代表 on-premise 侧的 VPN 设备。
     */
    this.customerGateway = new ec2.CfnCustomerGateway(
      this,
      'CustomerGateway',
      {
        type: 'ipsec.1',
        ipAddress: props.customerGatewayIp,
        bgpAsn: props.customerGatewayAsn,
        tags: [
          {
            key: 'Name',
            value: 'aws-cdk-typescript-lab-cgw',
          },
        ],
      },
    );

    /**
     * 2. Virtual Private Gateway
     * AWS VPC 侧的 VPN Gateway。
     */
    this.vpnGateway = new ec2.CfnVPNGateway(this, 'VpnGateway', {
      type: 'ipsec.1',
      tags: [
        {
          key: 'Name',
          value: 'aws-cdk-typescript-lab-vgw',
        },
      ],
    });

    /**
     * 3. Attach VGW to VPC
     */
    const attachment = new ec2.CfnVPCGatewayAttachment(
      this,
      'VpcGatewayAttachment',
      {
        vpcId: props.vpc.vpcId,
        vpnGatewayId: this.vpnGateway.ref,
      },
    );

    /**
     * 4. Site-to-Site VPN Connection
     *
     * staticRoutesOnly: true
     * 这里先做静态路由，学习起来更直观。
     */
    this.vpnConnection = new ec2.CfnVPNConnection(this, 'VpnConnection', {
      type: 'ipsec.1',
      customerGatewayId: this.customerGateway.ref,
      vpnGatewayId: this.vpnGateway.ref,
      staticRoutesOnly: true,
      tags: [
        {
          key: 'Name',
          value: 'aws-cdk-typescript-lab-vpn',
        },
      ],
    });

    this.vpnConnection.addDependency(attachment);

    /**
     * 5. VPN 静态路由
     * 告诉 VPN：on-premise 网段在这条 VPN 后面。
     */
    new ec2.CfnVPNConnectionRoute(this, 'OnPremiseRoute', {
      vpnConnectionId: this.vpnConnection.ref,
      destinationCidrBlock: props.onPremiseCidr,
    });

    /**
     * 6. 向 VPC Route Table 传播 VGW 路由
     *
     * 这里对 private-app 和 private-db 子网的 route table 开启路由传播。
     * 这样 private subnet 里的资源可以知道去 on-premise CIDR 要走 VGW。
     */
    const privateSubnets = props.vpc.selectSubnets({
      subnetGroupName: 'private-app',
    }).subnets;

    const dbSubnets = props.vpc.selectSubnets({
      subnetGroupName: 'private-db',
    }).subnets;

    [...privateSubnets, ...dbSubnets].forEach((subnet, index) => {
      const routeTableId = subnet.routeTable.routeTableId;

      const propagation = new ec2.CfnVPNGatewayRoutePropagation(
        this,
        `VpnRoutePropagation${index}`,
        {
          vpnGatewayId: this.vpnGateway.ref,
          routeTableIds: [routeTableId],
        },
      );

      propagation.addDependency(attachment);
    });
  }
}