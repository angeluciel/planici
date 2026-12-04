# Domain identity with Easy DKIM. Publish the three CNAMEs from the
# ses_dkim_records output in Cloudflare (DNS only, not proxied).
# Production access (leaving the SES sandbox) is requested outside Terraform:
# see MIGRATION.md.
resource "aws_sesv2_email_identity" "domain" {
  email_identity = var.domain
}

resource "aws_sesv2_email_identity" "addresses" {
  for_each = toset(var.ses_email_identities)

  email_identity = each.value
}
