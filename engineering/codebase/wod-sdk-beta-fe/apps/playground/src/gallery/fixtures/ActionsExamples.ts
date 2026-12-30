import { provideGoogleIdentity } from '../../../../../src/foundation/oauth';
import { Align } from '../../../../../src/foundation/styles';
import { LoadMoreState, type LoadMore } from '../../../../../src/foundation/virtualization';
import { defineComponent, h, shallowRef } from 'vue';
import {
  BackToTopButton,
  Button,
  ButtonGroup,
  CopyButton,
  FabButton,
  GoogleSignInButton,
  KnobButton,
  LoadMoreButton,
  NewItemsButton,
  RefreshButton,
  ReportButton,
  SpeedDialGroup,
  SpeedDialGroupAction,
  SpeedDialGroupTrigger,
  Toolbar,
  ToolbarButton,
  ToolbarLink,
  ToolbarSeparator,
} from '../../../../../src/presentation/actions';
import { smokeCase, type SmokeCase } from './Example';

/** The `useLoadMore` handle of a list that waits at its gate, with two live items held back. */
const gatedLoader = {
  items: shallowRef([1, 2, 3]),
  state: shallowRef(LoadMoreState.Gated),
  lastAdded: shallowRef(0),
  total: shallowRef(9),
  isLoadingNext: shallowRef(false),
  pendingCount: shallowRef(2),
  showMore: () => Promise.resolve(),
  showPending: () => Promise.resolve(),
} as unknown as LoadMore<unknown, unknown, unknown>;

/**
 * Every component `@wod-sdk-beta/fe/presentation/actions` exports, as smoke cases.
 * Imported through the public barrel on purpose — a component missing from `index.ts` fails
 * here before a consumer finds it.
 */
export const actionsExamples: readonly SmokeCase[] = [
  smokeCase('Button', Button, {}, { slot: true }),

  smokeCase('ButtonGroup', ButtonGroup, {}, { slot: true }),

  // `aria-label` is required through FabButton's `@vue-ignore`d heritage and reaches the DOM as a
  // fallthrough attr — never as a declared prop. `Actions.a11y.dom.test.ts` pins that it lands.
  smokeCase('FabButton', FabButton, { 'aria-label': 'Create' }, { slot: true }),

  smokeCase('CopyButton', CopyButton, { text: 'copied', 'aria-label': 'Copy' }, { slot: true }),

  smokeCase('RefreshButton', RefreshButton, { isRefreshing: false }),

  smokeCase('KnobButton', KnobButton, { knobSide: Align.Start }, { slot: true }),

  smokeCase('LoadMoreButton', LoadMoreButton, { loader: gatedLoader }),

  smokeCase('NewItemsButton', NewItemsButton, { loader: gatedLoader }),

  smokeCase('ReportButton', ReportButton, { send: () => Promise.resolve({ id: 'FB-1' }) }),

  smokeCase('BackToTopButton', BackToTopButton, {}),

  // No slot (Google draws the button into the host, so there is nothing to probe) and no client
  // id: an id would send the breadth tier off to fetch the real GIS script. The unconfigured path
  // is a supported state — apps without a client id stay guest-only — so this covers setup and the
  // SSR tier honestly, and `GoogleSignInButton.dom.test.ts` carries the rendered flow against a
  // stubbed client.
  smokeCase(
    'GoogleSignInButton',
    GoogleSignInButton,
    {},
    {
      wrap: (node) =>
        h(
          defineComponent({
            setup() {
              provideGoogleIdentity({ clientId: undefined, onCredential: () => {} });
              return () => node;
            },
          }),
        ),
    },
  ),

  smokeCase('Toolbar', Toolbar, {}, { slot: true }),

  smokeCase(
    'ToolbarButton',
    ToolbarButton,
    {},
    {
      slot: true,
      wrap: (node) => h(Toolbar, null, () => node),
    },
  ),

  smokeCase(
    'ToolbarLink',
    ToolbarLink,
    {},
    {
      slot: true,
      wrap: (node) => h(Toolbar, null, () => node),
    },
  ),

  smokeCase(
    'ToolbarSeparator',
    ToolbarSeparator,
    {},
    {
      wrap: (node) => h(Toolbar, null, () => node),
    },
  ),

  // No slot probe: SpeedDialGroup partitions its default slot by child component type (trigger vs
  // actions) and drops anything matching neither, so a generic probe node proves nothing. The
  // two real child types are covered by the `SpeedDialGroupTrigger` / `SpeedDialGroupAction` cases below.
  smokeCase('SpeedDialGroup', SpeedDialGroup, {}),

  smokeCase(
    'SpeedDialGroupTrigger',
    SpeedDialGroupTrigger,
    {},
    {
      wrap: (node) => h(SpeedDialGroup, null, () => node),
    },
  ),

  smokeCase(
    'SpeedDialGroupAction',
    SpeedDialGroupAction,
    { 'aria-label': 'Share' },
    {
      wrap: (node) => h(SpeedDialGroup, { defaultOpen: true }, () => node),
    },
  ),
];
