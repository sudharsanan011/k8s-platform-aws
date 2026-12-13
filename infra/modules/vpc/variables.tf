variable "name" {
  type        = string
  description = "Prefix for resource names, e.g. dev"
}

variable "vpc_cidr" {
  type        = string
  description = "CIDR block for the VPC"
  validation {
    condition     = can(cidrhost(var.vpc_cidr, 0))
    error_message = "vpc_cidr must be a valid CIDR block."
  }
}

variable "az_count" {
  type        = number
  description = "Number of availability zones to use"
  default     = 2
  validation {
    condition     = var.az_count >= 2 && var.az_count <= 3
    error_message = "az_count must be 2 or 3."
  }
}

variable "single_nat_gateway" {
  type        = bool
  description = "One shared NAT gateway (cheap, dev) or one per AZ (resilient, prod)"
  default     = true
}

variable "cluster_name" {
  type        = string
  description = "EKS cluster name, used in subnet discovery tags"
}

variable "tags" {
  type        = map(string)
  description = "Extra tags applied to resources"
  default     = {}
}
