'use strict';

const assert = require('node:assert/strict');
const { resolvePowerShellExecutable } = require('../scripts/run-powershell.cjs');

assert.equal(resolvePowerShellExecutable('win32', {}), 'powershell.exe');
assert.equal(resolvePowerShellExecutable('linux', {}), 'pwsh');
assert.equal(resolvePowerShellExecutable('darwin', {}), 'pwsh');
assert.equal(
  resolvePowerShellExecutable('linux', { MEETINGPANEL_POWERSHELL_BIN: '/custom/pwsh' }),
  '/custom/pwsh'
);

process.stdout.write('PowerShell runner platform selection checks passed.\n');
