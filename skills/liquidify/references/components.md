# Component catalogue with working snippets

Every snippet below comes from code running in production. Main components import from the
folder's index; the rest import from their own file.

```ts
import { GlassButton, GlassActionButton, GlassTabs, GlassBadge, GlassSlideToConfirm, GlassCard,
  GlassButtonGroup, GlassButtonGroupItem, GlassCounter } from '@/components/liquid-glass';
import { GlassDialog, GlassDialogTrigger, GlassDialogContent, GlassDialogTitle, GlassDialogDescription,
  GlassDialogFooter, GlassDialogClose, createDialogController } from '@/components/liquid-glass/glass-dialog';
import { GlassMenu, GlassMenuTrigger, GlassMenuContent, GlassMenuGroup, GlassMenuLabel,
  GlassMenuItem, GlassMenuCheckboxItem, GlassMenuSeparator } from '@/components/liquid-glass/glass-menu';
import { GlassDropdownMenu, GlassDropdownMenuTrigger } from '@/components/liquid-glass/glass-dropdown-menu';
import { GlassPopover, GlassPopoverTrigger, GlassPopoverContent, GlassPopoverTitle,
  GlassPopoverDescription } from '@/components/liquid-glass/glass-popover';
import { GlassSelect } from '@/components/liquid-glass/glass-select';
import { GlassSearch } from '@/components/liquid-glass/glass-search';
import { GlassInput, GlassInputError } from '@/components/liquid-glass/glass-input';
import { GlassAccordion, GlassAccordionItem, GlassAccordionTrigger, GlassAccordionContent } from '@/components/liquid-glass/glass-accordion';
import { GlassDateReel } from '@/components/liquid-glass/glass-date-reel';
import { toast, GlassToaster } from '@/components/liquid-glass/glass-toast';
import { sweepPage, sweepFrom } from '@/components/liquid-glass/glass-sweep';
import { Switch } from '@/components/liquid-glass/controls/Switch';
import { Checkbox } from '@/components/liquid-glass/controls/Checkbox';
import { RangeSlider } from '@/components/liquid-glass/controls/RangeSlider';
import { Field, FieldLabel } from '@ui-sdk/react/field';
```

Check the export names against the copied files. They can move between library versions.

## Buttons

```tsx
// A link styled as glass: asChild keeps the router's <Link> as the element.
<GlassButton asChild material="tinted" className="bg-[#c9de7e] text-[#23261f]">
  <Link href="/checkout">Book tickets</Link>
</GlassButton>
<GlassButton size="sm" onClick={clear}>Clear filters</GlassButton>
```

## Button group (navbar, toolbars)

```tsx
<GlassButtonGroup size={narrow ? 'sm' : 'md'} material="clear" aria-label="Zoom">
  <GlassButtonGroupItem reveal="Zoom out" disabled={zoom <= 0.7} onClick={out}>−</GlassButtonGroupItem>
  <GlassButtonGroupItem reveal="Zoom in" disabled={zoom >= 1.8} onClick={inn}>+</GlassButtonGroupItem>
</GlassButtonGroup>
```
Nest groups inside an outer `GlassButtonGroup` to build a dock: a tinted logo group, a clear
group of links (`asChild` + `<Link>` + `aria-current`), a search item and a city dropdown.

## Dropdown from a group item

```tsx
<GlassDropdownMenu>
  <GlassButtonGroup size={size} material="clear" tint={0.35}>
    <GlassDropdownMenuTrigger asChild>
      <GlassButtonGroupItem aria-label={`City: ${city.name}. Change city`}>{city.name}</GlassButtonGroupItem>
    </GlassDropdownMenuTrigger>
  </GlassButtonGroup>
  {/* content with items that router.push(...) */}
</GlassDropdownMenu>
```

## Tabs

```tsx
<GlassTabs aria-label="Choose a date" size={narrow ? 'sm' : 'md'}
  value={selected} onValueChange={setSelected}
  options={days.map((d) => ({ value: d.key, label: d.label }))} />
```
Wrap a long strip in a container with `overflow-x: auto; scrollbar-width: none`.

## Menu: actions, and multi-select

```tsx
<GlassMenu>
  <GlassMenuTrigger aria-label="Share">Share</GlassMenuTrigger>
  <GlassMenuContent>
    <GlassMenuItem onSelect={copyLink}>Copy link</GlassMenuItem>
    <GlassMenuSeparator />
    <GlassMenuItem onSelect={openWhatsApp}>WhatsApp</GlassMenuItem>
  </GlassMenuContent>
</GlassMenu>

<GlassMenu>
  <GlassMenuTrigger>{picked.length ? `Genres · ${picked.length}` : 'Genres'}</GlassMenuTrigger>
  <GlassMenuContent>
    <GlassMenuGroup>                     {/* a label MUST be inside a group */}
      <GlassMenuLabel>Pick any</GlassMenuLabel>
      {genres.map((g) => (
        <GlassMenuCheckboxItem key={g} value={g} checked={picked.includes(g)}
          onCheckedChange={(on) => setPicked((c) => (on ? [...c, g] : c.filter((x) => x !== g)))}>
          {g}
        </GlassMenuCheckboxItem>
      ))}
    </GlassMenuGroup>
  </GlassMenuContent>
</GlassMenu>
```

