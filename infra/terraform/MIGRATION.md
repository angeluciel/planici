# Moving Planici to a new AWS account

From the old account (Free plan, credits almost gone) to a new account on the **Paid plan**, same
region (`us-east-2`). The database is on Neon and does not move. Cloudflare keeps the DNS.

> **Deadline.** On 2026-12-04 the old account had USD 6.37 of credits left and spent about USD 4/day.
> When the credits run out (estimated 2026-12-05/06), AWS suspends the account and the site goes down.
> Phase 0 must be done before that. If the cutover (Phase 10) cannot happen in time, either accept
> the downtime or upgrade the old account to Paid for a few days (Billing → Account plan → Upgrade;
> about USD 4/day, the remaining credits go to the bill).

Set these once in your shell; every command below uses them.

```bash
export DOMAIN=example.com          # the production domain
export OLD=planici-old             # CLI profile for the old account
export NEW=planici-new             # CLI profile for the new account
export AWS_REGION=us-east-2
```

Old account facts used below: secret `planici/production/runtime`, image bucket `planici-imgs-prod`,
dev box `i-0ea5059970e66b773`, cluster `planici-1`, service `planici-service`.

## What stays the same and what changes

| Same | Changes |
| --- | --- |
| Domain, Cloudflare, Neon database, Google OAuth client | AWS account ID |
| Region, VPC layout and CIDRs | Load balancer DNS name (Cloudflare record target) |
| Names: `planici-1`, `planici-service`, `planici-task`, ECR repositories (CD workflow needs no edit) | NAT outbound IP, dev box Elastic IP |
| Secret name and keys | SES DKIM records (3 new CNAMEs) |
| Release tags and images (rebuilt from the same tag) | `AWS_DEPLOY_ROLE_ARN` GitHub secret |
| | CloudFront hostname and image bucket name |
| | Task size: 2 vCPU / 4 GB → 0.5 vCPU / 2 GB (owner decision) |

## Phase 0: save what only the old account has (do first)

Sign the CLI in to the old account: `aws login --profile $OLD` (IAM user preferred over root).

1. **Runtime secret.** `FIELD_VALUES_KEY` encrypts the custom field values stored in Neon. Without it
   that data can never be read again. Save the whole JSON in your password manager and keep a
   temporary local copy for Phase 5:

   ```bash
   (umask 077; aws secretsmanager get-secret-value --profile $OLD \
     --secret-id planici/production/runtime --query SecretString --output text \
     > ~/planici-runtime.json)
   ```

2. **Static images** (7 small files used in e-mails):

   ```bash
   aws s3 sync s3://planici-imgs-prod ~/planici-imgs-backup --profile $OLD
   ```

3. **Dev box disk.** Create an image (the instance reboots once):

   ```bash
   aws ec2 create-image --profile $OLD --instance-id i-0ea5059970e66b773 \
     --name planici-dev-migration --description "planici-dev before the account move"
   aws ec2 wait image-available --profile $OLD --image-ids <AMI_ID>
   ```

4. **Origin certificate.** ACM never returns the private key of an imported certificate. If you do
   not have the original `.pem` files, create a new one in Cloudflare: *SSL/TLS → Origin Server →
   Create Certificate* (ECC, hostnames `*.<domain>` and `<domain>`). Save the certificate and key
   outside the repository.

Optional, to stretch the credits: stop the dev box when you are not using it
(`aws ec2 stop-instances --profile $OLD --instance-ids i-0ea5059970e66b773`).

## Phase 1: create the new account

1. Sign up for a new AWS account and choose the **Paid plan**. Each account needs its own root e-mail.
2. Turn on MFA for the root user. Do not use root after this phase.
3. Create an admin identity, either:
   - **IAM Identity Center** (recommended): enable it (this creates an AWS Organization with the new
     account as management account), create a user, a permission set with `AdministratorAccess`,
     assign both to the account, then `aws configure sso --profile $NEW`; or
   - an **IAM user** with console access, MFA and `AdministratorAccess`, then `aws login --profile $NEW`.
