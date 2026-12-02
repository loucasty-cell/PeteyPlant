import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import test from 'node:test';
import ts from 'typescript';
import { checkApplicationReactComponents, findReactClassComponents } from './react-components.mjs';

function checkFixture(code, path = 'components/garden/PlantCard.tsx') {
  const root = resolve('fixture-src');
  const fileName = resolve(root, path);
  const options = { noLib: true, noResolve: true };
  const host = ts.createCompilerHost(options);
  host.getSourceFile = (name) => resolve(name) === fileName
    ? ts.createSourceFile(name, code, ts.ScriptTarget.Latest)
    : undefined;
  const program = ts.createProgram({ rootNames: [fileName], options, host });
  return findReactClassComponents(program, root);
}

test('rejects named imports, import aliases, namespaces, and class expressions', () => {
  const diagnostics = checkFixture(`import React, { Component, PureComponent as Pure } from 'react';
import * as R from 'react';
class PlantCard extends Component { render() { return null; } }
export default class extends Pure {}
const WaterButton = class extends React.Component {};
const HealthCard = class Panel extends R['PureComponent'] {};`);

  assert.deepEqual(diagnostics.map((diagnostic) => diagnostic.match(/:\d+:\d+ (.+) extends /)?.[1]), [
    'PlantCard', 'Anonymous class', 'Anonymous class', 'Panel',
  ]);
  assert.match(diagnostics[0], /^components\/garden\/PlantCard\.tsx:3:7 /);
});

test('allows function components, other classes, and shadowed bindings', () => {
  assert.deepEqual(checkFixture(`import { Component } from 'react';
import { Widget } from './not-react';
function PlantCard() { return <article>Plant</article>; }
class GardenRequestError extends Error {}
class LocalWidget extends Widget {}
function makeWidget(Component) { return class extends Component {}; }`), []);
});

test('checks non-JSX application sources and skips test fixtures', () => {
  const code = `import { default as React } from 'react';
class PlantCard extends React.Component { render() { return null; } }`;

  assert.equal(checkFixture(code, 'lib/plant.ts').length, 1);
  assert.deepEqual(checkFixture(code, 'lib/plant.test.ts'), []);
});

test('allows only the named rendering boundary in its designated file', () => {
  const path = 'components/garden/PalWebGL.tsx';
  const code = `import { Component } from 'react';
class RenderGuard extends Component {
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}`;

  assert.deepEqual(checkFixture(code, path), []);
  assert.equal(checkFixture(code).length, 1);
  assert.equal(checkFixture(code.replace('static getDerivedStateFromError', 'static unrelated'), path).length, 1);
  assert.equal(checkFixture(code + '\nclass OtherClass extends Component {}', path).length, 1);
});

test('enforces function components in application source', () => {
  const violations = checkApplicationReactComponents();
  assert.equal(violations.length, 0, violations.join('\n'));
});