## Select

```tsx
<GlassSelect label="Language" value={lang} onValueChange={(v) => setLang(v ?? 'all')}
  options={[{ value: 'all', label: 'All languages' }, ...langs.map((l) => ({ value: l, label: l }))]} />
```

## Search with layers

```tsx
<GlassSearch arrive label="Search films, gigs and more" placeholder="Search films, gigs and more"
  layers={[{ value: 'movies', label: 'Movies', icon: <Icon />, items: [{ value, label, description, keywords }] }]}
  layersAfter={900} empty="Nothing matches that yet." onAction={(v) => router.push(pathFor(v))} />
```
Focus its input after opening (see pitfalls).

## Dialog with a controller (open from code, get a result back)

```tsx
const [qty] = useState(() => createDialogController<void, 'ok'>());
// open: qty.open() returns a promise of { reason, returnValue }
<GlassDialog controller={qty} onOpenChange={(open, d) => { if (!open && d.returnValue === 'ok') apply(); }}>
  <GlassDialogContent>
    <GlassDialogTitle>How many seats?</GlassDialogTitle>
    <GlassDialogDescription>…</GlassDialogDescription>
    …
    <GlassDialogFooter>
      <GlassDialogClose>Not now</GlassDialogClose>
      <GlassDialogClose variant="solid" value="ok">Select 2 seats</GlassDialogClose>
    </GlassDialogFooter>
  </GlassDialogContent>
</GlassDialog>
```
Inside a component that owns the dialog, finish with `controller.close({ returnValue: 'done' })`.
This is a clean way to run a sign-in step inside a larger action: `await signIn.open()`, then
check the `returnValue`.

## Dialog with a trigger, holding a date reel

```tsx
<GlassDialog>
  <GlassDialogTrigger size="md">{label}</GlassDialogTrigger>
  <GlassDialogContent>
    <GlassDialogTitle>Next show by</GlassDialogTitle>
    <div style={{ position: 'relative', display: 'flex', height: '17rem' }}>
      <GlassDateReel mode="date" aria-label="Next show by" min={today} max={lastDay} … />
    </div>
    <GlassDialogFooter>…</GlassDialogFooter>
  </GlassDialogContent>
</GlassDialog>
```

## Input in a field

```tsx
<Field name="phone" invalid={!!error}>
  <FieldLabel>Mobile number</FieldLabel>
  <GlassInput type="tel" inputMode="numeric" autoComplete="tel-national" value={phone}
    onValueChange={(v) => setPhone(String(v ?? ''))} start={<span>+91</span>}
    clearLabel="Clear number" className="w-full" size="lg" />
  <GlassInputError match="customError">{error ?? ''}</GlassInputError>
</Field>
```
Use `GlassActionButton` for the submit so it shows pending and success states.

## Popover

```tsx
<GlassPopover>
  <GlassPopoverTrigger>♿ Accessibility</GlassPopoverTrigger>
  <GlassPopoverContent over="edge" side="top">
    <GlassPopoverTitle>Wheelchair spaces</GlassPopoverTitle>
    <GlassPopoverDescription>{notes}</GlassPopoverDescription>
  </GlassPopoverContent>
</GlassPopover>
```
Use it for short information, not form lists.

## Slide to confirm, with a page sweep on success

```tsx
<GlassSlideToConfirm key={attempt} disabled={!ready} onConfirm={hold}
  pendingLabel="Holding your seats" successLabel="Held" errorLabel={err}
  fillClassName="bg-[#2f8a3a] text-white" hint={ready}>
  {ready ? 'Slide to hold 2 seats' : 'Choose seats first'}
</GlassSlideToConfirm>
```
Change `key` to reset it after an error. On success:
```ts
sweepPage({ ...sweepFrom(slideEl, 'center'), colors: ['#1d3b22', '#2f8a3a', '#86c36b', '#e4f3dc'],
  work: Promise.resolve(), change: () => setHeld(result) });
toast.success('Seats held for 8 minutes', { description: '…' });
```

## Small controls

```tsx
<Switch label="Showing today" checked={on} onChange={setOn} theme="dark" color="#2f8a3a" size="sm" />
<RangeSlider label={`Up to ₹${max}`} min={lo} max={hi} step={10} value={max} onChange={setMax}
  theme="dark" color="#2f8a3a" size="sm" startIcon="none" />
<Checkbox label="Keep me signed in" checked={remember} onChange={setRemember} />
```
These three have their own renderers and take `theme` explicitly.

## Others

- `GlassCounter value={n} follow` animates numbers, such as totals. Format the currency outside it.
- `GlassAccordion` → `GlassAccordionItem value` → `GlassAccordionTrigger` + `GlassAccordionContent`.
- `GlassCard className=… tint={0.25} blur={6}` makes promo blocks and tiles.
- `GlassBadge className="w-[190px] bg-[#c9de7e] text-[#23261f]" dotColor="#4f6a2a" speed={0.25}`
  takes a string child only.
