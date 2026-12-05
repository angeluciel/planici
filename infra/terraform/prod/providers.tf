locals {
  default_tags = {
    Project     = var.name
    ManagedBy   = "terraform"
    Environment = "production"
  }
}

provider "aws" {
  region = var.region
  # Refuses to plan or apply against any other account (for example the old one).
  allowed_account_ids = [var.aws_account_id]

  default_tags {
    tags = local.default_tags
  }
}

# CloudFront only accepts ACM certificates from us-east-1.
provider "aws" {
  alias               = "us_east_1"
  region              = "us-east-1"
  allowed_account_ids = [var.aws_account_id]

  default_tags {
    tags = local.default_tags
  }
}
