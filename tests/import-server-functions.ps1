# Test helper: loads individual functions from Start-Panel.ps1 / src/server/*.ps1
# into the current session by AST, without running the server's top-level code.
function Import-ServerFunction {
    param([Parameter(Mandatory)][string[]]$Name)

    $root = Split-Path -Parent $PSScriptRoot
    $files = @(Join-Path $root 'Start-Panel.ps1') +
        @(Get-ChildItem -LiteralPath (Join-Path $root 'src/server') -Filter '*.ps1' -File | Select-Object -ExpandProperty FullName)
    $remaining = [System.Collections.Generic.HashSet[string]]::new([string[]]$Name, [StringComparer]::OrdinalIgnoreCase)
    foreach ($file in $files) {
        $tokens = $null; $errors = $null
        $ast = [System.Management.Automation.Language.Parser]::ParseFile($file, [ref]$tokens, [ref]$errors)
        $definitions = $ast.FindAll({ param($node) $node -is [System.Management.Automation.Language.FunctionDefinitionAst] }, $true)
        foreach ($definition in $definitions) {
            if ($remaining.Contains($definition.Name)) {
                Invoke-Expression ("function global:{0} {1}" -f $definition.Name, $definition.Body.Extent.Text)
                [void]$remaining.Remove($definition.Name)
            }
        }
    }
    if ($remaining.Count) { throw "Functions not found: $($remaining -join ', ')" }
}
