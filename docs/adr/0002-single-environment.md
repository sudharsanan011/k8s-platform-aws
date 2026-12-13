# ADR-0002: Single environment by design

Status: Accepted
Date: 2026-12-14

## Context
The project runs on a fixed credit budget. A second always-available environment would double NAT, EKS and node costs for little extra learning value.

## Decision
Run one environment (`dev`). Modules take their differences as inputs (`az_count`, `single_nat_gateway`, instance types), so a second environment is a new folder under `infra/envs/` with its own state key. ArgoCD later demonstrates promotion with separate namespaces on the one cluster.

## Consequences
We save roughly half of the projected spend and finish sooner. We give up proof of real isolation: separate accounts and state per environment are the production boundary, and this repo only shows that the modules are ready for it.
