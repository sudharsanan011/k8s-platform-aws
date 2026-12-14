# k8s-platform-aws

A production-style Kubernetes platform on AWS (EKS), built with Terraform, GitHub Actions and ArgoCD, and treated like a real customer deployment: least privilege, reproducible, observable and cost-aware.

## Status

| Phase | Scope | State |
| --- | --- | --- |
| 1 | Terraform foundation: remote state, keyless CI auth, budgets, VPC, EKS | Applied and destroyed cleanly (see results below) |
| 2 | App, multi-stage Dockerfiles, probes (on kind) | Next |
| 3 | CI: build, test, Trivy, SBOM, ECR | Planned |
| 4 | ArgoCD app-of-apps | Planned |
| 5 | Observability: Prometheus, Grafana, Loki, SLOs | Planned |
| 6-9 | Scaling, security, chaos and post-mortems, docs | Planned |

## Phase 1 results (measured)

- Full dev stack: 56 resources (19 VPC, 37 EKS)
- `make up`: 12m44s. `make down`: 11m14s. `make leftovers` empty afterwards.
- Verified on the live cluster: 2 nodes Ready, system add-ons Running, and a pod in a private subnet reaching the internet through the NAT gateway.
- Configured but not yet verified live: API allow-list, secrets encryption, IRSA (checked on the next apply).

## Layout

- `infra/bootstrap`: state bucket (S3, native locking), GitHub OIDC role, budget alerts
- `infra/modules/vpc`: multi-AZ VPC, public and private subnets, NAT, S3 endpoint
- `infra/modules/eks`: thin wrapper over terraform-aws-modules/eks with secure defaults
- `infra/envs/dev`: the single environment (see ADR-0002)
- `docs/adr`: architecture decision records

## Decisions

- [ADR-0001: Terraform state and bootstrap](docs/adr/0001-state-and-bootstrap.md)
- [ADR-0002: Single environment by design](docs/adr/0002-single-environment.md)

## Cost control

Everything runs on a fixed credit budget. Build on kind first, use AWS in short sessions, and destroy after each one.

1. `make up` (apply)
2. Work on one thing
3. `make down`, then `make leftovers` and confirm every list is empty
4. Stop the workstation instance

Budget alerts exclude credits, so they track gross usage.
