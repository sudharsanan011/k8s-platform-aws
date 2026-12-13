variable "kubernetes_version" {
  type        = string
  description = "Kubernetes version for the dev cluster"
}

variable "api_allowed_cidrs" {
  type        = list(string)
  description = "CIDRs allowed to reach the Kubernetes API"
}
