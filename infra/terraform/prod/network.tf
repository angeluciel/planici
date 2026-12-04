locals {
  azs = ["${var.region}a", "${var.region}b"]

  # "edge-us-east-2a" => { tier = "edge", az = "us-east-2a", cidr = "10.0.0.0/24" }
  subnets = merge([
    for tier, cidrs in var.subnet_cidrs : {
      for i, cidr in cidrs : "${tier}-${local.azs[i]}" => {
        tier = tier
        az   = local.azs[i]
        cidr = cidr
      }
    }
  ]...)

  subnet_ids = {
    for tier in keys(var.subnet_cidrs) : tier => [
      for key in sort(keys(local.subnets)) : aws_subnet.this[key].id if local.subnets[key].tier == tier
    ]
  }

  # NAT instance and dev box live in the first edge subnet, as before.
  edge_subnet_a = aws_subnet.this["edge-${local.azs[0]}"].id
}

resource "aws_vpc" "main" {
  cidr_block           = var.vpc_cidr
  enable_dns_support   = true
  enable_dns_hostnames = true

  tags = {
    Name = "${var.name}-vpc"
  }
}

resource "aws_internet_gateway" "main" {
  vpc_id = aws_vpc.main.id

  tags = {
    Name = "${var.name}-igw"
  }
}

resource "aws_subnet" "this" {
  for_each = local.subnets

  vpc_id                  = aws_vpc.main.id
  cidr_block              = each.value.cidr
  availability_zone       = each.value.az
  map_public_ip_on_launch = each.value.tier == "edge"

  tags = {
    Name = "${var.name}-subnet-${each.key}"
    Tier = each.value.tier
  }
}

resource "aws_route_table" "tier" {
  for_each = var.subnet_cidrs

  vpc_id = aws_vpc.main.id

  tags = {
    Name = "${var.name}-rtb-${each.key}"
  }
}

resource "aws_route_table_association" "this" {
  for_each = local.subnets

  subnet_id      = aws_subnet.this[each.key].id
  route_table_id = aws_route_table.tier[each.value.tier].id
}

resource "aws_route" "edge_internet" {
  route_table_id         = aws_route_table.tier["edge"].id
  destination_cidr_block = "0.0.0.0/0"
  gateway_id             = aws_internet_gateway.main.id
}

resource "aws_route" "app_nat" {
  route_table_id         = aws_route_table.tier["app"].id
  destination_cidr_block = "0.0.0.0/0"
  network_interface_id   = aws_instance.nat.primary_network_interface_id
}
