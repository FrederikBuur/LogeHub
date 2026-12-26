// Production infrastructure, deployed by GitHub Actions on every push to main.
// Free tiers only: Container Apps consumption grant (scale to zero), Static Web Apps Free,
// and no Log Analytics workspace (it is billed per GB).

@description('Azure region for the API.')
param location string = resourceGroup().location

@description('Azure region for the Static Web App. Static Web Apps is not offered in North Europe; its content is served globally anyway.')
param staticWebAppLocation string = 'westeurope'

@description('Full API container image reference, e.g. ghcr.io/owner/repo/api:<sha>.')
param containerImage string

@description('Supabase project URL, e.g. https://<ref>.supabase.co.')
param supabaseUrl string

@secure()
@description('Npgsql connection string for the Supabase connection pooler (Supavisor, session mode).')
param dbConnectionString string

@secure()
@description('Supabase secret key (sb_secret_...). The API uses it for the photos in Supabase Storage: signing URLs, adding and deleting.')
param supabaseSecretKey string

var names = {
  containerAppsEnvironment: 'cae-logehub'
  containerApp: 'ca-logehub-api'
  staticWebApp: 'stapp-logehub'
}

resource staticWebApp 'Microsoft.Web/staticSites@2023-12-01' = {
  name: names.staticWebApp
  location: staticWebAppLocation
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
    // No appLogsConfiguration: no Log Analytics. Console logs are still in the portal's log stream.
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
          name: 'supabase-secret-key'
          value: supabaseSecretKey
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
              name: 'ConnectionStrings__Database'
              secretRef: 'db-connection-string'
            }
            {
              name: 'Supabase__Url'
              value: supabaseUrl
            }
            {
              name: 'Supabase__SecretKey'
              secretRef: 'supabase-secret-key'
            }
            {
              name: 'Cors__AllowedOrigins__0'
              value: 'https://${staticWebApp.properties.defaultHostname}'
            }
          ]
          // TCP probes, so probes do not hit the database every few seconds.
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
        // Max 1 replica: also guarantees that migrations at startup never run in parallel.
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
