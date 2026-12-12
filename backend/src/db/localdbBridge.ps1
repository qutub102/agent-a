param(
    [Parameter(Mandatory = $true)]
    [string]$ConnectionString
)

$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = [System.Text.Encoding]::UTF8
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

Add-Type -AssemblyName System.Data

$conn = New-Object System.Data.SqlClient.SqlConnection($ConnectionString)

function Ensure-OpenConnection {
    if ($conn.State -ne [System.Data.ConnectionState]::Open) {
        $conn.Open()
    }
}

try {
    while ($true) {
        $line = [Console]::In.ReadLine()
        if ($null -eq $line) {
            break
        }
        if ([string]::IsNullOrWhiteSpace($line)) {
            continue
        }

        $reqId = ''
        try {
            $req = $line | ConvertFrom-Json
            $reqId = [string]$req.id

            Ensure-OpenConnection

            $cmd = $conn.CreateCommand()
            $cmd.CommandText = [string]$req.sql
            $cmd.CommandTimeout = 30

            if ($null -ne $req.params) {
                foreach ($p in $req.params) {
                    $paramName = '@' + [string]$p.name
                    if ($null -eq $p.value) {
                        $null = $cmd.Parameters.AddWithValue($paramName, [DBNull]::Value)
                    } else {
                        $null = $cmd.Parameters.AddWithValue($paramName, $p.value)
                    }
                }
            }

            $rows = New-Object System.Collections.ArrayList
            $reader = $null
            try {
                $reader = $cmd.ExecuteReader()
                $fieldCount = $reader.FieldCount
                $colNames = @()
                for ($i = 0; $i -lt $fieldCount; $i++) {
                    $colNames += $reader.GetName($i)
                }

                while ($reader.Read()) {
                    $rowObj = [ordered]@{}
                    for ($i = 0; $i -lt $fieldCount; $i++) {
                        $val = $reader.GetValue($i)
                        if ($val -is [DBNull] -or $null -eq $val) {
                            $rowObj[$colNames[$i]] = $null
                        } elseif ($val -is [DateTimeOffset] -or $val -is [DateTime]) {
                            $rowObj[$colNames[$i]] = $val.ToString('o')
                        } else {
                            $rowObj[$colNames[$i]] = $val
                        }
                    }
                    $null = $rows.Add($rowObj)
                }
            } finally {
                if ($null -ne $reader) { $reader.Close() }
                $cmd.Dispose()
            }

            $resp = @{
                id   = $reqId
                ok   = $true
                rows = @($rows.ToArray())
            }
            $json = $resp | ConvertTo-Json -Depth 6 -Compress
            [Console]::Out.WriteLine($json)
            [Console]::Out.Flush()
        } catch {
            if ($conn.State -ne [System.Data.ConnectionState]::Open) {
                try { $conn.Close() } catch {}
            }
            $errResp = @{
                id    = $reqId
                ok    = $false
                error = $_.Exception.Message
            }
            $errJson = $errResp | ConvertTo-Json -Depth 3 -Compress
            [Console]::Out.WriteLine($errJson)
            [Console]::Out.Flush()
        }
    }
} finally {
    if ($null -ne $conn) {
        try { $conn.Dispose() } catch {}
    }
}
