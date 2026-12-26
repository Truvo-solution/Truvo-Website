import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { checkDependency, checkRuntimeImport } from './architecture-policy.mjs';

const root = process.cwd();
const normalize = (file) => path.relative(root, file).replaceAll('\\', '/');
const walk = (directory) =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(directory, entry.name);
    return entry.isDirectory() ? walk(file) : [file];
  });
const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const violations = [];
let checked = 0;

for (const file of walk(path.join(root, 'src')).filter((file) => /\.tsx?$/.test(file))) {
  const name = normalize(file);
  if (name.includes('/codrops/') || /\.test\.tsx?$/.test(name)) continue;
  checked++;
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const domain = name.includes('/domain/');
  const runtime = {
    client: source.statements.some(
      (node) =>
        ts.isExpressionStatement(node) &&
        ts.isStringLiteral(node.expression) &&
        node.expression.text === 'use client',
    ),
    serverOnly: source.statements.some(
      (node) =>
        ts.isImportDeclaration(node) &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        node.moduleSpecifier.text === 'server-only',
    ),
  };
  const inspect = (specifier) => {
    const value = specifier.text;
    const runtimeViolation = checkRuntimeImport(name, runtime, value);
    if (runtimeViolation) violations.push(name + ': ' + runtimeViolation);
    if (!value.startsWith('.') && !value.startsWith('@/')) {
      if (domain && value !== 'zod')
        violations.push(`${name}: Domain dependency ${value} is not allowed.`);
      return;
    }
    const resolved = ts.resolveModuleName(value, file, options, ts.sys).resolvedModule;
    if (!resolved) {
      const asset = value.startsWith('@/')
        ? path.join(root, 'src', value.slice(2))
        : path.resolve(path.dirname(file), value);
      if (!value.endsWith('.css') || !fs.existsSync(asset))
        violations.push(`${name}: Unresolved import ${value}.`);
      return;
    }
    const violation = checkDependency(name, normalize(resolved.resolvedFileName));
    if (violation) violations.push(`${name}: ${value}: ${violation}`);
  };
  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    )
      inspect(node.moduleSpecifier);
    if (
      ts.isCallExpression(node) &&
      node.expression.kind === ts.SyntaxKind.ImportKeyword &&
      node.arguments[0] &&
      ts.isStringLiteral(node.arguments[0])
    )
      inspect(node.arguments[0]);
    if (
      domain &&
      ts.isIdentifier(node) &&
      ['window', 'document', 'fetch', 'process', 'localStorage'].includes(node.text)
    )
      violations.push(`${name}: Domain code cannot access ${node.text}.`);
    ts.forEachChild(node, visit);
  };
  visit(source);
}

if (violations.length) {
  process.stderr.write(violations.join('\n') + '\n');
  process.exitCode = 1;
} else process.stdout.write(`Architecture boundaries passed for ${checked} production modules.\n`);
