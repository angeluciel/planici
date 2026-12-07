# ---------------------------------------------------------------------------
# Account and naming
# ---------------------------------------------------------------------------

variable "aws_account_id" {
  description = "Target AWS account. The provider refuses to run against any other account."
  type        = string

  validation {
    condition     = can(regex("^[0-9]{12}$", var.aws_account_id))
    error_message = "aws_account_id must be a 12-digit AWS account ID."
  }
}

variable "region" {
  description = "Region for everything except CloudFront certificates (always us-east-1)."
  type        = string
  default     = "us-east-2"
}

variable "name" {
  description = "Prefix for resource names."
  type        = string
  default     = "planici"
}

variable "domain" {
  description = "Public domain served through Cloudflare (for example example.com). Used for the app URL and the SES identity."
  type        = string
}

# ---------------------------------------------------------------------------
# GitHub Actions deploy (OIDC)
# ---------------------------------------------------------------------------

variable "github_repository" {
  description = "Repository allowed to deploy, as owner/name."
  type        = string
}

variable "github_environment" {
  description = "GitHub environment the deploy job runs in."
  type        = string
  default     = "production"
}

variable "github_deploy_refs" {
  description = "Git refs allowed to assume the deploy role."
  type        = list(string)
  default     = ["refs/heads/main", "refs/tags/v*"]
}

# ---------------------------------------------------------------------------
# Network
# ---------------------------------------------------------------------------

variable "vpc_cidr" {
  description = "VPC address range."
  type        = string
  default     = "10.0.0.0/16"
}

variable "subnet_cidrs" {
  description = <<-EOT
    Two CIDRs per tier, one per availability zone (a, b).
    edge: public (load balancer, NAT instance, dev box).
    app: private, internet through the NAT instance (ECS tasks).
    db, mgmt: private, no internet route (reserved).
  EOT
  type        = map(list(string))
  default = {
    edge = ["10.0.0.0/24", "10.0.1.0/24"]
    app  = ["10.0.20.0/24", "10.0.21.0/24"]
    db   = ["10.0.30.0/24", "10.0.32.0/24"]
    mgmt = ["10.0.100.0/24", "10.0.110.0/24"]
  }

  validation {
    condition     = alltrue([for cidrs in values(var.subnet_cidrs) : length(cidrs) == 2]) && contains(keys(var.subnet_cidrs), "edge") && contains(keys(var.subnet_cidrs), "app")
    error_message = "Each tier needs exactly two CIDRs, and the edge and app tiers are required."
  }
}

variable "nat_instance_type" {
  description = "Instance type of the fck-nat NAT instance (ARM)."
  type        = string
  default     = "t4g.small"
}

# ---------------------------------------------------------------------------
# Load balancer
# ---------------------------------------------------------------------------

variable "origin_certificate_arn" {
  description = "ACM certificate in var.region for the HTTPS listener: the Cloudflare Origin CA certificate, imported outside Terraform so its private key never enters the state."
  type        = string

  validation {
    condition     = can(regex("^arn:aws:acm:[a-z0-9-]+:[0-9]{12}:certificate/[0-9a-f-]+$", var.origin_certificate_arn))
    error_message = "origin_certificate_arn must be the ACM certificate ARN printed by aws acm import-certificate."
  }
}

variable "alb_ssl_policy" {
  description = "TLS policy of the HTTPS listener."
  type        = string
  default     = "ELBSecurityPolicy-TLS13-1-2-Res-PQ-2025-09"
}

variable "cloudflare_ipv4_cidrs" {
  description = "Cloudflare IPv4 ranges (https://www.cloudflare.com/ips-v4). Only these reach the load balancer."
  type        = list(string)
  default = [
    "173.245.48.0/20",
    "103.21.244.0/22",
    "103.22.200.0/22",
    "103.31.4.0/22",
    "141.101.64.0/18",
    "108.162.192.0/18",
    "190.93.240.0/20",
    "188.114.96.0/20",
    "197.234.240.0/22",
    "198.41.128.0/17",
    "162.158.0.0/15",
    "104.16.0.0/13",
    "104.24.0.0/14",
    "172.64.0.0/13",
    "131.0.72.0/22",
  ]
}

variable "alb_test_cidrs" {
  description = "Extra CIDRs allowed to reach the load balancer directly, for example your IP while testing before the DNS cutover. Keep empty otherwise."
  type        = list(string)
  default     = []
}

# ---------------------------------------------------------------------------
# Application (ECS)
# ---------------------------------------------------------------------------

variable "ecr_repositories" {
  description = "ECR repository names. The CD workflow pushes to these names."
  type        = map(string)
  default = {
    api = "joaoizidoro/planici-api"
    web = "joaoizidoro/planici-web"
  }

  validation {
    condition     = contains(keys(var.ecr_repositories), "api") && contains(keys(var.ecr_repositories), "web")
    error_message = "ecr_repositories needs the keys api and web."
  }
}

