locals {
  managed_redis_envs = ["aat"]
  managed_redis_instances = contains(local.managed_redis_envs, var.env) ? toset([var.env]) : toset([])
}

data "azurerm_subnet" "core_infra_redis_subnet" {
  count                = length(local.managed_redis_instances)
  name                 = "core-infra-subnet-1-${var.env}"
  virtual_network_name = "core-infra-vnet-${var.env}"
  resource_group_name  = "core-infra-${var.env}"
}

module "managed_redis" {
  for_each = local.managed_redis_instances
  source = "git@github.com:hmcts/terraform-module-azure-managed-redis?ref=main"

  product     = var.product
  component   = var.component
  env         = var.env
  location    = var.location
  common_tags = var.common_tags

  sku_name = var.managed_redis_sku_name
  high_availability_enabled = var.env == "prod"

  public_network_access   = "Disabled"
  create_private_endpoint = true
  subnet_id               = data.azurerm_subnet.core_infra_redis_subnet[0].id
  private_dns_zone_ids    = ["/subscriptions/${var.private_dns_subscription_id}/resourceGroups/core-infra-intsvc-rg/providers/Microsoft.Network/privateDnsZones/privatelink.redis.azure.net"]

  access_keys_authentication_enabled = true
  persistence_rdb_backup_frequency   = "6h"
}

resource "azurerm_key_vault_secret" "managed_redis_host" {
  for_each     = local.managed_redis_instances
  name         = "managed-redis-host"
  value        = module.managed_redis[each.key].hostname
  key_vault_id = data.azurerm_key_vault.app_kv.id
}

resource "azurerm_key_vault_secret" "managed_redis_port" {
  for_each     = local.managed_redis_instances
  name         = "managed-redis-port"
  value        = tostring(module.managed_redis[each.key].port)
  key_vault_id = data.azurerm_key_vault.app_kv.id
}

resource "azurerm_key_vault_secret" "managed_redis_access_key" {
  for_each     = local.managed_redis_instances
  name         = "managed-redis-access-key"
  value        = module.managed_redis[each.key].primary_access_key
  key_vault_id = data.azurerm_key_vault.app_kv.id
}
