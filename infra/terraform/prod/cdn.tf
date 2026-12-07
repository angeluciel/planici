# Static images (logos used in e-mails) in a private bucket, served by CloudFront
# through Origin Access Control.

locals {
  cdn_bucket_name = coalesce(var.cdn_bucket_name, "${var.name}-imgs-${var.aws_account_id}")
  cdn_origin_id   = "s3-${local.cdn_bucket_name}"
  cdn_has_domain  = var.cdn_domain != null
}

resource "aws_s3_bucket" "cdn" {
  bucket = local.cdn_bucket_name
}

resource "aws_s3_bucket_ownership_controls" "cdn" {
  bucket = aws_s3_bucket.cdn.id

  rule {
    object_ownership = "BucketOwnerEnforced"
  }
}

resource "aws_s3_bucket_public_access_block" "cdn" {
  bucket = aws_s3_bucket.cdn.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true
}

resource "aws_s3_bucket_server_side_encryption_configuration" "cdn" {
  bucket = aws_s3_bucket.cdn.id

  rule {
    apply_server_side_encryption_by_default {
      sse_algorithm = "AES256"
    }
    bucket_key_enabled = true
  }
}

resource "aws_cloudfront_origin_access_control" "cdn" {
  name                              = "${local.cdn_bucket_name}-oac"
  description                       = "CloudFront access to ${local.cdn_bucket_name}"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

# Optional custom hostname. Two-step apply (see MIGRATION.md): create the
# certificate, publish its validation CNAME in Cloudflare, then apply the rest.
resource "aws_acm_certificate" "cdn" {
  count    = local.cdn_has_domain ? 1 : 0
  provider = aws.us_east_1

  domain_name       = var.cdn_domain
  validation_method = "DNS"

  lifecycle {
    create_before_destroy = true
  }
}

resource "aws_acm_certificate_validation" "cdn" {
  count    = local.cdn_has_domain ? 1 : 0
  provider = aws.us_east_1

  certificate_arn = aws_acm_certificate.cdn[0].arn
}

resource "aws_cloudfront_distribution" "cdn" {
  enabled         = true
  is_ipv6_enabled = true
  http_version    = "http2"
  price_class     = var.cdn_price_class
  aliases         = local.cdn_has_domain ? [var.cdn_domain] : []
  comment         = "${var.name} static images"

  origin {
    origin_id                = local.cdn_origin_id
    domain_name              = aws_s3_bucket.cdn.bucket_regional_domain_name
    origin_access_control_id = aws_cloudfront_origin_access_control.cdn.id
  }

  default_cache_behavior {
    target_origin_id       = local.cdn_origin_id
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    cache_policy_id        = data.aws_cloudfront_cache_policy.caching_optimized.id
    compress               = true
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = !local.cdn_has_domain
    acm_certificate_arn            = local.cdn_has_domain ? aws_acm_certificate_validation.cdn[0].certificate_arn : null
    ssl_support_method             = local.cdn_has_domain ? "sni-only" : null
    minimum_protocol_version       = local.cdn_has_domain ? "TLSv1.2_2021" : "TLSv1"
  }
}

data "aws_iam_policy_document" "cdn_bucket" {
  statement {
    sid       = "AllowCloudFrontServicePrincipal"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.cdn.arn}/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.cdn.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "cdn" {
  bucket = aws_s3_bucket.cdn.id
  policy = data.aws_iam_policy_document.cdn_bucket.json

  depends_on = [aws_s3_bucket_public_access_block.cdn]
}
