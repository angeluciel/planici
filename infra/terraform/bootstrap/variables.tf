variable "aws_account_id" {
  description = "Account that holds the state bucket. The provider refuses to run against any other account."
  type        = string

  validation {
    condition     = can(regex("^[0-9]{12}$", var.aws_account_id))
    error_message = "aws_account_id must be a 12-digit AWS account ID."
  }
}

variable "region" {
  description = "Region of the state bucket. Keep it the same as the workload region."
  type        = string
  default     = "us-east-2"
}

variable "noncurrent_version_retention_days" {
  description = "How long old state versions are kept for recovery before S3 deletes them."
  type        = number
  default     = 90
}
