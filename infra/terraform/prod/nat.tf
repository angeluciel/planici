# fck-nat instance instead of a managed NAT Gateway: ~USD 12/month against ~USD 33/month.
# Single instance in one AZ, as before: if it stops, the ECS task loses outbound
# internet (ECR pulls, database, SES) until it is back.

data "aws_ami" "fck_nat" {
  most_recent = true
  owners      = ["568608671756"] # fck-nat publisher

  filter {
    name   = "name"
    values = ["fck-nat-al2023-hvm-*-arm64-ebs"]
  }

  filter {
    name   = "architecture"
    values = ["arm64"]
  }
}

resource "aws_security_group" "nat" {
  name        = "${var.name}-nat-sg"
  description = "NAT instance: accepts any traffic from the VPC"
  vpc_id      = aws_vpc.main.id

  tags = {
    Name = "${var.name}-nat-sg"
  }
}

resource "aws_vpc_security_group_ingress_rule" "nat_from_vpc" {
  security_group_id = aws_security_group.nat.id
  description       = "Any traffic from inside the VPC"
  ip_protocol       = "-1"
  cidr_ipv4         = var.vpc_cidr
}

resource "aws_vpc_security_group_egress_rule" "nat_all" {
  security_group_id = aws_security_group.nat.id
  description       = "Anywhere"
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}

resource "aws_instance" "nat" {
  ami                         = data.aws_ami.fck_nat.id
  instance_type               = var.nat_instance_type
  subnet_id                   = local.edge_subnet_a
  vpc_security_group_ids      = [aws_security_group.nat.id]
  associate_public_ip_address = true
  source_dest_check           = false

  metadata_options {
    http_tokens                 = "required"
    http_put_response_hop_limit = 2
  }

  root_block_device {
    volume_type = "gp3"
    encrypted   = true
  }

  tags = {
    Name = "${var.name}-nat-${local.azs[0]}"
  }

  lifecycle {
    # A newer fck-nat AMI must not replace the running NAT on the next apply.
    ignore_changes = [ami]
  }
}
