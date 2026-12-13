provider "aws" {
  region = "ap-south-1"

  default_tags {
    tags = {
      Project   = "k8s-platform-aws"
      Env       = "dev"
      ManagedBy = "terraform"
    }
  }
}

locals {
  name         = "dev"
  cluster_name = "k8s-platform-dev"
}

module "vpc" {
  source = "../../modules/vpc"

  name               = local.name
  cluster_name       = local.cluster_name
  vpc_cidr           = "10.10.0.0/16"
  az_count           = 2
  single_nat_gateway = true
}

module "eks" {
  source = "../../modules/eks"

  name               = local.cluster_name
  kubernetes_version = var.kubernetes_version
  vpc_id             = module.vpc.vpc_id
  subnet_ids         = module.vpc.private_subnet_ids
  api_allowed_cidrs  = var.api_allowed_cidrs
}
