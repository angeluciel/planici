# Load balancer: HTTPS from Cloudflare only, forwards to the web container.
resource "aws_ec2_managed_prefix_list" "cloudflare_ipv4" {
  name           = "cloudflare-ipv4"
  address_family = "IPv4"
  max_entries    = 20

  dynamic "entry" {
    for_each = var.cloudflare_ipv4_cidrs
    content {
      cidr        = entry.value
      description = "cloudflare"
    }
  }
}

resource "aws_security_group" "alb" {
  name        = "${var.name}-prod-alb-sg"
  description = "HTTPS from Cloudflare to the load balancer"
  vpc_id      = aws_vpc.main.id

  tags = {
    Name = "${var.name}-prod-alb-sg"
  }
}

resource "aws_vpc_security_group_ingress_rule" "alb_https_cloudflare" {
  security_group_id = aws_security_group.alb.id
  description       = "HTTPS from Cloudflare"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  prefix_list_id    = aws_ec2_managed_prefix_list.cloudflare_ipv4.id
}

resource "aws_vpc_security_group_ingress_rule" "alb_https_test" {
  for_each = toset(var.alb_test_cidrs)

  security_group_id = aws_security_group.alb.id
  description       = "Temporary direct access for testing"
  ip_protocol       = "tcp"
  from_port         = 443
  to_port           = 443
  cidr_ipv4         = each.value
}

resource "aws_vpc_security_group_egress_rule" "alb_to_app" {
  security_group_id            = aws_security_group.alb.id
  description                  = "To the web container"
  ip_protocol                  = "tcp"
  from_port                    = 3000
  to_port                      = 3000
  referenced_security_group_id = aws_security_group.app.id
}

# ECS task (web + api).
resource "aws_security_group" "app" {
  name        = "${var.name}-app-sg"
  description = "ECS task: web port from the load balancer"
  vpc_id      = aws_vpc.main.id

  tags = {
    Name = "${var.name}-app-sg"
  }
}

resource "aws_vpc_security_group_ingress_rule" "app_from_alb" {
  security_group_id            = aws_security_group.app.id
  description                  = "Web from the load balancer"
  ip_protocol                  = "tcp"
  from_port                    = 3000
  to_port                      = 3000
  referenced_security_group_id = aws_security_group.alb.id
}

resource "aws_vpc_security_group_egress_rule" "app_all" {
  security_group_id = aws_security_group.app.id
  description       = "Anywhere (through the NAT instance)"
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}

# Reserved for a database in the db subnets (none today).
resource "aws_security_group" "db" {
  name        = "${var.name}-db-sg"
  description = "Database ports from the ECS task"
  vpc_id      = aws_vpc.main.id

  tags = {
    Name = "${var.name}-db-sg"
  }
}

resource "aws_vpc_security_group_ingress_rule" "db_from_app" {
  for_each = { postgres = 5432, mysql = 3306 }

  security_group_id            = aws_security_group.db.id
  description                  = "${each.key} from the ECS task"
  ip_protocol                  = "tcp"
  from_port                    = each.value
  to_port                      = each.value
  referenced_security_group_id = aws_security_group.app.id
}

resource "aws_vpc_security_group_egress_rule" "db_all" {
  security_group_id = aws_security_group.db.id
  description       = "Anywhere"
  ip_protocol       = "-1"
  cidr_ipv4         = "0.0.0.0/0"
}
