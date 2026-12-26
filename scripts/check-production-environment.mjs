import { assertProductionEnvironmentPolicy } from './production-config.mjs';

const repository = 'Truvo-solution/Truvo-Website';
if (process.env.GITHUB_REPOSITORY !== repository || process.env.GITHUB_REF !== 'refs/heads/main') {
  throw new Error('Production readiness checks must run from this repository main branch.');
}

async function read(path) {
  const response = await fetch(`https://api.github.com/repos/${repository}/${path}`, {
    headers: {
      Authorization: `Bearer ${process.env.GH_TOKEN}`,
      Accept: 'application/vnd.github+json',
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(
      'Cannot read production protection. An administrator must create the production environment and grant workflow read access; see docs/GITHUB-SECRETS.md.',
    );
  }
  return response.json();
}

const [environment, policies, branch, rules] = await Promise.all([
  read('environments/production'),
  read('environments/production/deployment-branch-policies'),
  read('branches/main'),
  read('rules/branches/main?per_page=100'),
]);
assertProductionEnvironmentPolicy(environment, policies, branch, rules);
console.log('Production environment is restricted to protected main.');