variable "image_tag" {
  description = "Release tag (vX.Y.Z) for the task definition Terraform registers. After the first deploy the CD workflow owns the running revision."
  type        = string
}

variable "service_desired_count" {
  description = "Number of tasks. Use 0 until the images exist in ECR and the runtime secret is filled."
  type        = number
  default     = 1
}

variable "task_cpu" {
  description = "Task CPU units (512 = 0.5 vCPU)."
  type        = number
  default     = 512
}

variable "task_memory" {
  description = "Task memory in MiB."
  type        = number
  default     = 2048
}

variable "google_client_id" {
  description = "Google OAuth client ID used by the API (public value, not a secret)."
  type        = string
}

variable "ses_from_address" {
  description = "Sender address for transactional e-mail. Defaults to no-reply@<domain>."
  type        = string
  default     = null
}

variable "api_extra_environment" {
  description = "Extra or overriding plain environment variables for the api container. Never put secrets here."
  type        = map(string)
  default     = {}
}

variable "web_extra_environment" {
  description = "Extra or overriding plain environment variables for the web container. Never put secrets here."
  type        = map(string)
  default     = {}
}

variable "api_secret_keys" {
  description = "Keys of the runtime secret (JSON) injected into the api container."
  type        = list(string)
  default     = ["DATABASE_URL", "FIELD_VALUES_KEY", "JWT_REFRESH_SECRET", "JWT_SECRET", "OBSERVE_APP_KEY", "OBSERVE_APP_SECRET"]
}

variable "web_secret_keys" {
  description = "Keys of the runtime secret (JSON) injected into the web container."
  type        = list(string)
  default     = ["JWT_SECRET"]
}

variable "log_retention_days" {
  description = "CloudWatch retention of the container logs."
  type        = number
  default     = 7
}

# ---------------------------------------------------------------------------
# E-mail (SES)
# ---------------------------------------------------------------------------

variable "ses_email_identities" {
  description = "Extra e-mail addresses to verify in SES. Useful while the account is still in the SES sandbox."
  type        = list(string)
  default     = []
}

# ---------------------------------------------------------------------------
# Static images (S3 + CloudFront)
# ---------------------------------------------------------------------------

variable "cdn_bucket_name" {
  description = "Bucket for the static images. Defaults to <name>-imgs-<account id> because bucket names are global."
  type        = string
  default     = null
}

variable "cdn_domain" {
  description = "Optional custom hostname for the CDN (for example cdn.example.com). A hostname you own survives future account moves; the default *.cloudfront.net name does not."
  type        = string
  default     = null
}

variable "cdn_price_class" {
  description = "CloudFront price class."
  type        = string
  default     = "PriceClass_All"
}

# ---------------------------------------------------------------------------
# Dev box (EC2)
# ---------------------------------------------------------------------------

variable "dev_enabled" {
  description = "Create the dev box, its Elastic IP and its stop schedule."
  type        = bool
  default     = true
}

variable "dev_instance_type" {
  description = "Instance type of the dev box."
  type        = string
  default     = "m7i-flex.large"
}

variable "dev_ami_id" {
  description = "AMI for the dev box. Use the AMI copied from the old account to keep its disk. null uses the latest Ubuntu 26.04 amd64."
  type        = string
  default     = null

  validation {
    condition     = var.dev_ami_id == null || can(regex("^ami-[0-9a-f]{8,17}$", var.dev_ami_id))
    error_message = "dev_ami_id must be an AMI ID (ami-...) or null."
  }
}

variable "dev_root_volume_size" {
  description = "Root volume size (GiB). Must be at least the AMI snapshot size."
  type        = number
  default     = 120
}

variable "dev_ssh_public_key" {
  description = "Optional SSH public key registered as a key pair. Session Manager works without it."
  type        = string
  default     = null
}

variable "admin_cidrs" {
  description = "CIDRs with full access to the dev box, for example your home IP as x.x.x.x/32."
  type        = list(string)
  default     = []
}

variable "dev_stop_schedule" {
  description = "EventBridge Scheduler expression that stops the dev box."
  type        = string
  default     = "cron(30 18 ? * * *)"
}

variable "dev_stop_timezone" {
  description = "Time zone of dev_stop_schedule."
  type        = string
  default     = "America/Sao_Paulo"
}

# ---------------------------------------------------------------------------
# Cost guardrail
# ---------------------------------------------------------------------------

variable "budget_limit_usd" {
  description = "Monthly cost budget in USD."
  type        = number
  default     = 100
}

variable "budget_alert_emails" {
  description = "Who gets budget alerts (80% actual, 100% forecast). Empty skips the budget."
  type        = list(string)
  default     = []
}
