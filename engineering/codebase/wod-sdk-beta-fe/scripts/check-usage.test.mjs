import { strict as assert } from 'node:assert';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { checkUsage } from './check-usage.mjs';

// A small package with one component per way of declaring a name, and one consumer file per kind of finding. One run
// checks every consumer; each test reads the findings of its own files.

const root = realpathSync(mkdtempSync(path.join(tmpdir(), 'check-usage-')));
after(() => rmSync(root, { recursive: true, force: true }));

/** An SFC with a setup block and a template. */
const sfc = (setup, template) =>
  `<script setup lang="ts">\n${setup}\n</script>\n\n<template>\n${template}\n</template>\n`;

const component = {
  /* Inherited props, both forms of slot, attributes bound by hand through a function that reads `useAttrs`. */
  'src/Panel.vue': `<script lang="ts">
import type { BaseProps } from './Base';
export interface PanelProps extends BaseProps {
  readonly isOpen?: boolean;
  readonly delayMs?: number;
}
</script>
${sfc(
  `import { useRest } from './Rest';
defineOptions({ inheritAttrs: false });
defineProps<PanelProps>();
defineEmits<{ 'press-start': [event: Event] }>();
defineSlots<{ default?(): unknown; phoneNav?(): unknown }>();
const { rest } = useRest();`,
  '<section v-bind="rest"><slot name="phoneNav" /><slot /></section>',
)}`,
  /* Native attribute types behind the props, call-signature emits and models; the root inherits the attributes. */
  'src/TextField.vue': sfc(
    `import type { InputHTMLAttributes } from 'vue';
defineProps</* @vue-ignore */ Omit<InputHTMLAttributes, 'size'> & { readonly size?: 'sm' | 'md' }>();
defineEmits<{ (event: 'clear'): void }>();
const model = defineModel<string>();
const query = defineModel<string>('query');`,
    '<input v-model="model" :data-query="query" />',
  ),
  /* An element the caller picks, a paragraph by default. */
  'src/Copy.vue': sfc(
    `const props = withDefaults(defineProps<{ readonly as?: 'p' | 'a' | 'svg'; readonly tone?: string }>(), { as: 'p' });`,
    '<component :is="props.as"><slot /></component>',
  ),
  /* Attributes that reach another component, a generic SFC, and no slot at all. */
  'src/Toggle.vue': `<script setup lang="ts" generic="TValue extends string">
import Panel from './Panel.vue';
defineOptions({ inheritAttrs: false });
defineProps<{ readonly value?: TValue }>();
</script>

<template>
  <Panel v-bind="$attrs" />
</template>
`,
  /* Attributes handed to an inner component inside an object. */
  'src/Picker.vue': sfc(
    `import { useRest } from './Rest';
import Trigger from './Trigger.vue';
defineOptions({ inheritAttrs: false });
const control = useRest();`,
    '<Trigger :control="control" />',
  ),
  'src/Trigger.vue': sfc(
    'defineProps<{ readonly control: { rest: Record<string, unknown> } }>();',
    '<div><button v-bind="control.rest" /></div>',
  ),
  /* No element of its own, so an attribute lands nowhere. */
  'src/Provider.vue': sfc('defineProps<{ readonly locale?: string }>();', '<slot />'),
  /* A button, or under `asChild` the caller's own element. */
  'src/Press.vue': sfc(
    `import { Shape } from './Chip';
defineOptions({ inheritAttrs: false });
const props = defineProps<{ readonly asChild?: boolean }>();`,
    '<Shape as="button" :as-child="props.asChild" v-bind="$attrs"><slot /></Shape>',
  ),
  /* Flags with a prefix over native boolean attributes; `max` is no flag, so `showMax` does not claim it. */
  'src/Field.vue': sfc(
    `defineProps<{
  readonly isDisabled?: boolean;
  readonly isReadOnly?: boolean;
  readonly showOpen?: boolean;
  readonly showMax?: boolean;
}>();`,
    '<input />',
  ),
  'src/Wrapper.vue': sfc("import Field from './Field.vue';", '<Field />'),
  /* Two roots, so Vue drops the attributes. */
  'src/Pair.vue': sfc('defineProps<{ readonly gap?: string }>();', '<i /><b />'),
  'src/Chip.ts': `import { defineComponent, h } from 'vue';
export const Chip = defineComponent({ props: { label: String }, emits: ['remove'], setup: (props) => () => h('i', props.label) });
export const Shape = defineComponent({ props: { as: String, asChild: Boolean }, setup: (props) => () => h(props.as ?? 'i') });
`,
  'src/Base.ts': "export interface BaseProps {\n  readonly tone?: string;\n  readonly 'aria-label'?: string;\n}\n",
  'src/Rest.ts': `import { computed, useAttrs } from 'vue';
export function useRest() {
  const attrs = useAttrs();
  return { rest: computed<Record<string, unknown>>(() => ({ ...attrs })) };
}
`,
  'src/index.ts': `${['Panel', 'TextField', 'Copy', 'Toggle', 'Picker', 'Provider', 'Pair', 'Press', 'Field', 'Wrapper']
    .map((name) => `export { default as ${name} } from './${name}.vue';`)
    .join('\n')}\nexport { Chip } from './Chip';\n`,
};

