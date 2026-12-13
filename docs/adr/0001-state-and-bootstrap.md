# ADR-0001: Terraform state and bootstrap

Status: Accepted
Date: 2026-12-13

## Context
Terraform needs state that is remote, locked and versioned, and CI needs AWS access. Local state is lost with the machine and cannot be shared or locked, and stored access keys never expire and leak easily.

## Decision
1. **State backend: S3 with native locking (`use_lockfile`).** Locking is a conditional write in the same bucket, so there is no DynamoDB table to run, pay for or secure, and DynamoDB locking is being phased out.
2. **Bootstrap order: local state first, then migrated into its own bucket.** The bucket must exist before it can hold state, so the first apply is local and `terraform init -migrate-state` then moves it in, which puts the bootstrap stack under the same protection as everything else.
3. **CI authentication: GitHub OIDC with a repo-scoped trust and a read-only role.** GitHub's short-lived token is exchanged for temporary AWS credentials, so no keys are stored, and the `sub` condition limits the role to this repo's `main` branch and pull requests, where it can only run `plan`.

## Consequences
We gain versioned, encrypted, locked state with no static secrets and fewer moving parts. We pay with a bootstrap stack that is a special case (migrated once, bucket name passed at init), a Terraform 1.10+ requirement, and manual applies until a scoped apply role exists.
