locals {
  app_url          = "https://${var.domain}"
  ses_from_address = coalesce(var.ses_from_address, "no-reply@${var.domain}")

  api_environment = merge({
    NODE_ENV                   = "production"
    PORT                       = "5000"
    AWS_REGION                 = var.region
    WEB_APP_URL                = local.app_url
    CORS_ORIGIN                = local.app_url
    GOOGLE_CLIENT_ID           = var.google_client_id
    MAIL_DRIVER                = "ses"
    SES_FROM_EMAIL             = local.ses_from_address
    BCRYPT_COST                = "12"
    JWT_ACCESS_TTL             = "15m"
    JWT_REFRESH_TTL            = "30d"
    JWT_EMAIL_VERIFICATION_TTL = "30m"
    EMAIL_CODE_TTL_MINUTES     = "15"
    EMAIL_CODE_MAX_ATTEMPTS    = "5"
    PASSWORD_RESET_TTL_MINUTES = "60"
    LOGIN_MAX_FAILURES         = "5"
    LOGIN_LOCKOUT_MINUTES      = "15"
  }, var.api_extra_environment)

  web_environment = merge({
    HOSTNAME    = "0.0.0.0"
    PORT        = "3000"
    API_URL     = "http://127.0.0.1:5000/api/v1"
    WEB_APP_URL = local.app_url
    CORS_ORIGIN = local.app_url
    # The load balancer's subnets, so the web app can tell visitors apart (SPEC-0009 P-8).
    ENTRY_PROXY_RANGES = join(",", var.subnet_cidrs["edge"])
  }, var.web_extra_environment)

  log_options = {
    awslogs-group         = aws_cloudwatch_log_group.ecs.name
    awslogs-region        = var.region
    awslogs-stream-prefix = "ecs"
  }

  container_definitions = [
    {
      name      = "api"
      image     = "${aws_ecr_repository.app["api"].repository_url}:${var.image_tag}"
      essential = true
      portMappings = [{
        name          = "api-5000-http"
        containerPort = 5000
        protocol      = "tcp"
        appProtocol   = "http"
      }]
      environment      = [for k in sort(keys(local.api_environment)) : { name = k, value = local.api_environment[k] }]
      secrets          = [for k in sort(var.api_secret_keys) : { name = k, valueFrom = "${aws_secretsmanager_secret.runtime.arn}:${k}::" }]
      logConfiguration = { logDriver = "awslogs", options = local.log_options }
    },
    {
      name      = "web"
      image     = "${aws_ecr_repository.app["web"].repository_url}:${var.image_tag}"
      essential = true
      portMappings = [{
        name          = "web-3000-http"
        containerPort = 3000
        protocol      = "tcp"
      }]
      environment      = [for k in sort(keys(local.web_environment)) : { name = k, value = local.web_environment[k] }]
      secrets          = [for k in sort(var.web_secret_keys) : { name = k, valueFrom = "${aws_secretsmanager_secret.runtime.arn}:${k}::" }]
      logConfiguration = { logDriver = "awslogs", options = local.log_options }
    },
  ]
}

resource "aws_cloudwatch_log_group" "ecs" {
  name              = "/ecs/${var.name}"
  retention_in_days = var.log_retention_days
}

# Only the container (empty). Fill the JSON value outside Terraform (see MIGRATION.md),
# so the secrets never enter the Terraform state.
resource "aws_secretsmanager_secret" "runtime" {
  name                    = "${var.name}/production/runtime"
  description             = "Runtime secrets of the ECS task (JSON object, one key per variable)"
  recovery_window_in_days = 7
}

resource "aws_ecs_cluster" "main" {
  name = "${var.name}-1"

  setting {
    name  = "containerInsights"
    value = "disabled"
  }
}

resource "aws_ecs_cluster_capacity_providers" "main" {
  cluster_name       = aws_ecs_cluster.main.name
  capacity_providers = ["FARGATE", "FARGATE_SPOT"]
}

# Terraform registers the baseline revision. The CD workflow then reads the
# latest revision of this family, swaps the images and registers a new one,
# so environment changes made here go live on the next deploy.
resource "aws_ecs_task_definition" "app" {
  family                   = "${var.name}-task"
  requires_compatibilities = ["FARGATE"]
  network_mode             = "awsvpc"
  cpu                      = tostring(var.task_cpu)
  memory                   = tostring(var.task_memory)
  execution_role_arn       = aws_iam_role.ecs_execution.arn
  task_role_arn            = aws_iam_role.ecs_task.arn
  container_definitions    = jsonencode(local.container_definitions)

  # Keep old revisions registered for audits and manual rollbacks.
  skip_destroy = true

  runtime_platform {
    operating_system_family = "LINUX"
    cpu_architecture        = "X86_64"
  }
}

resource "aws_ecs_service" "app" {
  name                              = "${var.name}-service"
  cluster                           = aws_ecs_cluster.main.id
  task_definition                   = aws_ecs_task_definition.app.arn
  desired_count                     = var.service_desired_count
  platform_version                  = "LATEST"
  health_check_grace_period_seconds = 120
  enable_ecs_managed_tags           = true
  propagate_tags                    = "NONE"
  availability_zone_rebalancing     = "ENABLED"

  deployment_minimum_healthy_percent = 100
  deployment_maximum_percent         = 200

  deployment_circuit_breaker {
    enable   = true
    rollback = true
  }

  capacity_provider_strategy {
    capacity_provider = "FARGATE"
    weight            = 1
    base              = 0
  }

  network_configuration {
    subnets          = local.subnet_ids["app"]
    security_groups  = [aws_security_group.app.id]
    assign_public_ip = false
  }

  load_balancer {
    target_group_arn = aws_lb_target_group.web.arn
    container_name   = "web"
    container_port   = 3000
  }

  depends_on = [
    aws_lb_listener.https,
    aws_ecs_cluster_capacity_providers.main,
    aws_route.app_nat,
  ]

  lifecycle {
    # The CD workflow owns the running revision (see the task definition above).
    ignore_changes = [task_definition]
  }
}
