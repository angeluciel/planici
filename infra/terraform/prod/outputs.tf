output "alb_dns_name" {
  description = "Point the Cloudflare record of the domain (CNAME, proxied) here at cutover."
  value       = aws_lb.main.dns_name
}

output "deploy_role_arn" {
  description = "Value for the AWS_DEPLOY_ROLE_ARN secret of the GitHub production environment."
  value       = aws_iam_role.github_deploy.arn
}

output "ecr_repository_urls" {
  description = "Image repositories."
  value       = { for k, repo in aws_ecr_repository.app : k => repo.repository_url }
}

output "runtime_secret_name" {
  description = "Secret to fill with a JSON object holding runtime_secret_keys."
  value       = aws_secretsmanager_secret.runtime.name
}

output "runtime_secret_keys" {
  description = "Keys the runtime secret JSON must contain."
  value       = sort(distinct(concat(var.api_secret_keys, var.web_secret_keys)))
}

output "ses_dkim_records" {
  description = "Create these CNAMEs in Cloudflare (DNS only) to verify the SES domain."
  value = [
    for token in aws_sesv2_email_identity.domain.dkim_signing_attributes[0].tokens : {
      type  = "CNAME"
      name  = "${token}._domainkey.${var.domain}"
      value = "${token}.dkim.amazonses.com"
    }
  ]
}

output "cdn_bucket" {
  description = "Bucket that holds the static images."
  value       = aws_s3_bucket.cdn.bucket
}

output "cdn_domain_name" {
  description = "CloudFront hostname of the static images."
  value       = aws_cloudfront_distribution.cdn.domain_name
}

output "cdn_certificate_validation_records" {
  description = "When cdn_domain is set: CNAME(s) that validate its certificate (DNS only in Cloudflare)."
  value = local.cdn_has_domain ? [
    for o in aws_acm_certificate.cdn[0].domain_validation_options : {
      type  = o.resource_record_type
      name  = o.resource_record_name
      value = o.resource_record_value
    }
  ] : []
}

output "nat_public_ip" {
  description = "Outbound IP of the ECS task (changes if the NAT instance is stopped and started)."
  value       = aws_instance.nat.public_ip
}

output "dev_instance_id" {
  description = "Dev box instance ID, for aws ssm start-session."
  value       = try(aws_instance.dev[0].id, null)
}

output "dev_public_ip" {
  description = "Elastic IP of the dev box."
  value       = try(aws_eip.dev[0].public_ip, null)
}
