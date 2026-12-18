# Build context: the repository root.
#   docker build -f src/LogeHub.Api/Dockerfile .
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /repo
COPY global.json ./
COPY src/LogeHub.Api/LogeHub.Api.csproj src/LogeHub.Api/
RUN dotnet restore src/LogeHub.Api/LogeHub.Api.csproj
COPY src/LogeHub.Api/ src/LogeHub.Api/
RUN dotnet publish src/LogeHub.Api/LogeHub.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app .
USER $APP_UID
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "LogeHub.Api.dll"]
