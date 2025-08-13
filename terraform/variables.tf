variable "aws_region" {
  description = "AWS Region to use"
  type        = string
}

variable "vpc_cidr" {
  description = "CIDR block for the VPC"
  type        = string
}

variable "subnet_a_cidr" {
  description = "CIDR block for Subnet A"
  type        = string
}

variable "subnet_b_cidr" {
  description = "CIDR block for Subnet B"
  type        = string
}

variable "db_name" {
  description = "RDS database name"
  type        = string
}

variable "db_user" {
  description = "RDS master username"
  type        = string
}

variable "db_instance_class" {
  description = "RDS instance class"
  type        = string
}

variable "db_engine_version" {
  description = "Version of MySQL"
  type        = string
}

variable "rds_public_access" {
  description = "Whether RDS is publicly accessible"
  type        = bool
}

variable "rds_allowed_cidr_blocks" {
  description = "List of allowed CIDRs for RDS ingress"
  type        = list(string)
}

variable "secrets_name" {
  description = "Name for the Secrets Manager secret"
  type        = string
}

variable "common_tags" {
  description = "Common tags to apply to all resources"
  type        = map(string)
}
