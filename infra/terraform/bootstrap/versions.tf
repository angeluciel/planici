terraform {
  required_version = ">= 1.11.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # bucket and region come from ../backend.hcl (see ../README.md).
  # On the very first run the bucket does not exist yet, so a local, gitignored
  # backend_override.tf swaps this for a local backend until the state is
  # migrated into the bucket.
  backend "s3" {
    key = "bootstrap/terraform.tfstate"
  }
}

provider "aws" {
  region              = var.region
  allowed_account_ids = [var.aws_account_id]

  default_tags {
    tags = {
      Project   = "planici"
      ManagedBy = "terraform"
      Stack     = "bootstrap"
    }
  }
}
