# Dev box: public EC2 instance with an Elastic IP, Session Manager access and a
# daily stop schedule. Everything here is skipped when dev_enabled = false.

locals {
  dev_count = var.dev_enabled ? 1 : 0
  dev_tags  = { Environment = "dev" }
}

data "aws_ami" "ubuntu" {
  count = var.dev_enabled && var.dev_ami_id == null ? 1 : 0

  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd-gp3/ubuntu-resolute-26.04-amd64-server-*"]
  }
}

resource "aws_security_group" "dev_edge" {
  count = local.dev_count

  name        = "${var.name}-dev-sg-edge"
  description = "Dev box: HTTP and HTTPS from anywhere, everything from admin CIDRs"
  vpc_id      = aws_vpc.main.id

  tags = merge(local.dev_tags, { Name = "${var.name}-dev-sg-edge" })
}

resource "aws_vpc_security_group_ingress_rule" "dev_web" {
  for_each = var.dev_enabled ? { http = 80, https = 443 } : {}

  security_group_id = aws_security_group.dev_edge[0].id
  description       = upper(each.key)
  ip_protocol       = "tcp"
  from_port         = each.value
  to_port           = each.value
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_vpc_security_group_ingress_rule" "dev_admin" {
  for_each = var.dev_enabled ? toset(var.admin_cidrs) : toset([])

  security_group_id = aws_security_group.dev_edge[0].id
  description       = "Admin"
  ip_protocol       = "-1"
  cidr_ipv4         = each.value
}

resource "aws_vpc_security_group_egress_rule" "dev_all" {
  count = local.dev_count

  security_group_id = aws_security_group.dev_edge[0].id
  description       = "Anywhere"
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}

# Instance role: Session Manager, push/pull ECR images, send e-mail like the app.
data "aws_iam_policy_document" "ec2_trust" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "dev" {
  count = local.dev_count

  name               = "${var.name}-dev-ec2-ssm-role"
  assume_role_policy = data.aws_iam_policy_document.ec2_trust.json
  tags               = local.dev_tags
}

resource "aws_iam_role_policy_attachment" "dev" {
  for_each = var.dev_enabled ? {
    ssm = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
    ecr = "arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryPowerUser"
    ses = aws_iam_policy.ses_send.arn
  } : {}

  role       = aws_iam_role.dev[0].name
  policy_arn = each.value
}

resource "aws_iam_instance_profile" "dev" {
  count = local.dev_count

  name = "${var.name}-dev-ec2-ssm-role"
  role = aws_iam_role.dev[0].name
  tags = local.dev_tags
}

resource "aws_key_pair" "dev" {
  count = var.dev_enabled && var.dev_ssh_public_key != null ? 1 : 0

  key_name   = "${var.name}-web"
  public_key = var.dev_ssh_public_key
  tags       = local.dev_tags
}

resource "aws_instance" "dev" {
  count = local.dev_count

  ami                    = coalesce(var.dev_ami_id, try(data.aws_ami.ubuntu[0].id, null))
  instance_type          = var.dev_instance_type
  subnet_id              = local.edge_subnet_a
  vpc_security_group_ids = [aws_security_group.dev_edge[0].id]
  iam_instance_profile   = aws_iam_instance_profile.dev[0].name
  key_name               = try(aws_key_pair.dev[0].key_name, null)

  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 2
  }

  root_block_device {
    volume_size = var.dev_root_volume_size
    volume_type = "gp3"
    encrypted   = true
  }

  tags = merge(local.dev_tags, { Name = "${var.name}-dev" })

  lifecycle {
    # A newer Ubuntu image must not replace the dev box (and wipe its disk).
    ignore_changes = [ami]
  }
}

resource "aws_eip" "dev" {
  count = local.dev_count

  domain   = "vpc"
  instance = aws_instance.dev[0].id
  tags     = merge(local.dev_tags, { Name = "${var.name}-dev-eip" })
}

# Stop the dev box every evening.
data "aws_iam_policy_document" "scheduler_trust" {
  statement {
    actions = ["sts:AssumeRole"]

    principals {
      type        = "Service"
      identifiers = ["scheduler.amazonaws.com"]
    }

    condition {
      test     = "StringEquals"
      variable = "aws:SourceAccount"
      values   = [var.aws_account_id]
    }
  }
}

resource "aws_iam_role" "dev_scheduler" {
  count = local.dev_count

  name               = "${var.name}-dev-role-eventBridge"
  assume_role_policy = data.aws_iam_policy_document.scheduler_trust.json
  tags               = local.dev_tags
}

resource "aws_iam_role_policy" "dev_scheduler" {
  count = local.dev_count

  name = "StopSpecificInstance"
  role = aws_iam_role.dev_scheduler[0].id
  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [{
      Effect   = "Allow"
      Action   = "ec2:StopInstances"
      Resource = aws_instance.dev[0].arn
    }]
  })
}

resource "aws_scheduler_schedule_group" "dev" {
  count = local.dev_count

  name = "development-after-1830"
  tags = local.dev_tags
}

resource "aws_scheduler_schedule" "dev_stop" {
  count = local.dev_count

  name                         = "stop-dev-after-1830"
  group_name                   = aws_scheduler_schedule_group.dev[0].name
  schedule_expression          = var.dev_stop_schedule
  schedule_expression_timezone = var.dev_stop_timezone

  flexible_time_window {
    mode                      = "FLEXIBLE"
    maximum_window_in_minutes = 5
  }

  target {
    arn      = "arn:aws:scheduler:::aws-sdk:ec2:stopInstances"
    role_arn = aws_iam_role.dev_scheduler[0].arn
    input    = jsonencode({ InstanceIds = [aws_instance.dev[0].id] })
  }
}
