# AI InterviewPro — AWS infrastructure (ap-south-1 Mumbai)
# Creates: VPC, EC2 (Docker host), S3 bucket for reports, RDS PostgreSQL.
terraform {
  required_providers { aws = { source = "hashicorp/aws", version = "~> 5.0" } }
}
provider "aws" { region = var.region }

variable "region"        { default = "ap-south-1" }
variable "project"       { default = "ai-interviewpro" }
variable "instance_type" { default = "t3.small" }
variable "key_name"      { description = "Existing EC2 key pair name" }
variable "db_password"   { sensitive = true, description = "RDS master password (pass via TF_VAR_db_password)" }

resource "aws_vpc" "main" {
  cidr_block           = "10.0.0.0/16"
  enable_dns_hostnames = true
  tags = { Name = "${var.project}-vpc" }
}
resource "aws_subnet" "public_a" {
  vpc_id = aws_vpc.main.id, cidr_block = "10.0.1.0/24"
  availability_zone = "${var.region}a", map_public_ip_on_launch = true
}
resource "aws_subnet" "public_b" {
  vpc_id = aws_vpc.main.id, cidr_block = "10.0.2.0/24"
  availability_zone = "${var.region}b", map_public_ip_on_launch = true
}
resource "aws_internet_gateway" "igw" { vpc_id = aws_vpc.main.id }
resource "aws_route_table" "public" {
  vpc_id = aws_vpc.main.id
  route { cidr_block = "0.0.0.0/0", gateway_id = aws_internet_gateway.igw.id }
}
resource "aws_route_table_association" "a" { subnet_id = aws_subnet.public_a.id, route_table_id = aws_route_table.public.id }
resource "aws_route_table_association" "b" { subnet_id = aws_subnet.public_b.id, route_table_id = aws_route_table.public.id }

resource "aws_security_group" "app" {
  name = "${var.project}-sg", vpc_id = aws_vpc.main.id
  ingress { from_port = 80,  to_port = 80,  protocol = "tcp", cidr_blocks = ["0.0.0.0/0"], description = "HTTP via Nginx" }
  ingress { from_port = 443, to_port = 443, protocol = "tcp", cidr_blocks = ["0.0.0.0/0"], description = "HTTPS" }
  ingress { from_port = 22,  to_port = 22,  protocol = "tcp", cidr_blocks = ["0.0.0.0/0"], description = "SSH (restrict in production)" }
  egress  { from_port = 0,   to_port = 0,   protocol = "-1",  cidr_blocks = ["0.0.0.0/0"] }
}

data "aws_ami" "amazon_linux" {
  most_recent = true, owners = ["amazon"]
  filter { name = "name", values = ["al2023-ami-*-x86_64"] }
}
resource "aws_instance" "app" {
  ami = data.aws_ami.amazon_linux.id, instance_type = var.instance_type
  subnet_id = aws_subnet.public_a.id, key_name = var.key_name
  vpc_security_group_ids = [aws_security_group.app.id]
  user_data = <<-EOT
    #!/bin/bash
    yum update -y && yum install -y docker git
    systemctl start docker && systemctl enable docker
    usermod -aG docker ec2-user
    curl -L https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m) -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
  EOT
  tags = { Name = "${var.project}-server" }
}

resource "aws_s3_bucket" "reports" {
  bucket = "${var.project}-reports-${data.aws_caller_identity.current.account_id}"
}
data "aws_caller_identity" "current" {}

resource "aws_db_subnet_group" "db" {
  name = "${var.project}-db-subnets"
  subnet_ids = [aws_subnet.public_a.id, aws_subnet.public_b.id]
}
resource "aws_db_instance" "postgres" {
  identifier = "${var.project}-db", engine = "postgres", engine_version = "15"
  instance_class = "db.t3.micro", allocated_storage = 20
  db_name = "interviewpro", username = "interviewpro", password = var.db_password
  db_subnet_group_name = aws_db_subnet_group.db.name
  vpc_security_group_ids = [aws_security_group.app.id]
  skip_final_snapshot = true, publicly_accessible = false
}

output "app_public_ip"   { value = aws_instance.app.public_ip }
output "app_url"         { value = "http://${aws_instance.app.public_ip}" }
output "reports_bucket"  { value = aws_s3_bucket.reports.bucket }
output "database_endpoint" { value = aws_db_instance.postgres.endpoint }
