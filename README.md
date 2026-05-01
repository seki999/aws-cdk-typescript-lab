# Welcome to your CDK TypeScript project

This is a blank project for CDK development with TypeScript.

The `cdk.json` file tells the CDK Toolkit how to execute your app.

## Useful commands

* `npm run build`   compile typescript to js
* `npm run watch`   watch for changes and compile
* `npm run test`    perform the jest unit tests
* `npx cdk deploy`  deploy this stack to your default AWS account/region
* `npx cdk diff`    compare deployed stack with current state
* `npx cdk synth`   emits the synthesized CloudFormation template

# aws-cdk-typescript-lab

AWS CDK + TypeScript 学习用项目。

本项目用于从零学习 AWS CDK 的基础设施即代码（Infrastructure as Code, IaC）开发方式，重点练习：

- CDK App / Stack / Construct 分层设计
- TypeScript 编写 AWS 基础设施代码
- 本地生成 CloudFormation 模板
- VPC / Subnet / EC2 / Lambda / RDS / S3 / CloudFront / Site-to-Site VPN 等资源建模
- CloudWatch / SNS 监控与告警基础
- 后续扩展 CI/CD Pipeline

> 注意：本项目主要用于学习和架构实验，不是完整生产级架构。部分资源如 RDS、VPN、CloudFront、EC2 部署后可能产生费用。

---

## 1. 项目目标

本项目的目标不是简单创建一个 S3 Bucket，而是逐步搭建一个较完整的 AWS CDK TypeScript 实验环境。

当前规划的基础设施包括：

- VPC
- Public Subnet
- Private App Subnet
- Private DB Subnet
- EC2 Web Server
- Lambda Function
- RDS PostgreSQL
- S3 Bucket
- CloudFront Distribution
- Site-to-Site VPN
- Customer Gateway
- Virtual Private Gateway
- CloudWatch Log Group
- CloudWatch Alarm
- SNS Topic
- CI/CD Pipeline（规划中 / 可选）

---

## 2. 当前架构概要

当前 infra 模式下的网络结构大致如下：

```text
Internet
   │
   ├──> CloudFront
   │        │
   │        └──> S3 Bucket
   │
   └──> Internet Gateway
            │
            ▼
VPC: aws-cdk-typescript-lab-vpc
├── Availability Zone A
│   ├── Public Subnet
│   │   └── EC2 Web Server
│   │
│   ├── Private App Subnet
│   │   └── Lambda Function
│   │
│   └── Private DB Subnet
│       └── RDS PostgreSQL
│
├── Availability Zone B
│   ├── Public Subnet
│   ├── Private App Subnet
│   └── Private DB Subnet
│
└── Virtual Private Gateway
        │
        ▼
   Site-to-Site VPN
        │
        ▼
On-Premise Network


## 3. 运行命令

npm run build 

cdk synth -c appMode=infra

#cdk synth -c appMode=infra -c account=123456789012 -c region=ap-northeast-1