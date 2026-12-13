variable "region" {
  type    = string
  default = "ap-south-1"
}

variable "github_repo" {
  type        = string
  description = "owner/repo allowed to assume the CI role"
  default     = "sudharsanan011/k8s-platform-aws"
}

variable "alert_email" {
  type        = string
  description = "Email for budget alerts"
}