const imports =
  "import { Chip, Copy, Field, Pair, Panel, Picker, Press, Provider, TextField, Toggle, Wrapper } from '@wod-sdk-beta/fe';";

/** Each consumer with the findings it must give, `line component kind name nearest`. */
const consumers = {
  'declared names, and what is always allowed': {
    source: sfc(
      `${imports}\nconst text = '';\nconst given = { isOpen: true, onPressStart: () => {} };`,
      `  <Panel key="a" ref="panel" class="x" style="color: red" is-open :delay-ms="1" tone="info" aria-label="A" data-x="1"
    @press-start="text" @vue:mounted="text" v-bind="given">
    <template #phoneNav>nav</template>
    body
  </Panel>
  <TextField v-model="text" v-model:query="text" size="sm" @clear="text" />
  <Chip label="a" @remove="text">any slot</Chip>
  <Provider locale="uz">body</Provider>`,
    ),
    findings: [],
  },
  'what is valid on the native element': {
    source: sfc(
      imports,
      `  <Panel id="a" title="b" tabindex="0" @click="a" @keydown.enter="b" />
  <TextField placeholder="a" maxlength="3" @change="a" @input="b" />
  <Copy as="a" href="/">link</Copy>
  <Toggle is-open @press-start="a" />
  <Press as-child placeholder="a"><input /></Press>
  <Picker disabled type="submit" />
  <Panel v-bind="{ onScrollPassive: a, onErrorCapture: b }" @load.capture="c" />`,
    ),
    findings: [],
  },
  'an unknown prop, static and bound': {
    source: sfc(
      imports,
      '  <Panel open :delay="1" />\n  <Chip text="a" />\n  <Provider title="a" />\n  <Pair title="a" />',
    ),
    findings: [
      '6 Panel prop open isOpen',
      '6 Panel prop delay delayMs',
      '7 Chip prop text -',
      '8 Provider prop title -',
      '9 Pair prop title -',
    ],
  },
  'an attribute of another element, and a dead one of Vue': {
    source: sfc(
      imports,
      '  <Panel placeholder="a" prefix="b" />\n  <Copy color="muted" />\n  <Picker rows="2" />\n  <Press rows="2" />',
    ),
    findings: [
      '6 Panel prop placeholder -',
      '6 Panel prop prefix -',
      '7 Copy prop color -',
      '8 Picker prop rows -',
      '9 Press prop rows -',
    ],
  },
  'a native attribute beside the prop that declares it': {
    source: sfc(
      imports,
      `  <Field disabled :readonly="a" open max="3" />
  <Wrapper disabled /><Wrapper is-disabled />
  <Press disabled />`,
    ),
    findings: [
      '6 Field prop disabled isDisabled',
      '6 Field prop readonly isReadOnly',
      '6 Field prop open showOpen',
      '7 Wrapper prop disabled -',
    ],
  },
  'an unknown model': {
    source: sfc(
      `${imports}\nconst text = '';`,
      '  <TextField v-model:search="text" />\n  <Panel v-model:is-open="text" />',
    ),
    findings: [
      '7 TextField prop search -',
      '7 TextField event update:search update:query',
      '8 Panel event update:is-open -',
    ],
  },
  'an unknown event': {
    source: sfc(imports, '  <Panel @press="a" @change="b" v-on="{ close: c }" />\n  <Provider @click="a" />'),
    findings: [
      '6 Panel event press pressStart',
      '6 Panel event change -',
      '6 Panel event close -',
      '7 Provider event click -',
    ],
  },
  'an unknown slot': {
    source: sfc(
      imports,
      '  <Panel><template #phone-nav>a</template></Panel>\n  <Panel #footer>a</Panel>\n  <Toggle>text</Toggle>',
    ),
    findings: ['6 Panel slot phone-nav phoneNav', '7 Panel slot footer -', '8 Toggle slot default -'],
  },
  'a spread that names its keys': {
    source: sfc(
      `${imports}\nimport { computed } from 'vue';\nconst given = computed(() => ({ open: true, onClose: () => {} }));`,
      '  <Panel v-bind="given" />\n  <Panel v-bind="{ delay: 1 }" />',
    ),
    findings: ['8 Panel prop open isOpen', '8 Panel event close -', '9 Panel prop delay delayMs'],
  },
  'a spread of a loop variable, which hides the binding of that name': {
    source: sfc(`${imports}\nconst given = { open: true };`, '  <Panel v-for="given in []" v-bind="given" />'),
    findings: [],
  },
  'a render call inside an SFC': {
    source: `<script lang="ts">\nexport const name = 'x';\n</script>\n\n${sfc(
      `${imports}\nimport { h } from 'vue';\nconst node = h(Panel, { open: true });`,
      '  <component :is="node" />',
    )}`,
    findings: ['8 Panel prop open isOpen'],
  },
  'a component taken from a namespace import': {
    source: sfc(
      "import * as all from '@wod-sdk-beta/fe';\nconst { Panel, Chip: Tag } = all;",
      '  <Panel open />\n  <Tag text="a" />',
    ),
    findings: ['7 Panel prop open isOpen', '8 Chip prop text -'],
  },
  'a dynamic component': {
    source: sfc(imports, '  <component :is="Panel" open />\n  <component :is="$attrs.x" open />'),
    findings: ['6 Panel prop open isOpen'],
  },
};

