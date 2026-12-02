import { relative, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ts from 'typescript';

const sourceDirectory = fileURLToPath(new URL('../src', import.meta.url));
const reactClassBases = new Set(['Component', 'PureComponent']);
const renderingBoundaries = new Map([
  ['components/garden/InteractivePlantStage.tsx', 'StageErrorGuard'],
  ['components/garden/PalWebGL.tsx', 'RenderGuard'],
]);

function isReactClassBase(expression, checker) {
  let member;
  if (ts.isPropertyAccessExpression(expression)) {
    member = expression.name;
  } else if (ts.isElementAccessExpression(expression) && ts.isStringLiteral(expression.argumentExpression)) {
    member = expression.argumentExpression;
  }
  const binding = member ? expression.expression : expression;
  if (!ts.isIdentifier(binding)) return false;

  return checker.getSymbolAtLocation(binding)?.declarations?.some((declaration) => {
    const importDeclaration = ts.findAncestor(declaration, ts.isImportDeclaration);
    if (!importDeclaration || !ts.isStringLiteral(importDeclaration.moduleSpecifier) ||
        importDeclaration.moduleSpecifier.text !== 'react' || importDeclaration.importClause?.isTypeOnly) {
      return false;
    }

    if (member && reactClassBases.has(member.text)) {
      return ts.isNamespaceImport(declaration) || ts.isImportClause(declaration) ||
        (ts.isImportSpecifier(declaration) && !declaration.isTypeOnly && declaration.propertyName?.text === 'default');
    }

    return !member && ts.isImportSpecifier(declaration) && !declaration.isTypeOnly &&
      reactClassBases.has((declaration.propertyName ?? declaration.name).text);
  }) ?? false;
}

function isRenderingBoundary(node, path) {
  if (!ts.isClassDeclaration(node) || !node.name || renderingBoundaries.get(path) !== node.name.text) {
    return false;
  }

  const hasMethod = (name, isStatic) => node.members.some((member) =>
    ts.isMethodDeclaration(member) && ts.isIdentifier(member.name) && member.name.text === name &&
    Boolean(member.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.StaticKeyword)) === isStatic,
  );

  return hasMethod('render', false) &&
    (hasMethod('getDerivedStateFromError', true) || hasMethod('componentDidCatch', false));
}

export function findReactClassComponents(program, root = sourceDirectory) {
  const checker = program.getTypeChecker();
  const violations = [];

  for (const source of program.getSourceFiles()) {
    const path = relative(root, source.fileName).split(sep).join('/');
    if (source.isDeclarationFile || path.startsWith('../') || /\.(?:test|spec)\.tsx?$/.test(path)) continue;

    function visit(node) {
      if (ts.isClassDeclaration(node) || ts.isClassExpression(node)) {
        const base = node.heritageClauses?.find((clause) => clause.token === ts.SyntaxKind.ExtendsKeyword)?.types[0];
        if (base && isReactClassBase(base.expression, checker) && !isRenderingBoundary(node, path)) {
          const { line, character } = source.getLineAndCharacterOfPosition((node.name ?? node).getStart(source));
          const name = node.name?.text ?? 'Anonymous class';
          violations.push(`${path}:${line + 1}:${character + 1} ${name} extends a React class component. Use a function component.`);
        }
      }
      ts.forEachChild(node, visit);
    }

    visit(source);
  }

  return violations;
}

export function checkApplicationReactComponents() {
  const rootNames = ts.sys.readDirectory(sourceDirectory, ['.ts', '.tsx']);
  // Bind imports within each source file without loading React, other modules, or the standard libraries.
  const program = ts.createProgram({ rootNames, options: { noLib: true, noResolve: true } });
  return findReactClassComponents(program);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const violations = checkApplicationReactComponents();
  if (violations.length) {
    console.error(violations.join('\n'));
    process.exitCode = 1;
  } else {
    console.log('React class component check passed.');
  }
}
