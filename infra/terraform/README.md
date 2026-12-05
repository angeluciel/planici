# Planici infrastructure (Terraform)

Everything Planici runs on AWS, as code. Moving to another account means running
this code there (see [MIGRATION.md](MIGRATION.md)) instead of clicking through the console.

```
infra/terraform/
├── backend.hcl.example     # which bucket holds the state (copy to backend.hcl, gitignored)
├── bootstrap/              # creates the state bucket itself (run once per account)
└── prod/                   # network, NAT, load balancer, ECS, ECR, IAM, SES, CDN, dev box, budget
    └── terraform.tfvars.example
```

Requirements: Terraform **1.11 or later**, AWS CLI **2.32 or later**, and an admin identity in the
target account that is not the root user.

## How the state works

Terraform keeps a **state file**: the list of real AWS objects it created, matched to the resource
blocks in the code, with their last known attributes. Every `plan` compares three things: the code,
the state, and what AWS reports now. Lose the state and Terraform no longer knows it owns anything:
the next apply tries to create everything again.

So the state does not live on a laptop. It lives in an S3 bucket in the same account:

| Property | How |
| --- | --- |
| One file per stack | `s3://planici-tfstate-<account>-<region>/bootstrap/terraform.tfstate` and `.../prod/terraform.tfstate` |
| History | Bucket versioning. Every apply writes a new version; old versions are kept 90 days |
| One run at a time | `use_lockfile = true`: Terraform creates `<key>.tflock` next to the state with a conditional write. A second run fails with "Error acquiring the state lock" until the first finishes. No DynamoDB table needed |
| Private | Public access blocked, TLS-only bucket policy, SSE-S3 encryption |
| Right account | Every provider sets `allowed_account_ids`, so a profile for another account (the old one) is refused before anything happens |

What one run does:

```
terraform apply
  1. lock     → create s3://<bucket>/prod/terraform.tfstate.tflock (fails if it exists)
  2. read     ← s3://<bucket>/prod/terraform.tfstate
  3. refresh  ← ask AWS for the current attributes of every tracked object
  4. diff     = code vs state vs AWS → the plan you review
  5. change   → AWS API calls
  6. write    → new version of terraform.tfstate
  7. unlock   → delete the .tflock object
```

