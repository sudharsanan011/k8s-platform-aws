# Recipes start with ">" instead of a tab, so copy-paste cannot break them.
.RECIPEPREFIX := >
.PHONY: init plan up down leftovers

BUCKET  ?= k8s-platform-tfstate-050135372599
KVER    ?= 1.37
REGION  ?= ap-south-1
ENV_DIR := infra/envs/dev
MYIP    := $(shell TOKEN=$$(curl -sX PUT http://169.254.169.254/latest/api/token -H "X-aws-ec2-metadata-token-ttl-seconds: 60"); curl -s -H "X-aws-ec2-metadata-token: $$TOKEN" http://169.254.169.254/latest/meta-data/public-ipv4)
VARS    := -var kubernetes_version=$(KVER) -var 'api_allowed_cidrs=["$(MYIP)/32"]'

init:
> terraform -chdir=$(ENV_DIR) init -backend-config="bucket=$(BUCKET)"

plan: init
> terraform -chdir=$(ENV_DIR) plan $(VARS)

up: init
> terraform -chdir=$(ENV_DIR) apply $(VARS)

down: init
> terraform -chdir=$(ENV_DIR) destroy $(VARS)

# Run after "make down": every list below should be empty.
leftovers:
> @echo "EKS clusters:";  aws eks list-clusters --region $(REGION) --query 'clusters' --output text
> @echo "NAT gateways:";  aws ec2 describe-nat-gateways --region $(REGION) --filter Name=state,Values=pending,available --query 'NatGateways[].NatGatewayId' --output text
> @echo "Elastic IPs:";   aws ec2 describe-addresses --region $(REGION) --query 'Addresses[].PublicIp' --output text
> @echo "Unattached EBS:"; aws ec2 describe-volumes --region $(REGION) --filters Name=status,Values=available --query 'Volumes[].VolumeId' --output text
> @echo "Load balancers:"; aws elbv2 describe-load-balancers --region $(REGION) --query 'LoadBalancers[].LoadBalancerName' --output text
