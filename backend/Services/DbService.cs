using System.Data;
using Dapper;
using Microsoft.Data.SqlClient;
using Npgsql;

namespace NtuLearningHub.Api.Services;

public class DbService
{
    private readonly string _connectionString;
    public bool IsPostgres { get; }

    public string UtcNow => IsPostgres ? "NOW()" : "SYSUTCDATETIME()";
    public string True => IsPostgres ? "TRUE" : "1";
    public string False => IsPostgres ? "FALSE" : "0";
    public string FloatType => IsPostgres ? "DOUBLE PRECISION" : "FLOAT";

    public DbService(IConfiguration config)
    {
        var pgUrl = Environment.GetEnvironmentVariable("DATABASE_URL")
                    ?? config.GetConnectionString("Postgres");

        if (!string.IsNullOrWhiteSpace(pgUrl))
        {
            IsPostgres = true;
            _connectionString = NormalizePostgresConnectionString(pgUrl);
        }
        else
        {
            IsPostgres = false;
            _connectionString = config.GetConnectionString("DefaultConnection")
                ?? throw new InvalidOperationException("Missing DefaultConnection or DATABASE_URL.");
        }
    }

    public IDbConnection CreateConnection()
        => IsPostgres ? new NpgsqlConnection(_connectionString) : new SqlConnection(_connectionString);

    public async Task<int> InsertIdAsync(
        IDbConnection conn,
        string insertIntoCols,
        string valuesClause,
        object? param = null,
        IDbTransaction? tx = null)
    {
        var sql = IsPostgres
            ? $"{insertIntoCols} {valuesClause} RETURNING Id;"
            : $"{insertIntoCols} OUTPUT INSERTED.Id {valuesClause};";
        return await conn.ExecuteScalarAsync<int>(sql, param, tx);
    }

    public string Limit(int count)
        => IsPostgres ? $"LIMIT {count}" : $"OFFSET 0 ROWS FETCH NEXT {count} ROWS ONLY";

    public string InArray(string column, string paramName)
        => IsPostgres ? $"{column} = ANY(@{paramName})" : $"{column} IN @{paramName}";

    private static string NormalizePostgresConnectionString(string raw)
    {
        if (!raw.StartsWith("postgres://", StringComparison.OrdinalIgnoreCase) &&
            !raw.StartsWith("postgresql://", StringComparison.OrdinalIgnoreCase))
        {
            return raw;
        }

        var uri = new Uri(raw);
        var userInfo = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432,
            Database = uri.AbsolutePath.TrimStart('/'),
            Username = Uri.UnescapeDataString(userInfo[0]),
            Password = userInfo.Length > 1 ? Uri.UnescapeDataString(userInfo[1]) : "",
            SslMode = SslMode.Require
        };
        return builder.ConnectionString;
    }
}
