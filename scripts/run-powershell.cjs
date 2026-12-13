'use strict';

const { spawnSync } = require('node:child_process');

function resolvePowerShellExecutable(platform = process.platform, env = process.env) {
  if (env.MEETINGPANEL_POWERSHELL_BIN) return env.MEETINGPANEL_POWERSHELL_BIN;
  return platform === 'win32' ? 'powershell.exe' : 'pwsh';
}

function runPowerShell(args, options = {}) {
  const executable = resolvePowerShellExecutable(options.platform, options.env);
  const result = spawnSync(executable, args, {
    cwd: options.cwd || process.cwd(),
    env: options.env || process.env,
    stdio: 'inherit',
    windowsHide: true
  });

  if (result.error) {
    process.stderr.write(
      'MeetingPanel: não foi possível iniciar o PowerShell (' + executable + '): ' +
      result.error.message + '\n'
    );
    return 1;
  }

  if (result.signal) {
    process.stderr.write('MeetingPanel: PowerShell encerrado pelo sinal ' + result.signal + '.\n');
    return 1;
  }

  return Number.isInteger(result.status) ? result.status : 1;
}

if (require.main === module) {
  process.exitCode = runPowerShell(process.argv.slice(2));
}

module.exports = { resolvePowerShellExecutable, runPowerShell };
