import { RemovalPolicy } from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as s3 from 'aws-cdk-lib/aws-s3';

export class StorageConstruct extends Construct {
  public readonly labBucket: s3.Bucket;

  constructor(scope: Construct, id: string) {
    super(scope, id);

    /**
     * S3 Bucket
     *
     * 学习环境：
     * removalPolicy: DESTROY
     * autoDeleteObjects: true
     *
     * 生产环境不要随便这么写。
     */
    this.labBucket = new s3.Bucket(this, 'LabBucket', {
      versioned: true,
      encryption: s3.BucketEncryption.S3_MANAGED,
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });
  }
}