const calls = {
  source: `import { h, type Component } from 'vue';
import { Panel as Box } from '@wow-two-beta/fe';
import Chip from '../src/Panel.vue';

const example = (name: string, component: Component, props: object) => ({ name, component, props });
const mount = (component: Component, options: object) => ({ component, options });

export const nodes = [
  h(Box, { isOpen: true, onPressStart: () => {} }, { default: () => 'a' }),
  h(Box, { open: true }, { footer: () => 'a' }),
  example('chip', Chip, {
    onPress: () => {},
  }),
  mount(Chip, { props: {} }),
];
`,
  findings: ['10 Panel prop open isOpen', '10 Panel slot footer -', '12 Panel event press pressStart'],
};

const manifest = {
  name: '@wod-sdk-beta/fe',
  exports: { '.': { types: './dist/index.d.ts', import: './dist/index.js' }, './styles.css': './dist/index.css' },
};

function write(file, text) {
  mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  writeFileSync(path.join(root, file), text);
}

write('package.json', JSON.stringify(manifest));
symlinkSync(fileURLToPath(new URL('../node_modules', import.meta.url)), path.join(root, 'node_modules'));
for (const [file, text] of Object.entries(component)) write(file, text);
const cases = Object.entries(consumers).map(([title, each], index) => ({
  title,
  file: `app/Case${index}.vue`,
  ...each,
}));
cases.push({ title: 'a call that takes a component and its props', file: 'app/Calls.ts', ...calls });
for (const { file, source } of cases) write(file, source);

const { files, findings } = checkUsage({ root, dirs: ['src', 'app'] });

for (const { title, file, findings: expected } of cases)
  test(`check-usage: ${title}`, () => {
    const own = findings.filter((finding) => finding.file === path.join(root, file));
    assert.deepEqual(
      own.map(
        ({ line, component: name, kind, name: passed, nearest }) =>
          `${line} ${name} ${kind} ${passed} ${nearest ?? '-'}`,
      ),
      expected,
    );
  });

test('check-usage: the package itself is clean, and every file is read', () => {
  assert.deepEqual(
    findings.filter(({ file }) => file.startsWith(path.join(root, 'src'))),
    [],
  );
  assert.equal(files, Object.keys(component).length + cases.length);
});
