// Production infrastructure, deployed by GitHub Actions on every push to main.
// Everything is on free tiers: Container Apps consumption grant, Static Web Apps Free,
// and Log Analytics capped well below the 5 GB/month free allowance.

@description('Azure region for all resources.')
param location string = resourceGroup().location

@description('Full API container image reference, e.g. ghcr.io/owner/repo/api:<sha>.')
param containerImage string

@secure()
@description('Npgsql connection string for the Supabase session pooler.')
param dbConnectionString string

var names = {
  logAnalytics: 'log-logehub'
  appInsights: 'appi-logehub'
  containerAppsEnvironment: 'cae-logehub'
  containerApp: 'ca-logehub-api'
  staticWebApp: 'stapp-logehub'
}

resource logAnalytics 'Microsoft.OperationalInsights/workspaces@2023-09-01' = {
  name: names.logAnalytics
  location: location
  properties: {
    sku: {
      name: 'PerGB2018'
    }
    retentionInDays: 30
    workspaceCapping: {
      // 0.15 GB/day keeps ingestion under the 5 GB/month free allowance.
      dailyQuotaGb: json('0.15')
    }
  }
}

resource appInsights 'Microsoft.Insights/components@2020-02-02' = {
  name: names.appInsights
  location: location
  kind: 'web'
  properties: {
    Application_Type: 'web'
    WorkspaceResourceId: logAnalytics.id
  }
}

resource staticWebApp 'Microsoft.Web/staticSites@2023-12-01' = {
  name: names.staticWebApp
  location: location
  sku: {
    name: 'Free'
    tier: 'Free'
  }
  properties: {}
}

resource containerAppsEnvironment 'Microsoft.App/managedEnvironments@2024-03-01' = {
  name: names.containerAppsEnvironment
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logAnalytics.properties.customerId
        sharedKey: logAnalytics.listKeys().primarySharedKey
      }
    }
    workloadProfiles: [
      {
        name: 'Consumption'
        workloadProfileType: 'Consumption'
      }
    ]
  }
}

resource containerApp 'Microsoft.App/containerApps@2024-03-01' = {
  name: names.containerApp
  location: location
  properties: {
    environmentId: containerAppsEnvironment.id
    workloadProfileName: 'Consumption'
    configuration: {
      activeRevisionsMode: 'Single'
      ingress: {
        external: true
        targetPort: 8080
        transport: 'auto'
        allowInsecure: false
      }
      // Secrets live in the Container App's own secret store (Key Vault has no free tier).
      secrets: [
        {
          name: 'db-connection-string'
          value: dbConnectionString
        }
        {
          name: 'appinsights-connection-string'
          value: appInsights.properties.ConnectionString
        }
      ]
    }
    template: {
      containers: [
        {
          name: 'api'
          image: containerImage
          resources: {
            cpu: json('0.25')
            memory: '0.5Gi'
          }
          env: [
            {
              name: 'ASPNETCORE_ENVIRONMENT'
              value: 'Production'
            }
            {
              name: 'ConnectionStrings__LogeHub'
              secretRef: 'db-connection-string'
            }
            {
              name: 'APPLICATIONINSIGHTS_CONNECTION_STRING'
              secretRef: 'appinsights-connection-string'
            }
            {
              name: 'Cors__AllowedOrigins__0'
              value: 'https://${staticWebApp.properties.defaultHostname}'
            }
          ]
          // TCP probes: no anonymous health endpoint needed.
          probes: [
            {
              type: 'Liveness'
              tcpSocket: {
                port: 8080
              }
            }
            {
              type: 'Readiness'
              tcpSocket: {
                port: 8080
              }
            }
          ]
        }
      ]
      scale: {
        minReplicas: 0
        maxReplicas: 1
        rules: [
          {
            name: 'http'
            http: {
              metadata: {
                concurrentRequests: '20'
              }
            }
          }
        ]
      }
    }
  }
}

output apiUrl string = 'https://${containerApp.properties.configuration.ingress.fqdn}'
output staticWebAppName string = staticWebApp.name
output webUrl string = 'https://${staticWebApp.properties.defaultHostname}'