4. Check: `aws sts get-caller-identity --profile $NEW` and note the 12-digit account ID.

## Phase 2: state backend

Follow [README → One-time bootstrap](README.md#one-time-bootstrap-per-account). At the end
`infra/terraform/backend.hcl` exists and the bucket holds `bootstrap/terraform.tfstate`.

## Phase 3: inputs for the prod stack

1. **Import the origin certificate** into the new account:

   ```bash
   aws acm import-certificate --profile $NEW \
     --certificate fileb://origin-cert.pem --private-key fileb://origin-key.pem
   ```

2. **Give the dev box image to the new account and copy it**, so it no longer depends on the old one:

   ```bash
   NEW_ID=<new account ID>; AMI=<AMI_ID from Phase 0>
   SNAP=$(aws ec2 describe-images --profile $OLD --image-ids $AMI \
     --query 'Images[0].BlockDeviceMappings[0].Ebs.SnapshotId' --output text)
   aws ec2 modify-image-attribute --profile $OLD --image-id $AMI \
     --launch-permission "Add=[{UserId=$NEW_ID}]"
   aws ec2 modify-snapshot-attribute --profile $OLD --snapshot-id $SNAP \
     --attribute createVolumePermission --operation-type add --user-ids $NEW_ID

   aws ec2 copy-image --profile $NEW --source-region $AWS_REGION --source-image-id $AMI \
     --name planici-dev-migrated --encrypted
   aws ec2 wait image-available --profile $NEW --image-ids <NEW_AMI_ID>
   ```

3. **Fill `prod/terraform.tfvars`** from the example: account ID, domain, repository, certificate ARN,
   `image_tag` = current release, `service_desired_count = 0`, `dev_ami_id` = the copied AMI,
   `admin_cidrs`, `google_client_id`, `budget_alert_emails`.

## Phase 4: create the infrastructure (no tasks yet)

```bash
cd infra/terraform/prod
terraform init -backend-config=../backend.hcl
terraform plan -out=tfplan
terraform apply tfplan
terraform output
```

If you set `cdn_domain`, run `terraform apply -target='aws_acm_certificate.cdn[0]'` first, create the
CNAME from `terraform output cdn_certificate_validation_records` in Cloudflare (DNS only), then run the
full apply. It waits until the certificate is validated.

## Phase 5: runtime secret

```bash
aws secretsmanager put-secret-value --profile $NEW \
  --secret-id planici/production/runtime --secret-string file://$HOME/planici-runtime.json
shred -u ~/planici-runtime.json
```

The JSON must contain every key in `terraform output runtime_secret_keys`.

## Phase 6: e-mail (start early, AWS review takes up to a day)

1. In Cloudflare, create the three CNAMEs from `terraform output ses_dkim_records` with
   **Proxy status: DNS only**. Keep the old account's DKIM records until Phase 12.
2. Wait for `SUCCESS`:
   `aws sesv2 get-email-identity --profile $NEW --email-identity $DOMAIN --query DkimAttributes.Status`
3. Ask to leave the SES sandbox:

   ```bash
   aws sesv2 put-account-details --profile $NEW --production-access-enabled \
     --mail-type TRANSACTIONAL --website-url "https://$DOMAIN" --contact-language EN \
     --use-case-description "Transactional e-mail for Planici, a scheduling app: sign-up verification codes and password reset links, sent only to users who created an account. No marketing. Bounces and complaints are monitored."
   ```

Until AWS approves, SES only delivers to verified addresses (add yours to `ses_email_identities` to
test). Sign-up and password-reset e-mails to real users fail in the meantime, so prefer cutting over
after approval.

## Phase 7: first deploy through CD

1. GitHub → *Settings → Environments → production* → secret `AWS_DEPLOY_ROLE_ARN` =
   `terraform output -raw deploy_role_arn`.
2. *Actions → CD → Run workflow* from `main` with the current release tag. The new ECR is empty, so CD
   builds and pushes both images, registers a revision and updates the service (still 0 tasks).
3. Check: `aws ecr list-images --profile $NEW --repository-name joaoizidoro/planici-api`.

## Phase 8: start the service and test it before DNS moves

1. In `terraform.tfvars`: `service_desired_count = 1` and `alb_test_cidrs = ["<your IP>/32"]`. Apply.
2. `aws ecs wait services-stable --profile $NEW --cluster planici-1 --services planici-service`
3. Call the new load balancer directly while the domain still points at the old one (`-k` because the
   origin certificate is trusted by Cloudflare only):

   ```bash
   ALB_IP=$(dig +short "$(terraform output -raw alb_dns_name)" | head -1)
   curl -sk --resolve "$DOMAIN:443:$ALB_IP" "https://$DOMAIN/api/health"
   ```

4. Logs: `aws logs tail /ecs/planici --follow --profile $NEW`.
5. If the Neon project restricts client IPs, allow `terraform output -raw nat_public_ip`.

## Phase 9: static images

```bash
aws s3 sync ~/planici-imgs-backup "s3://$(terraform output -raw cdn_bucket)" --profile $NEW
curl -sI "https://$(terraform output -raw cdn_domain_name)/planici-logo.png" | head -1   # HTTP/2 200
```

The e-mail templates point at the old CloudFront hostname. Once the old account is gone, the logos in
e-mails break until the templates use the new hostname (code change and release). Setting
`cdn_domain` (for example `cdn.<domain>`) gives a hostname that never changes again.

## Phase 10: cutover

1. Cloudflare → DNS → the domain's record (CNAME, proxied) → target = `terraform output -raw alb_dns_name`.
   Proxied records switch within seconds.
2. Check `https://$DOMAIN/api/health`, sign in, request a password reset e-mail.
3. Watch the logs for 30 minutes.
4. **Rollback**: point the record back at the old load balancer. Only possible while the old account is up.
5. Empty `alb_test_cidrs` and apply.

## Phase 11: dev box

- Shell: `aws ssm start-session --profile $NEW --target "$(terraform output -raw dev_instance_id)"`
- New Elastic IP: `terraform output -raw dev_public_ip`. Update anything that pointed at the old IP
  (DNS records, SSH config, `known_hosts`).
- Inside the box, replace references to the old account (AWS profiles, ECR registry host).

## Phase 12: close the old account

After a few stable days:

1. Delete the old account's DKIM CNAMEs in Cloudflare.
2. Confirm nothing is left behind: secret saved, images synced, dev AMI copied.
3. Close the old account (*Account → Close account*), or let the Free plan expire: AWS suspends it and
   deletes it 90 days later.
4. Delete local copies of the origin certificate key.

## Differences from the old account

Intentional changes; everything else matches what was running.

- Task size 0.5 vCPU / 2 GB (was 2 vCPU / 4 GB; 7-day use was CPU ≤ 19%, memory ~1.1 GB).
- The ECS security group only accepts port 3000 from the load balancer. The old one also opened
  8080, 3000-3002, 8000 and 5173-5175 to the dev box's security group, where nothing listens.
- Security groups and subnets no longer carry `dev` in their names (production used them).
- The SES send policy covers the identity in `us-east-2` only (the old one also listed `us-east-1`,
  where no identity exists).
- Root volumes are encrypted. The image bucket has a new name (bucket names are global).
- Session Manager comes from Default Host Management only, without the Quick Setup stacks.
- Left behind on purpose: RDS snapshot `database-1-snapshot`, AWS Backup plan (no resources
  selected), Lambda tutorial and RDS monitoring roles, the console IAM user, the zero-spend budget
  (replaced by the monthly budget).