The state can contain sensitive attributes, so treat the bucket like a secret store and never commit
`*.tfstate`. This repo keeps real secrets out of the state entirely: the runtime secret value and the
TLS private key are set with the CLI, and Terraform only references them (see [Where values live](#where-values-live)).

## One-time bootstrap (per account)

The backend needs a bucket, and the bucket is created by Terraform. The `bootstrap` stack breaks the
loop: it runs once with a local state, creates the bucket, then moves its own state into that bucket.

```bash
export AWS_PROFILE=planici-new          # your admin profile in the new account
aws sts get-caller-identity             # check the account before anything else

cd infra/terraform/bootstrap
cp terraform.tfvars.example terraform.tfvars   # set aws_account_id

# 1. Temporary local backend (the file is gitignored; it overrides backend "s3").
cat > backend_override.tf <<'EOF'
terraform {
  backend "local" {}
}
EOF

terraform init
terraform apply                          # creates the bucket

# 2. Write the shared backend config, drop the override, move the state into S3.
terraform output -raw backend_hcl > ../backend.hcl
rm backend_override.tf
terraform init -migrate-state -backend-config=../backend.hcl   # answer "yes"
rm -f terraform.tfstate terraform.tfstate.backup

aws s3 ls "s3://$(terraform output -raw state_bucket)/bootstrap/"   # terraform.tfstate is there
```

Keep `backend.hcl` and both `terraform.tfvars` files in your password manager. They are gitignored
because they hold the account ID, IPs and e-mail addresses.

### Credentials

- IAM Identity Center profile (`aws configure sso`): `export AWS_PROFILE=...` and `aws sso login` is enough.
- `aws login` profile (console credentials): if Terraform says it found no valid credentials, export them
  for the shell: `eval "$(aws configure export-credentials --profile planici-new --format env)"`.
- `403 Forbidden` on `HeadObject` during `terraform init`: Terraform did not find your profile and fell
  back to the machine's own role (on the old dev box, the old account's instance role). Run
  `export AWS_PROFILE=<new-account profile>`, check `aws sts get-caller-identity`, then
  `terraform init -backend-config=../backend.hcl` again.

## Day-to-day workflow

```bash
cd infra/terraform/prod
terraform init -backend-config=../backend.hcl   # first time, or after a provider change
terraform fmt -recursive
terraform validate
terraform plan -out=tfplan                      # read it: watch for "must be replaced" and "destroy"
terraform apply tfplan
```

- **Commit `.terraform.lock.hcl`.** It pins provider versions so every run uses the same ones.
  `terraform init -upgrade` moves them forward on purpose.
- **Stuck lock** after a crashed run: `terraform force-unlock <LOCK_ID>`, only when you are sure no
  other run is going.
- **Drift** (someone changed something in the console): the next plan shows it. Either put the change
  in the code or let the apply put AWS back.
- **Never edit the state by hand.** Rename resources with a `moved {}` block, adopt existing objects
  with an `import {}` block, forget objects with `terraform state rm`.

### Restoring an earlier state

```bash
BUCKET=$(cd ../bootstrap && terraform output -raw state_bucket)
aws s3api list-object-versions --bucket "$BUCKET" --prefix prod/terraform.tfstate \
  --query 'Versions[].[VersionId,LastModified]' --output table
aws s3api copy-object --bucket "$BUCKET" --key prod/terraform.tfstate \
  --copy-source "$BUCKET/prod/terraform.tfstate?versionId=<VERSION_ID>"
terraform plan    # shows what differs between that state and AWS
```

## Where values live

| Value | Where | Why |
| --- | --- | --- |
| Account ID, domain, IPs, e-mails | `terraform.tfvars` (gitignored) | Per account, not for a public repo |
| State bucket | `backend.hcl` (gitignored) | Contains the account ID |
| App secrets (`DATABASE_URL`, `JWT_*`, `FIELD_VALUES_KEY`, `OBSERVE_*`) | Secrets Manager value, set with the CLI | Terraform creates the empty secret only, so values never reach the state |
| Cloudflare origin certificate + private key | Imported into ACM with the CLI | Terraform receives the ARN only |
| Everything else | The `.tf` files | |

## Terraform and the CD workflow

Both touch ECS, with a clear split:

- **Terraform** owns the cluster, the service settings and a **baseline task definition** (task size,
  environment variables, secrets, roles). The service ignores `task_definition` changes.
- **CD** (`.github/workflows/cd.yaml`) builds the images, reads the latest revision of the
  `planici-task` family, swaps in the new images, registers a new revision and updates the service.

To change an environment variable or the task size: edit the code, `apply` (this registers a new
revision), then run a deploy (a new release tag, or *Actions → CD → Run workflow* with the current
tag). Keep `image_tag` in `terraform.tfvars` at the current release so the baseline revision never
points at old images.

## Monthly cost (us-east-2, on-demand)

| Item | Estimate (USD) |
| --- | --- |
| Load balancer (hours + low LCU usage) | ~17 |
| Fargate task, 0.5 vCPU / 2 GB, 24/7 | ~21 |
| Public IPv4 addresses (2 load balancer, 1 NAT, 1 dev Elastic IP) | ~15 |
| NAT instance t4g.small + disk | ~13 |
| Dev box m7i-flex.large (~9 h/day) + 120 GB gp3 | ~35 |
| Secrets Manager, logs, ECR, S3, CloudFront | ~1 |
| **Total** | **~100** (≈65 without the dev box) |

The `budget_alert_emails` variable creates a monthly budget (default USD 100) that e-mails at 80%
actual and 100% forecast.
