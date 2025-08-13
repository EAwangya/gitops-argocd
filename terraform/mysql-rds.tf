terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "6.3.0"
    }
  }
}

provider "aws" {
  region = var.aws_region
}

data "aws_region" "current" {}

data "aws_availability_zones" "available" {
  state = "available"
}

resource "aws_vpc" "app_vpc" {
  cidr_block           = var.vpc_cidr
  enable_dns_support   = true
  enable_dns_hostnames = true
  tags                 = var.common_tags
}

resource "aws_subnet" "app_subnet_a" {
  vpc_id                  = aws_vpc.app_vpc.id
  cidr_block              = var.subnet_a_cidr
  availability_zone       = data.aws_availability_zones.available.names[0]
  map_public_ip_on_launch = true
  tags                    = merge(var.common_tags, { Name = "app-subnet-a" })
}

resource "aws_subnet" "app_subnet_b" {
  vpc_id                  = aws_vpc.app_vpc.id
  cidr_block              = var.subnet_b_cidr
  availability_zone       = data.aws_availability_zones.available.names[1]
  map_public_ip_on_launch = true
  tags                    = merge(var.common_tags, { Name = "app-subnet-b" })
}

resource "aws_internet_gateway" "app_igw" {
  vpc_id = aws_vpc.app_vpc.id
  tags   = merge(var.common_tags, { Name = "app-igw" })
}

resource "aws_route_table" "app_route_table" {
  vpc_id = aws_vpc.app_vpc.id
  route {
    cidr_block = "0.0.0.0/0"
    gateway_id = aws_internet_gateway.app_igw.id
  }
  tags = merge(var.common_tags, { Name = "app-route-table" })
}

resource "aws_route_table_association" "subnet_a_assoc" {
  subnet_id      = aws_subnet.app_subnet_a.id
  route_table_id = aws_route_table.app_route_table.id
}

resource "aws_route_table_association" "subnet_b_assoc" {
  subnet_id      = aws_subnet.app_subnet_b.id
  route_table_id = aws_route_table.app_route_table.id
}

resource "aws_db_subnet_group" "app_db_subnet_group" {
  name       = "app-db-subnet-group"
  subnet_ids = [aws_subnet.app_subnet_a.id, aws_subnet.app_subnet_b.id]
  tags       = merge(var.common_tags, { Name = "app-db-subnet-group" })
}

resource "aws_security_group" "rds_sg" {
  name        = "rds-security-group"
  description = "Allow MySQL traffic"
  vpc_id      = aws_vpc.app_vpc.id

  ingress {
    from_port   = 3306
    to_port     = 3306
    protocol    = "tcp"
    cidr_blocks = var.rds_allowed_cidr_blocks
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = merge(var.common_tags, { Name = "rds-security-group" })
}

resource "random_password" "rds_master_password" {
  length           = 16
  special          = true
  override_special = "!@#$%^&*()-_=+"
  upper            = true
  lower            = true
  numeric          = true
}

resource "aws_secretsmanager_secret" "rds_credentials_secret" {
  name                        = var.secrets_name
  description                 = "RDS MySQL credentials"
  recovery_window_in_days     = 0
  tags                        = var.common_tags
}

resource "aws_secretsmanager_secret_version" "rds_credentials_initial" {
  secret_id     = aws_secretsmanager_secret.rds_credentials_secret.id
  secret_string = jsonencode({
    username = var.db_user
    password = random_password.rds_master_password.result
    dbname   = var.db_name
    host     = ""
  })
}

resource "aws_db_instance" "app_mysql_rds" {
  allocated_storage      = 20
  engine                 = "mysql"
  engine_version         = var.db_engine_version
  instance_class         = var.db_instance_class
  identifier             = "app-mysql-instance"
  db_name                = var.db_name
  username               = var.db_user
  password               = random_password.rds_master_password.result
  db_subnet_group_name   = aws_db_subnet_group.app_db_subnet_group.name
  vpc_security_group_ids = [aws_security_group.rds_sg.id]
  skip_final_snapshot    = true
  publicly_accessible    = var.rds_public_access
  tags                   = merge(var.common_tags, { Name = "app-mysql-rds" })
}

resource "aws_secretsmanager_secret_version" "rds_credentials_updated" {
  secret_id     = aws_secretsmanager_secret.rds_credentials_secret.id
  secret_string = jsonencode({
    username = var.db_user
    password = random_password.rds_master_password.result
    dbname   = var.db_name
    host     = aws_db_instance.app_mysql_rds.address
  })
  depends_on = [aws_db_instance.app_mysql_rds]
}

output "vpc_id" {
  value       = aws_vpc.app_vpc.id
  description = "The ID of the VPC"
}

output "rds_endpoint" {
  value       = aws_db_instance.app_mysql_rds.address
  description = "RDS endpoint"
}

output "rds_secret_arn" {
  value       = aws_secretsmanager_secret.rds_credentials_secret.arn
  description = "ARN of the secret"
}

output "rds_master_password" {
  value     = random_password.rds_master_password.result
  sensitive = true
}
