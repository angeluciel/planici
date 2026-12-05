terraform {
  required_version = ">= 1.11.0"

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }

  # bucket and region come from ../backend.hcl: terraform init -backend-config=../backend.hcl
  backend "s3" {
    key = "prod/terraform.tfstate"
  }
}
